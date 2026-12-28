import { puoOperare } from "@/lib/accesso";
import { NextRequest, NextResponse } from "next/server";
import { gestisciPuntiAppuntamento } from "@/lib/fidelity";
import { prisma, ensureDatabase } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { triggerGoogleReviewBooster } from "@/lib/omnichannel-client";
import { sendNotificationMail } from "@/lib/taaaac-mailer";
import { templateAnnullamentoCliente } from "@/lib/email";
import { appUrlDaRichiesta } from "@/lib/app-url";

/** Email al cliente quando l'appuntamento viene annullato o non confermato dal locale (1.3.5). */
async function avvisaClienteAnnullamento(appt: any, eraInAttesa: boolean, req?: NextRequest) {
  try {
    const email = appt?.client?.email;
    if (!email || email.endsWith(".local") || email.endsWith(".invalid")) return;
    const { emailAttiva } = await import("@/lib/email-prefs");
    if (!(await emailAttiva("annullamento"))) return;
    const imp = await prisma.tenantLocalCache.findUnique({ where: { id: "singleton" } });
    const nomeAttivita = imp?.brandName || "Il tuo salone";
    const data = appt.date.toLocaleDateString("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const tpl = templateAnnullamentoCliente({
      nomeCliente: `${appt.client.firstName ?? ""} ${appt.client.lastName ?? ""}`.trim() || "cliente",
      quando: `${data} alle ${appt.startTime}`,
      dettaglio: appt.service?.name,
      nomeAttivita,
      eraInAttesa,
      linkPrenota: req ? `${appUrlDaRichiesta(req)}/prenotazione` : null,
    });
    await sendNotificationMail({ to: email, subject: tpl.subject, html: tpl.html, senderName: nomeAttivita });
  } catch (err) {
    console.error("Errore invio email di annullamento:", err);
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const isAuth = await puoOperare();
    if (!isAuth) {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
    }

    await ensureDatabase();
    const { id } = await params;
    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        barber: true,
        client: true,
        service: true,
      },
    });

    if (!appointment) {
      return NextResponse.json({ error: "Appuntamento non trovato" }, { status: 404 });
    }

    return NextResponse.json(appointment);
  } catch (error) {
    console.error("GET /api/appointments/[id] error:", error);
    return NextResponse.json({ error: "Errore recupero appuntamento" }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const isAuth = await puoOperare();
    if (!isAuth) {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
    }

    await ensureDatabase();
    const { id } = await params;
    const body = await req.json();
    const { status, date, startTime, endTime, barberId, serviceId, notes, pricePaid } = body;

    const precedente = await prisma.appointment.findUnique({ where: { id }, select: { status: true } });

    const dataToUpdate: any = {};
    if (status !== undefined) dataToUpdate.status = status;
    if (date !== undefined) dataToUpdate.date = new Date(date);
    if (startTime !== undefined) dataToUpdate.startTime = startTime;
    if (endTime !== undefined) dataToUpdate.endTime = endTime;
    if (barberId !== undefined) dataToUpdate.barberId = barberId;
    if (serviceId !== undefined) dataToUpdate.serviceId = serviceId;
    if (notes !== undefined) dataToUpdate.notes = notes;
    if (pricePaid !== undefined) dataToUpdate.pricePaid = Number(pricePaid);

    const updated = await prisma.appointment.update({
      where: { id },
      data: dataToUpdate,
      include: {
        barber: true,
        client: true,
        service: true,
      },
    });

    // Fidelity: punti per la spesa quando l'appuntamento e' completato (e storno se viene riaperto)
    if (status !== undefined && precedente && status !== precedente.status) {
      const mappa = (s: string) => (s === "COMPLETED" ? "COMPLETATO" : s);
      await gestisciPuntiAppuntamento({
        appuntamentoId: updated.id,
        clienteId: updated.clientId,
        statoPrecedente: mappa(precedente.status),
        statoNuovo: mappa(status),
        prezzo: updated.pricePaid ?? updated.service?.price ?? null,
      });
    }

    // Avviso allo staff su Telegram quando l'appuntamento viene annullato (1.3.3)
    if (status === "CANCELLED" && precedente && precedente.status !== "CANCELLED") {
      const { notifyStaffEvento } = await import("@/lib/telegram-staff");
      notifyStaffEvento({
        tipo: "cancellazioni",
        icona: "❌",
        titolo: "APPUNTAMENTO ANNULLATO",
        righe: [
          { icona: "👤", etichetta: "Cliente", valore: `${updated.client?.firstName ?? ""} ${updated.client?.lastName ?? ""}`.trim() },
          { icona: "📞", etichetta: "Telefono", valore: updated.client?.phone },
          { icona: "💈", etichetta: "Servizio", valore: updated.service?.name },
          { icona: "🗓️", etichetta: "Era il", valore: `${updated.date.toLocaleDateString("it-IT", { timeZone: "Europe/Rome", weekday: "short", day: "numeric", month: "long" })} alle ${updated.startTime}` },
        ],
      }).catch(() => null);
    }

    if (status === "CANCELLED" && precedente && precedente.status !== "CANCELLED") {
      await avvisaClienteAnnullamento(updated, precedente.status === "PENDING", req);
    }

    if (status === "COMPLETED" && updated.client?.email) {
      triggerGoogleReviewBooster({
        clientEmail: updated.client.email,
        clientName: `${updated.client.firstName} ${updated.client.lastName}`.trim(),
        serviceName: updated.service?.name,
      }).catch((err) => console.error("[Barberly ReviewBooster Trigger Error]:", err));
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PUT /api/appointments/[id] error:", error);
    return NextResponse.json({ error: "Errore aggiornamento appuntamento" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return PUT(req, { params });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const isAuth = await isAdminAuthenticated();
    if (!isAuth) {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
    }

    await ensureDatabase();
    const { id } = await params;

    // Imposta lo stato a CANCELLED
    const prima = await prisma.appointment.findUnique({ where: { id }, select: { status: true } });
    const cancelled = await prisma.appointment.update({
      where: { id },
      data: { status: "CANCELLED" },
      include: { client: true, service: true },
    });
    if (prima && prima.status !== "CANCELLED") await avvisaClienteAnnullamento(cancelled, prima.status === "PENDING", _req);

    return NextResponse.json({ success: true, appointment: cancelled });
  } catch (error) {
    console.error("DELETE /api/appointments/[id] error:", error);
    return NextResponse.json({ error: "Errore cancellazione appuntamento" }, { status: 500 });
  }
}
