// Le sole pagine che un collaboratore può aprire: tutto il resto è del titolare.
import { verificaCookieFirmato } from "./firma-sessione";

export const PAGINE_COLLABORATORE = [
  { href: "/dashboard/calendario", label: "Calendario" },
  { href: "/dashboard/appuntamenti", label: "Appuntamenti" },
];
export const PRIMA_PAGINA = PAGINE_COLLABORATORE[0].href;

export const paginaDelCollaboratore = (percorso: string) =>
  PAGINE_COLLABORATORE.some((v) => percorso === v.href || (v.href !== "/dashboard" && percorso.startsWith(v.href + "/")));

/** Controllo leggero (solo la firma), per il middleware: la revoca la controllano pagine e API sul database. */
export async function cookieCollaboratoreFirmato(valore: string | undefined): Promise<boolean> {
  const [id, versione, scade, firma] = (valore || "").split(".");
  if (!id || !firma) return false;
  return verificaCookieFirmato(`barberly-collab:${id}:${Number(versione)}`, `${scade}.${firma}`);
}
