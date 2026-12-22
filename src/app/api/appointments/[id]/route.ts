import { puoOperare } from "@/lib/accesso";
import { NextRequest, NextResponse } from "next/server";
import { gestisciPuntiAppuntamento } from "@/lib/fidelity";
import { prisma, ensureDatabase } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { triggerGoogleReviewBooster } from "@/lib/omnichannel-client";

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
    const cancelled = await prisma.appointment.update({
      where: { id },
      data: { status: "CANCELLED" },
    });

    return NextResponse.json({ success: true, appointment: cancelled });
  } catch (error) {
    console.error("DELETE /api/appointments/[id] error:", error);
    return NextResponse.json({ error: "Errore cancellazione appuntamento" }, { status: 500 });
  }
}
