import { puoOperare } from "@/lib/accesso";
import { NextRequest, NextResponse } from "next/server";
import { prisma, ensureDatabase } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  try {
    await ensureDatabase();
    const barbers = await prisma.barber.findMany({
      include: {
        _count: { select: { appointments: true } },
      },
      orderBy: { name: "asc" },
    });

    // il sito di prenotazione usa questo elenco: a chi non ha fatto l'accesso solo nome e colore
    const staff = await puoOperare();
    const formatted = barbers.map((b) => ({
      id: b.id,
      nome: b.name,
      soprannome: b.nickname || "",
      telefono: staff ? b.phone || "" : "",
      email: staff ? b.email || "" : "",
      colore: b.color || "#d97706",
      attivo: b.isActive,
      avatarUrl: b.avatarUrl || null,
      totaleAppuntamenti: staff ? b._count.appointments : 0,
    }));

    return NextResponse.json({ barbieri: formatted, operatori: formatted });
  } catch (error) {
    console.error("GET /api/barbieri error:", error);
    return NextResponse.json({ error: "Errore recupero staff" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const isAuth = await isAdminAuthenticated();
    if (!isAuth) {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
    }

    await ensureDatabase();
    const body = await req.json();
    const { nome, soprannome, telefono, email, colore } = body;

    if (!nome?.trim()) {
      return NextResponse.json({ error: "Il nome del barbiere è obbligatorio" }, { status: 400 });
    }

    const created = await prisma.barber.create({
      data: {
        name: nome.trim(),
        nickname: soprannome?.trim() || null,
        phone: telefono?.trim() || null,
        email: email?.trim() || null,
        color: colore || "#d97706",
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, barbiere: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/barbieri error:", error);
    return NextResponse.json({ error: "Errore creazione barbiere" }, { status: 500 });
  }
}
