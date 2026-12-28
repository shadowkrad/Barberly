import { NextResponse } from "next/server";
import { prisma, ensureDatabase } from "@/lib/db";
import { puoOperare } from "@/lib/accesso";
import { notificheCompleanni, notificheFestivita } from "@/lib/compleanni-notifiche";
import { getProssimeFestivitaBarberly } from "@/lib/festivita-italiane";

export const dynamic = "force-dynamic";

/** Notifiche della campanella: compleanni di oggi e dei prossimi 7 giorni (1.3.3). */
export async function GET() {
  if (!(await puoOperare())) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  }
  try {
    await ensureDatabase();
    const clienti = await prisma.client
      .findMany({
        where: { birthDate: { not: null }, phone: { not: "CANCELLATO" } },
        select: { id: true, firstName: true, lastName: true, phone: true, email: true, birthDate: true },
      })
      .catch(() => []);
    const festivita = await getProssimeFestivitaBarberly(7).catch(() => []);
    const notifiche = [...notificheFestivita(festivita), ...notificheCompleanni(
      clienti.map((c) => (({ id: c.id, nome: `${c.firstName} ${c.lastName}`.trim(), contatto: c.phone || c.email, nascita: c.birthDate }))),
    )];
    // Richieste di spostamento arrivate dal link del cliente (ultime due settimane, appuntamento non ancora passato)
    const oggi = new Date();
    oggi.setHours(0, 0, 0, 0);
    const richieste = await prisma.appointment
      .findMany({
        where: {
          status: { in: ["CONFIRMED", "PENDING", "CHANGE_REQUESTED"] },
          date: { gte: oggi },
          internalNotes: { contains: "[Richiesta di spostamento" },
          updatedAt: { gte: new Date(Date.now() - 14 * 86400000) },
        },
        include: { client: { select: { firstName: true, lastName: true } } },
        orderBy: { updatedAt: "desc" },
        take: 20,
      })
      .catch(() => []);
    const spostamenti = richieste.map((a) => ({
      id: `sposta-${a.id}-${(a.internalNotes || "").split("[Richiesta di spostamento").length}`,
      tipo: "INFO" as const,
      titolo: `${`${a.client.firstName} ${a.client.lastName}`.trim()} chiede di spostare l'appuntamento`,
      descrizione: `Ora ha il ${a.date.toLocaleDateString("it-IT", { day: "numeric", month: "long" })} alle ${a.startTime} · Apri il calendario e leggi la nota`,
      timestamp: a.updatedAt.toISOString(),
      link: "/dashboard/calendario",
      isUnread: true,
    }));
    return NextResponse.json({ notifiche: [...spostamenti, ...notifiche] });
  } catch (error) {
    console.error("Errore fetch notifiche:", error);
    return NextResponse.json({ notifiche: [] });
  }
}
