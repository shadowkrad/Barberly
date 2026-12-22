import { creaCookieFirmato, verificaCookieFirmato } from "@/lib/firma-sessione";
import { appUrl } from "@/lib/app-url";

/**
 * Link personale con cui il cliente vede, annulla o chiede di spostare il proprio appuntamento (1.3.3).
 * Non serve salvare nulla nel database: il link contiene l'appuntamento e una firma che solo questo gestionale sa fare.
 * Vale fino a un giorno dopo l'appuntamento.
 */
export async function creaTokenAppuntamento(appuntamentoId: string, dataAppuntamento: Date): Promise<string> {
  const giorni = Math.max(2, Math.ceil((dataAppuntamento.getTime() - Date.now()) / 86400000) + 2);
  const firmato = await creaCookieFirmato(`appuntamento:${appuntamentoId}`, giorni);
  return `${appuntamentoId}.${firmato}`;
}

/** Restituisce l'id dell'appuntamento se il link è autentico e non scaduto, altrimenti null. */
export async function leggiTokenAppuntamento(token: string | null | undefined): Promise<string | null> {
  if (!token) return null;
  const punto = token.indexOf(".");
  if (punto < 1) return null;
  const id = token.slice(0, punto);
  const valido = await verificaCookieFirmato(`appuntamento:${id}`, token.slice(punto + 1));
  return valido ? id : null;
}

export async function linkAppuntamento(appuntamentoId: string, dataAppuntamento: Date): Promise<string> {
  return `${appUrl()}/appuntamento?token=${encodeURIComponent(await creaTokenAppuntamento(appuntamentoId, dataAppuntamento))}`;
}
