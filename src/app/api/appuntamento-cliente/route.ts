import { NextRequest, NextResponse } from "next/server";
import { prisma, ensureDatabase } from "@/lib/db";
import { senzaTag } from "@/lib/testo-pubblico";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { leggiTokenAppuntamento } from "@/lib/link-appuntamento";
import { risolviStatoGiornoBarberly } from "@/lib/festivita-italiane";

export const dynamic = "force-dynamic";

function limita(req: NextRequest, nome: string, max: number) {
  const r = rateLimit(`${nome}:${getClientIp(req)}`, max, 60 * 1000);
  return r.success ? null : NextResponse.json({ error: "Troppe richieste, riprova tra un minuto." }, { status: 429 });
}

async function caricaAppuntamento(token: string | null) {
  const id = await leggiTokenAppuntamento(token);
  if (!id) return null;
  return prisma.appointment.findUnique({ where: { id }, include: { barber: true, service: true, client: true } });
}

/** Giorno e ora dell'appuntamento come istante reale (ora italiana semplificata: la data è salvata a mezzanotte locale). */
function inizioAppuntamento(a: { date: Date; startTime: string }): Date {
  const [h, m] = a.startTime.split(":").map(Number);
  const d = new Date(a.date);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

// GET /api/appuntamento-cliente?token=… — dati dell'appuntamento per il cliente
export async function GET(req: NextRequest) {
  const lim = limita(req, "app-cli-get", 30);
  if (lim) return lim;
  try {
    await ensureDatabase();
    const a = await caricaAppuntamento(new URL(req.url).searchParams.get("token"));
    if (!a) return NextResponse.json({ error: "Link non valido o scaduto." }, { status: 404 });
    return NextResponse.json({
      appuntamento: {
        data: a.date,
        oraInizio: a.startTime,
        oraFine: a.endTime,
        stato: a.status,
        servizio: a.service.name,
        barbiere: a.barber.name,
        cliente: `${a.client.firstName} ${a.client.lastName}`.trim(),
        passato: inizioAppuntamento(a).getTime() < Date.now(),
      },
    });
  } catch (e) {
    console.error("GET /api/appuntamento-cliente:", e);
    return NextResponse.json({ error: "Errore durante la verifica del link." }, { status: 500 });
  }
}

// POST /api/appuntamento-cliente — { token, action: "cancel" | "modify", nota?, nuovaData?, nuovaOra? }
export async function POST(req: NextRequest) {
  const lim = limita(req, "app-cli-post", 10);
  if (lim) return lim;
  try {
    await ensureDatabase();
    const body = senzaTag(await req.json()) as { token?: string; action?: string; nota?: string; nuovaData?: string; nuovaOra?: string };
    const a = await caricaAppuntamento(body.token || null);
    if (!a) return NextResponse.json({ error: "Link non valido o scaduto." }, { status: 404 });
    if (!["cancel", "modify"].includes(body.action || "")) return NextResponse.json({ error: "Azione non valida." }, { status: 400 });
    if (!["CONFIRMED", "PENDING"].includes(a.status)) {
      return NextResponse.json({ error: "Questo appuntamento non si può più modificare." }, { status: 409 });
    }
    if (inizioAppuntamento(a).getTime() < Date.now()) {
      return NextResponse.json({ error: "L'appuntamento è già passato." }, { status: 409 });
    }
    const nota = (body.nota || "").trim().slice(0, 300) || null;
    const quando = `${a.date.toLocaleDateString("it-IT", { timeZone: "Europe/Rome", weekday: "short", day: "numeric", month: "long" })} dalle ${a.startTime} alle ${a.endTime}`;
    const cliente = `${a.client.firstName} ${a.client.lastName}`.trim();

    if (body.action === "cancel") {
      await prisma.appointment.update({
        where: { id: a.id },
        data: { status: "CANCELLED", internalNotes: [a.internalNotes, `[Annullato dal cliente con il link${nota ? `: ${nota}` : ""}]`].filter(Boolean).join("\n") },
      });
      const { notifyStaffEvento } = await import("@/lib/telegram-staff");
      notifyStaffEvento({
        tipo: "cancellazioni",
        icona: "❌",
        titolo: "APPUNTAMENTO ANNULLATO DAL CLIENTE",
        righe: [
          { icona: "👤", etichetta: "Cliente", valore: cliente },
          { icona: "📞", etichetta: "Telefono", valore: a.client.phone },
          { icona: "💈", etichetta: "Servizio", valore: a.service.name },
          { icona: "🧔", etichetta: "Barbiere", valore: a.barber.name },
          { icona: "🗓️", etichetta: "Appuntamento", valore: quando },
          { icona: "📝", etichetta: "Motivo", valore: nota },
        ],
      }).catch(() => null);
      return NextResponse.json({ success: true, stato: "CANCELLED" });
    }

    // Richiesta di spostamento: il titolare decide; l'appuntamento resta com'è finché non lo cambia lui
    let proposta: string | null = null;
    if (body.nuovaData || body.nuovaOra) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(body.nuovaData || "") || !/^([01]?\d|2[0-3]):[0-5]\d$/.test(body.nuovaOra || "")) {
        return NextResponse.json({ error: "Indica una data e un orario validi." }, { status: 400 });
      }
      const [h, m] = (body.nuovaOra as string).split(":").map(Number);
      const inizio = h * 60 + m;
      const durata = a.service.durationMinutes || 30;
      const quandoProposto = new Date(`${body.nuovaData}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`);
      if (quandoProposto.getTime() < Date.now()) return NextResponse.json({ error: "L'orario proposto è già passato." }, { status: 400 });
      const stato = await risolviStatoGiornoBarberly(body.nuovaData as string);
      if (!stato.isLavorativo) {
        return NextResponse.json({ error: `Nel giorno indicato siamo chiusi${stato.motivo || stato.titolo ? `: ${stato.motivo || stato.titolo}` : ""}.` }, { status: 409 });
      }
      const { trovaBlocco, messaggioBlocco } = await import("@/lib/blocchi-orario");
      const blocco = await trovaBlocco(body.nuovaData as string, inizio, inizio + durata, a.barberId);
      if (blocco) return NextResponse.json({ error: messaggioBlocco(blocco) }, { status: 409 });
      proposta = `${quandoProposto.toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "long" })} alle ${body.nuovaOra}`;
    }
    if (!proposta && !nota) return NextResponse.json({ error: "Indica il nuovo orario che preferisci o scrivi una nota." }, { status: 400 });

    await prisma.appointment.update({
      where: { id: a.id },
      data: { status: "CHANGE_REQUESTED", internalNotes: [a.internalNotes, `[Richiesta di spostamento del cliente${proposta ? `: ${proposta}` : ""}${nota ? ` — ${nota}` : ""}]`].filter(Boolean).join("\n") },
    });
    const { notifyStaffEvento } = await import("@/lib/telegram-staff");
    notifyStaffEvento({
      tipo: "modifiche",
      icona: "🔄",
      titolo: "RICHIESTA DI CAMBIO ORARIO",
      righe: [
        { icona: "👤", etichetta: "Cliente", valore: cliente },
        { icona: "📞", etichetta: "Telefono", valore: a.client.phone },
        { icona: "💈", etichetta: "Servizio", valore: a.service.name },
        { icona: "🗓️", etichetta: "Ora ha", valore: quando },
        { icona: "➡️", etichetta: "Vorrebbe", valore: proposta },
        { icona: "📝", etichetta: "Nota", valore: nota },
      ],
    }).catch(() => null);
    return NextResponse.json({ success: true, stato: "CHANGE_REQUESTED" });
  } catch (e) {
    console.error("POST /api/appuntamento-cliente:", e);
    return NextResponse.json({ error: "Errore interno, riprova più tardi." }, { status: 500 });
  }
}
