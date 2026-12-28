"use client";

// Galleria AI (1.3.1): le immagini create con l'AI restano qui e si possono riusare senza spendere altri Lampi.
import { useCallback, useEffect, useState } from "react";
import AddonModuleGuard from "@/components/dashboard/AddonModuleGuard";
import { TAAAAC_ADDONS } from "@/lib/taaaac-client";

interface Voce { id: string; tipo: string; formato: string; richiesta: string; stile: string; livello: string; byte: number; preferita: boolean; createdAt: string }
interface Stato { voci: Voce[]; creazioni: number; byte: number; preferite: number; limiti: { creazioni: number; byte: number; preferite: number } }

const TIPI: { id: string; nome: string; nota: string }[] = [
  { id: "COORDINATO", nome: "Coordinato", nota: "Un solo sfondo per buono, tessera e biglietto" },
  { id: "BUONO_ORIZZONTALE", nome: "Buono orizzontale", nota: "Cartoncino e foto in orizzontale" },
  { id: "BUONO_VERTICALE", nome: "Buono verticale", nota: "A4, A5 e foto in piedi" },
  { id: "TESSERA", nome: "Tessera", nota: "Schermo del telefono" },
  { id: "BIGLIETTO", nome: "Biglietto da visita", nota: "Fronte e retro" },
];
const NOME_TIPO: Record<string, string> = { ...Object.fromEntries(TIPI.map((t) => [t.id, t.nome])), LOCANDINA: "Locandina" };
const STILI = [
  { id: "MINIMAL", nome: "Pulito e leggero" },
  { id: "EDITORIALE", nome: "Fotografico caldo" },
  { id: "ILLUSTRAZIONE", nome: "Illustrato" },
  { id: "NEON", nome: "Scuro e di sera" },
];

