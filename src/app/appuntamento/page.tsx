"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

interface Dati {
  data: string;
  oraInizio: string;
  oraFine: string;
  stato: string;
  servizio: string;
  barbiere: string;
  cliente: string;
  passato: boolean;
}

function Contenuto() {
  const token = useSearchParams().get("token") || "";
  const [dati, setDati] = useState<Dati | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [caricamento, setCaricamento] = useState(true);
  const [modo, setModo] = useState<"scelta" | "sposta">("scelta");
  const [nuovaData, setNuovaData] = useState("");
  const [nuovaOra, setNuovaOra] = useState("");
  const [nota, setNota] = useState("");
  const [inCorso, setInCorso] = useState(false);
  const [esito, setEsito] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/appuntamento-cliente?token=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Link non valido o scaduto.");
        setDati(d.appuntamento);
      })
      .catch((e) => setErrore(e.message))
      .finally(() => setCaricamento(false));
  }, [token]);

  async function invia(action: "cancel" | "modify") {
    setInCorso(true);
    setErrore(null);
    try {
      const r = await fetch("/api/appuntamento-cliente", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action, nota, nuovaData: nuovaData || undefined, nuovaOra: nuovaOra || undefined }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Non è stato possibile completare l'operazione.");
      setEsito(
        action === "cancel"
          ? "Il tuo appuntamento è stato annullato. Grazie per avercelo comunicato."
          : "Abbiamo ricevuto la tua richiesta. Ti confermeremo il nuovo orario appena possibile."
      );
    } catch (e) {
      setErrore((e as Error).message);
    } finally {
      setInCorso(false);
    }
  }

  const dataLeggibile = dati
    ? new Date(dati.data).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : "";
  const modificabile = !!dati && ["CONFIRMED", "PENDING"].includes(dati.stato) && !dati.passato;

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-5">
        <h1 className="text-xl font-black text-slate-900">Il tuo appuntamento</h1>

        {caricamento && <p className="text-sm text-slate-500">Un attimo…</p>}
        {!caricamento && errore && !dati && <p className="text-sm font-semibold text-red-600">{errore}</p>}

        {dati && !esito && (
          <>
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 space-y-1">
              <p><strong>Servizio:</strong> {dati.servizio}</p>
              <p><strong>Barbiere:</strong> {dati.barbiere}</p>
              <p className="capitalize"><strong>Giorno:</strong> {dataLeggibile}</p>
              <p><strong>Orario:</strong> dalle {dati.oraInizio} alle {dati.oraFine}</p>
              {dati.stato === "CANCELLED" && <p className="font-bold text-red-700">Questo appuntamento è stato annullato.</p>}
              {dati.stato === "CHANGE_REQUESTED" && <p className="font-bold text-sky-700">Abbiamo ricevuto la tua richiesta di modifica: ti ricontatteremo presto.</p>}
            </div>

            {modificabile && modo === "scelta" && (
              <div className="grid gap-2">
                <button type="button" onClick={() => setModo("sposta")} className="w-full py-3 rounded-xl bg-slate-900 text-white font-bold text-sm cursor-pointer">
                  Chiedi di spostarlo
                </button>
                <button
                  type="button"
                  disabled={inCorso}
                  onClick={() => { if (window.confirm("Vuoi davvero annullare l'appuntamento?")) invia("cancel"); }}
                  className="w-full py-3 rounded-xl border border-red-300 text-red-700 font-bold text-sm cursor-pointer disabled:opacity-60"
                >
                  Annulla appuntamento
                </button>
              </div>
            )}

            {modificabile && modo === "sposta" && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">Indica quando preferiresti venire. Il salone ti confermerà il nuovo orario.</p>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-bold text-slate-600">Giorno
                    <input type="date" value={nuovaData} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setNuovaData(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-2 text-sm" />
                  </label>
                  <label className="text-xs font-bold text-slate-600">Ora
                    <input type="time" value={nuovaOra} onChange={(e) => setNuovaOra(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-2 text-sm" />
                  </label>
                </div>
                <textarea value={nota} onChange={(e) => setNota(e.target.value)} maxLength={300} placeholder="Una nota per il salone (facoltativa)" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm" rows={3} />
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setModo("scelta")} className="py-3 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm cursor-pointer">Indietro</button>
                  <button type="button" disabled={inCorso} onClick={() => invia("modify")} className="py-3 rounded-xl bg-slate-900 text-white font-bold text-sm cursor-pointer disabled:opacity-60">Invia richiesta</button>
                </div>
              </div>
            )}

            {errore && <p className="text-sm font-semibold text-red-600">{errore}</p>}
          </>
        )}

        {esito && <p className="text-sm font-semibold text-emerald-700">{esito}</p>}
      </div>
    </main>
  );
}

export default function AppuntamentoClientePage() {
  return (
    <Suspense fallback={null}>
      <Contenuto />
    </Suspense>
  );
}
