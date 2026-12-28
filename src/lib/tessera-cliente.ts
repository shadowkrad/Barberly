// Come si leggono e si creano i clienti in Barberly per la richiesta della tessera.
import { prisma } from "@/lib/db";
import { sendNotificationMail } from "./taaaac-mailer";


export async function elencoClienti(): Promise<{ id: string; email: string | null; telefono: string | null }[]> {
  const righe = await prisma.client.findMany({ select: { id: true, email: true, phone: true } });
  return righe.map((r) => ({ id: r.id, email: r.email, telefono: r.phone }));
}

export async function leggiCliente(id: string): Promise<{ nome: string; email: string | null } | null> {
  const c = await prisma.client.findUnique({ where: { id }, select: { firstName: true, email: true } });
  return c && { nome: c.firstName || "", email: c.email };
}

export async function creaCliente(d: { nome: string; cognome: string; email: string; telefono: string; promozioni: boolean; dataNascita?: string }): Promise<string> {
  return (await prisma.client.create({ data: { firstName: d.nome, lastName: d.cognome, phone: d.telefono, email: d.email, privacyConsent: true, marketingConsent: d.promozioni, birthDate: d.dataNascita ? new Date(d.dataNascita) : null }, select: { id: true } })).id;
}

export async function togliToken(id: string): Promise<void> {
  await prisma.client.update({ where: { id }, data: { loyaltyToken: null } });
}

export async function nomeAttivita(): Promise<string> {
  return (await prisma.tenantLocalCache.findUnique({ where: { id: "singleton" } }).catch(() => null))?.brandName || "la nostra attività";
}

export async function inviaEmail(to: string, subject: string, html: string, senderName: string): Promise<boolean> {
  return (await sendNotificationMail({ to, subject, html, senderName })).success;
}

export async function leggiToken(id: string): Promise<string | null> {
  return (await prisma.client.findUnique({ where: { id }, select: { loyaltyToken: true } }))?.loyaltyToken ?? null;
}