function nuovoId() {
  return `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function GalleriaAi() {
  const [stato, setStato] = useState<Stato | null>(null);
  const [tema, setTema] = useState("");
  const [tipo, setTipo] = useState("COORDINATO");
  const [stile, setStile] = useState("MINIMAL");
  const [pro, setPro] = useState(false);
  const [lavoro, setLavoro] = useState(false);
  const [messaggio, setMessaggio] = useState("");
  const [lampi, setLampi] = useState<string>("");
  const [aperta, setAperta] = useState<Voce | null>(null);

  const carica = useCallback(async () => {
    const r = await fetch("/api/galleria-ai", { cache: "no-store" }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
    if (r?.ok) setStato(r);
  }, []);
  useEffect(() => { carica(); }, [carica]);

  async function crea() {
    if (!tema.trim() || lavoro) return;
    setLavoro(true);
    setMessaggio("Sto creando lo sfondo… può volerci fino a un minuto.");
    try {
      const r = await fetch("/api/galleria-ai/genera", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tema, tipoCarta: tipo, stileFoto: stile, livello: pro ? "PRO" : "STANDARD", richiestaId: nuovoId() }),
      }).then((x) => x.json());
      if (r.ok) {
        setMessaggio(r.nonSalvata ? r.message : r.tolte ? `Fatto! Salvato in galleria (ho tolto ${r.tolte} creazioni vecchie non preferite per fare spazio).` : "Fatto! Lo sfondo è nella tua galleria.");
        if (r.restanti !== undefined) setLampi(`Lampi rimasti: ${r.lampi?.illimitato ? "illimitati" : r.restanti}`);
        setTema("");
        await carica();
      } else {
        setMessaggio(r.message || "Non sono riuscito a creare lo sfondo.");
      }
    } catch {
      setMessaggio("Errore di collegamento: riprova tra poco.");
    }
    setLavoro(false);
  }

  async function preferita(v: Voce) {
    const r = await fetch(`/api/galleria-ai/${v.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ preferita: !v.preferita }) }).then((x) => x.json());
    if (!r.ok) setMessaggio(r.messaggio || "Non è stato possibile cambiare.");
    await carica();
  }
  async function elimina(v: Voce) {
    if (!confirm("Cancellare questa creazione? Non si può recuperare.")) return;
    await fetch(`/api/galleria-ai/${v.id}`, { method: "DELETE" });
    setAperta(null);
    await carica();
  }
  function creaSimile(v: Voce) {
    setTema(v.richiesta);
    setTipo(v.tipo === "LOCANDINA" ? "COORDINATO" : v.tipo);
    setStile(v.stile || "MINIMAL");
    setAperta(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const mb = (b: number) => (b / 1048576).toFixed(1).replace(".", ",");

  const campo = "w-full min-w-0 max-w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-slate-900 text-base sm:text-sm";
  const btn = "h-11 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold flex items-center justify-center";

  return (
    <div className="max-w-4xl mx-auto p-3 sm:p-4 space-y-3 sm:space-y-4 min-w-0 overflow-x-hidden">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">🖼️ Galleria AI</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Gli sfondi creati con l&apos;AI restano qui e riusarli non costa Lampi. Nome, valore e QR li scrive sempre il programma.
        </p>
      </div>

      <section className="bg-white text-slate-900 border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-3 min-w-0">
        <b className="block text-base">Crea un nuovo sfondo</b>
        <textarea value={tema} onChange={(e) => setTema(e.target.value)} maxLength={300} rows={3} placeholder="Es. fiori di campo ad acquerello, toni verde salvia e crema" className="w-full min-w-0 max-w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-base sm:text-sm" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
          <label className="grid gap-1 text-xs font-semibold text-slate-600 min-w-0">Per
            <select value={tipo} onChange={(e) => setTipo(e.target.value)} className={campo}>
              {TIPI.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
            </select>
            <span className="text-[11px] font-normal text-slate-500">{TIPI.find((t) => t.id === tipo)?.nota}</span>
          </label>
          <label className="grid gap-1 text-xs font-semibold text-slate-600 min-w-0">Stile
            <select value={stile} onChange={(e) => setStile(e.target.value)} className={campo}>
              {STILI.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
            </select>
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={pro} onChange={(e) => setPro(e.target.checked)} className="w-5 h-5" /> Qualità massima (2 ⚡)
        </label>
        <button onClick={crea} disabled={lavoro || !tema.trim()} className="w-full sm:w-auto h-12 px-6 rounded-xl bg-slate-900 text-white font-semibold disabled:opacity-50">
          {lavoro ? "Creo…" : `Crea sfondo (${pro ? 2 : 1} ⚡)`}
        </button>
        {lampi && <p className="text-xs text-slate-500">{lampi}</p>}
        {messaggio && <p className="text-sm" role="status">{messaggio}</p>}
      </section>

      <section className="space-y-2 min-w-0">
        <b className="block text-base text-slate-900">Le tue creazioni</b>
        {stato && (
          <p className="text-xs text-slate-500">
            {stato.creazioni} di {stato.limiti.creazioni} · {mb(stato.byte)} di {mb(stato.limiti.byte)} MB · preferite {stato.preferite} di {stato.limiti.preferite}
          </p>
        )}
        {stato && stato.voci.length === 0 && <p className="text-sm text-slate-500">Ancora nessuna creazione. Scrivi sopra cosa vuoi e premi «Crea sfondo».</p>}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
          {stato?.voci.map((v) => (
            <button key={v.id} onClick={() => setAperta(v)} className="min-w-0 text-left border border-slate-200 rounded-xl overflow-hidden bg-white p-0 cursor-pointer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/galleria-ai/${v.id}/immagine?mini=1`} alt={v.richiesta} className="w-full aspect-[3/2] object-cover block bg-slate-200" />
              <div className="p-2 text-xs">
                <b className="text-slate-900">{v.preferita ? "★ " : ""}{NOME_TIPO[v.tipo] || v.tipo}</b>
                <div className="text-slate-500 truncate">{v.richiesta}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {aperta && (
        <div role="dialog" aria-modal="true" onClick={() => setAperta(null)} className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-3 z-50">
          <div onClick={(e) => e.stopPropagation()} className="bg-white text-slate-900 rounded-t-3xl sm:rounded-2xl p-3 sm:p-4 w-full max-w-2xl space-y-3 max-h-[92dvh] overflow-y-auto pb-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/galleria-ai/${aperta.id}/immagine`} alt={aperta.richiesta} className="w-full rounded-xl" />
            <div className="text-xs sm:text-sm"><b>{NOME_TIPO[aperta.tipo] || aperta.tipo}</b> · {new Date(aperta.createdAt).toLocaleDateString("it-IT")} · {mb(aperta.byte)} MB<br />{aperta.richiesta}</div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => preferita(aperta).then(() => setAperta(null))} className={btn}>{aperta.preferita ? "★ Togli preferito" : "☆ Preferito"}</button>
              <a href={`/api/galleria-ai/${aperta.id}/immagine?scarica=1`} className={btn}>Scarica</a>
              <button onClick={() => creaSimile(aperta)} className={btn}>Crea una simile</button>
              <button onClick={() => elimina(aperta)} className={`${btn} text-rose-700`}>Cancella</button>
              <button onClick={() => setAperta(null)} className={`${btn} col-span-2 bg-slate-900 text-white border-slate-900`}>Chiudi</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function GalleriaAiPage() {
  return (
    <AddonModuleGuard
      addonId={TAAAAC_ADDONS.GRAFICA_CARTE}
      title="Galleria AI"
      description="Crea sfondi con l'intelligenza artificiale e riusali quando vuoi senza spendere altri Lampi."
      icon="🎨"
    >
      <GalleriaAi />
    </AddonModuleGuard>
  );
}
