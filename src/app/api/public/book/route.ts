import { senzaTag } from "@/lib/testo-pubblico";
import { risolviStatoGiornoBarberly } from "@/lib/festivita-italiane";
import { normalizePhone, parseDataNascita } from "@/lib/phone";
import { cercaClientePerTelefono } from "@/lib/clienti-telefono";
import { NextResponse } from "next/server";
import { prisma, ensureDatabase } from "@/lib/db";
import { sendNotificationMail } from "@/lib/taaaac-mailer";

export async function POST(req: Request) {
  try {
    await ensureDatabase();
    const body = senzaTag(await req.json());
    const {
      serviceId,
      barberId,
      date,
      time,
      customerName,
      customerPhone,
      customerEmail,
      customerBirthDate,
      notes,
    } = body;

    // Validazione base
    if (!serviceId || !time || !customerName || !customerPhone) {
      return NextResponse.json(
        { error: "Compila tutti i campi obbligatori (servizio, orario, nome e telefono)" },
        { status: 400 }
      );
    }

    // Recupera servizio
    const service = await prisma.service.findUnique({
      where: { id: serviceId },
    });

    if (!service) {
      return NextResponse.json(
        { error: "Servizio selezionato non valido" },
        { status: 404 }
      );
    }

    // Seleziona barbiere (o assegna il primo attivo se "qualsiasi")
    let targetBarberId = barberId;
    if (!targetBarberId || targetBarberId === "ANY") {
      const firstBarber = await prisma.barber.findFirst({
        where: { isActive: true },
      });
      if (!firstBarber) {
        return NextResponse.json(
          { error: "Nessun barbiere disponibile" },
          { status: 400 }
        );
      }
      targetBarberId = firstBarber.id;
    }

    // Calcolo endTime basato sulla durata del servizio
    const [startH, startM] = time.split(":").map(Number);
    const duration = service.durationMinutes || 30;
    const totalMinutes = startH * 60 + startM + duration;
    const endH = Math.floor(totalMinutes / 60)
      .toString()
      .padStart(2, "0");
    const endM = (totalMinutes % 60).toString().padStart(2, "0");
    const endTime = `${endH}:${endM}`;

    // Verifica Chiusura Festività o Ferie
    const dateStr = (date || new Date().toISOString()).slice(0, 10);
    const statoGiorno = await risolviStatoGiornoBarberly(dateStr);
    if (!statoGiorno.isLavorativo) {
      return NextResponse.json(
        { error: `La barberia è chiusa nella data selezionata: ${statoGiorno.motivo || statoGiorno.titolo}.` },
        { status: 400 }
      );
    }

    // Blocchi orario (pause, commissioni...): in quella fascia non si prenota
    const { trovaBlocco, messaggioBlocco } = await import("@/lib/blocchi-orario");
    const bloccoOrario = await trovaBlocco(dateStr, startH * 60 + startM, totalMinutes, targetBarberId);
    if (bloccoOrario) {
      return NextResponse.json({ error: messaggioBlocco(bloccoOrario) }, { status: 409 });
    }

    // Parsing data
    const appointmentDate = date ? new Date(date) : new Date();
    appointmentDate.setHours(0, 0, 0, 0);

    // Gestione Cliente (cerca per telefono o crea nuovo)
    const cleanPhone = customerPhone.trim();
    const nameParts = customerName.trim().split(" ");
    const firstName = nameParts[0] || "Cliente";
    const lastName = nameParts.slice(1).join(" ") || "Ospite";

    // Un numero, un cliente (riconosce anche +39, spazi, ecc.). I punti fedelta' arrivano a servizio completato.
    const trovato = await cercaClientePerTelefono(cleanPhone);
    let client = trovato ? await prisma.client.findUnique({ where: { id: trovato.id } }) : null;

    if (!client) {
      client = await prisma.client.create({
        data: {
          firstName,
          lastName,
          phone: normalizePhone(cleanPhone) || cleanPhone,
          email: customerEmail?.trim() || null,
          birthDate: parseDataNascita(customerBirthDate),
        },
      });
    } else if (!client.birthDate) {
      // La data di nascita si salva solo se mancava: non si sovrascrive quella inserita dallo staff
      const nascita = parseDataNascita(customerBirthDate);
      if (nascita) client = await prisma.client.update({ where: { id: client.id }, data: { birthDate: nascita } });
    }

    // Creazione Appuntamento
    const appointment = await prisma.appointment.create({
      data: {
        barberId: targetBarberId,
        clientId: client.id,
        serviceId: service.id,
        date: appointmentDate,
        startTime: time,
        endTime,
        status: "CONFIRMED",
        pricePaid: service.price,
        notes: notes?.trim() || null,
      },
      include: {
        barber: true,
        service: true,
        client: true,
      },
    });

    // Link personale per annullare o chiedere di spostare l'appuntamento
    let linkGestione: string | null = null;
    try {
      const { linkAppuntamento } = await import("@/lib/link-appuntamento");
      linkGestione = await linkAppuntamento(appointment.id, appointment.date);
    } catch (e) {
      console.error("Link appuntamento non creato:", e);
    }

    // Invio notifica email automatica (se email presente e se il salone non l'ha spenta)
    const { emailAttiva: emailAttivaConferma } = await import("@/lib/email-prefs");
    if (client.email && (await emailAttivaConferma("confermaPrenotazione"))) {
      const formattedDate = appointment.date.toLocaleDateString("it-IT", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      sendNotificationMail({
        to: client.email,
        subject: `Prenotazione confermata — Barberly Grooming Club`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #fed7aa; border-radius: 16px; background: #ffffff;">
            <h2 style="color: #d97706; margin-top: 0;">✂️ Prenotazione Confermata!</h2>
            <p style="color: #334155; font-size: 15px;">Ciao <strong>${appointment.client.firstName}</strong>,</p>
            <p style="color: #475569; font-size: 14px;">Il tuo appuntamento presso <strong>Barberly Grooming Club</strong> è confermato con successo.</p>
            <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 14px 18px; border-radius: 8px; margin: 20px 0; font-size: 14px;">
              <p style="margin: 4px 0; color: #78350f;"><strong>Servizio:</strong> ${appointment.service.name} (${appointment.service.price}€)</p>
              <p style="margin: 4px 0; color: #78350f;"><strong>Barbiere:</strong> ${appointment.barber.name}</p>
              <p style="margin: 4px 0; color: #78350f;"><strong>Data:</strong> ${formattedDate}</p>
              <p style="margin: 4px 0; color: #78350f;"><strong>Orario:</strong> dalle ${appointment.startTime} alle ${appointment.endTime}</p>
            </div>
            ${linkGestione ? `<p style="text-align:center;margin:18px 0"><a href="${linkGestione}" style="background:#0f172a;color:#ffffff;padding:11px 22px;border-radius:12px;text-decoration:none;font-weight:bold;font-size:14px;display:inline-block">Annulla o chiedi di spostare</a></p>` : ""}
            <p style="color: #64748b; font-size: 13px;">Per qualsiasi modifica o necessità, puoi contattare direttamente il salone rispondendo a questa email.</p>
          </div>
        `,
        senderName: "Barberly Grooming Club",
      }).catch((mailErr) => console.error("Errore invio notifica email Barberly:", mailErr));
    }

    // Avviso allo staff su Telegram (1.3.3)
    const { notifyStaffEvento } = await import("@/lib/telegram-staff");
    notifyStaffEvento({
      tipo: "prenotazioni",
      icona: "✂️",
      titolo: "NUOVA PRENOTAZIONE",
      righe: [
        { icona: "👤", etichetta: "Cliente", valore: `${appointment.client.firstName} ${appointment.client.lastName}`.trim() },
        { icona: "📞", etichetta: "Telefono", valore: appointment.client.phone },
        { icona: "💈", etichetta: "Servizio", valore: appointment.service.name },
        { icona: "🧔", etichetta: "Barbiere", valore: appointment.barber.name },
        { icona: "🗓️", etichetta: "Quando", valore: `${appointment.date.toLocaleDateString("it-IT", { timeZone: "Europe/Rome", weekday: "short", day: "numeric", month: "long" })} dalle ${appointment.startTime} alle ${appointment.endTime}` },
        { icona: "📝", etichetta: "Note", valore: appointment.notes },
      ],
    }).catch(() => null);

    return NextResponse.json({
      success: true,
      appointment: {
        id: appointment.id,
        date: appointment.date,
        startTime: appointment.startTime,
        endTime: appointment.endTime,
        barberName: appointment.barber.name,
        serviceName: appointment.service.name,
        price: appointment.service.price,
        clientName: `${appointment.client.firstName} ${appointment.client.lastName}`,
      },
      linkGestione,
    });
  } catch (error) {
    console.error("POST /api/public/book error:", error);
    return NextResponse.json(
      { error: "Impossibile registrare la prenotazione. Riprova più tardi." },
      { status: 500 }
    );
  }
}
