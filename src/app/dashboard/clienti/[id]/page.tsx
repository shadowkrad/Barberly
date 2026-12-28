"use client";

import { useState, useEffect, use, useCallback } from "react";
import Link from "next/link";
import { differenceInCalendarDays } from "date-fns";
import { useRouter } from "next/navigation";
import {
  Users,
  Phone,
  Mail,
  Award,
  Scissors,
  Calendar,
  Save,
  Trash2,
  ShieldCheck,
  MessageCircle,
  Clock,
  ArrowLeft,
  Check,
} from "lucide-react";
import { generaLinkWhatsApp } from "@/lib/whatsapp";
import { classificaTelefono, ETICHETTA_TELEFONO, puoRicevereMessaggi } from "@/lib/phone";
import ClienteFedeltaPanel from "@/components/dashboard/ClienteFedeltaPanel";

/** Giorni al prossimo compleanno (0 = oggi), oppure null se la data di nascita non c'è. */
function giorniAlCompleanno(dataNascita?: string | null): number | null {
  if (!dataNascita) return null;
  const n = new Date(dataNascita);
  if (isNaN(n.getTime())) return null;
  const oggi = new Date();
  const base = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate());
  let prossimo = new Date(base.getFullYear(), n.getUTCMonth(), n.getUTCDate());
  if (prossimo < base) prossimo = new Date(base.getFullYear() + 1, n.getUTCMonth(), n.getUTCDate());
  return differenceInCalendarDays(prossimo, base);
}

export default function BarberlyClienteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [cliente, setCliente] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [duplicatoId, setDuplicatoId] = useState<string | null>(null);

  const ricaricaCliente = useCallback(async () => {
    try {
      const r = await fetch(`/api/clienti/${id}`);
      const data = await r.json();
      setCliente(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    ricaricaCliente();
  }, [ricaricaCliente]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    setErrore(null);
    setDuplicatoId(null);
    try {
      const { puntiFedelta: _p, buoni: _b, movimentiPunti: _m, appuntamenti: _a, tokenTessera: _t, ...dati } = cliente;
      const res = await fetch(`/api/clienti/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...dati, dataNascita: cliente.dataNascita ? String(cliente.dataNascita).slice(0, 10) : "" }),
      });
      if (res.ok) {
        setFeedback("Scheda cliente aggiornata con successo!");
        setTimeout(() => setFeedback(null), 3000);
      } else {
        const err = await res.json();
        setErrore(err.error || "Errore durante il salvataggio");
        setDuplicatoId(res.status === 409 ? err.clienteEsistente?.id || null : null);
      }
    } catch (e: any) {
      setErrore("Errore di connessione: " + (e?.message || ""));
    } finally {
      setSaving(false);
    }
  };

  const handleGdprDelete = async () => {
    if (
      confirm(
        "Sei sicuro di voler anonimizzare questo cliente ai sensi del GDPR? I suoi dati personali e recapiti verranno cancellati in modo irreversibile, preservando solo il totale delle visite contabili."
      )
    ) {
      await fetch(`/api/clienti/${id}`, { method: "DELETE" });
      router.push("/dashboard/clienti");
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex items-center gap-3 text-slate-400 font-medium text-sm">
          <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
          Caricamento scheda cliente...
        </div>
      </div>
    );
  }

  if (!cliente || cliente.error) {
    return (
      <div className="p-8 max-w-4xl mx-auto space-y-4">
        <p className="text-rose-400 font-bold">Cliente non trovato.</p>
        <Link
          href="/dashboard/clienti"
          className="text-xs text-amber-400 hover:underline flex items-center gap-1"
        >
          <ArrowLeft className="w-4 h-4" /> Torna all&apos;anagrafica clienti
        </Link>
      </div>
    );
  }

  const tipoTel = classificaTelefono(cliente.telefono);
  const riceveMessaggi = puoRicevereMessaggi(cliente.telefono);
  const giorniCompleanno = giorniAlCompleanno(cliente.dataNascita);
  const eta = cliente.dataNascita
    ? Math.floor((Date.now() - new Date(cliente.dataNascita).getTime()) / (365.25 * 24 * 3600 * 1000))
    : null;

  const campoBase = "block w-full min-w-0 max-w-full box-border border border-slate-800 rounded-lg px-3 text-base sm:text-sm mt-1 bg-slate-950 text-white focus:outline-none focus:border-amber-500";
  const campo = `${campoBase} appearance-none [-webkit-appearance:none] h-11 sm:h-10`;
  const campoArea = `${campoBase} py-2`;
  const etichetta = "text-xs font-semibold text-slate-400";

  return (
    <div className="p-1 sm:p-4 max-w-4xl mx-auto space-y-3 sm:space-y-6 pb-40 sm:pb-6 min-w-0">
      <div className="flex items-center justify-between gap-3">
        <Link href="/dashboard/clienti" className="inline-flex items-center gap-1.5 text-xs text-amber-400 font-semibold hover:underline">
          <ArrowLeft className="w-4 h-4" />
          Torna alla lista clienti
        </Link>
        <button
          onClick={handleGdprDelete}
          type="button"
          className="text-xs text-rose-400 hover:text-rose-300 font-medium px-3 py-1 border border-rose-500/30 rounded-lg hover:bg-rose-500/10 cursor-pointer"
        >
          Anonimizza
        </button>
      </div>

      {errore && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold rounded-xl">
          {errore}{" "}
          {duplicatoId && (
            <Link href={`/dashboard/clienti/${duplicatoId}`} className="underline text-amber-400">
              Apri la scheda esistente →
            </Link>
          )}
        </div>
      )}

      {feedback && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold rounded-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Intestazione scheda */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-white">
              {cliente.nome} {cliente.cognome}
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
              <span
                className={`px-2.5 py-1 rounded-full font-semibold border ${
                  riceveMessaggi
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                    : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                }`}
              >
                📞 {ETICHETTA_TELEFONO[tipoTel]}
              </span>
              {eta !== null && eta >= 0 && (
                <span className="px-2.5 py-1 rounded-full font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                  {eta} anni
                </span>
              )}
              {giorniCompleanno !== null && giorniCompleanno <= 30 && (
                <span className="px-2.5 py-1 rounded-full font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                  🎂 {giorniCompleanno === 0 ? "Compleanno oggi" : `Compleanno tra ${giorniCompleanno} giorni`}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:flex gap-2 mt-3">
              <a href={`tel:${cliente.telefono}`} className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition">
                <Phone className="w-3.5 h-3.5 text-amber-400" />
                Chiama
              </a>
              {riceveMessaggi && (
                <a
                  href={generaLinkWhatsApp(cliente.telefono, `Ciao ${cliente.nome}! Ti contattiamo da Barberly.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-semibold transition"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-3 text-center sm:min-w-[220px]">
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-2 sm:p-3">
              <div className="text-xl sm:text-2xl font-extrabold text-amber-400">{cliente.puntiFedelta ?? 0}</div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase">Punti fedeltà</div>
            </div>
            <div className="rounded-xl bg-slate-800 border border-slate-700 p-2 sm:p-3">
              <div className="text-xl sm:text-2xl font-extrabold text-white">{cliente.appuntamenti?.length ?? 0}</div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase">Visite recenti</div>
            </div>
          </div>
        </div>
      </div>

      {/* Anagrafica */}
      <form onSubmit={handleUpdate} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-white">Dati del cliente</h2>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div>
            <label className={etichetta}>Nome</label>
            <input type="text" required value={cliente.nome || ""} onChange={(e) => setCliente({ ...cliente, nome: e.target.value })} className={campo} />
          </div>
          <div>
            <label className={etichetta}>Cognome</label>
            <input type="text" required value={cliente.cognome || ""} onChange={(e) => setCliente({ ...cliente, cognome: e.target.value })} className={campo} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className={etichetta}>Telefono</label>
            <input type="tel" required value={cliente.telefono || ""} onChange={(e) => setCliente({ ...cliente, telefono: e.target.value })} className={campo} />
            {tipoTel === "FISSO" && (
              <p className="text-[11px] text-amber-400 mt-1">
                Telefono fisso: non può ricevere WhatsApp o messaggi. Per i buoni e gli avvisi si usa l&apos;email, se presente, oppure si avvisa a voce.
              </p>
            )}
            {tipoTel === "NON_VALIDO" && (
              <p className="text-[11px] text-amber-400 mt-1">Numero da verificare: sembra incompleto.</p>
            )}
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className={etichetta}>Email <span className="font-normal text-slate-500">(facoltativa)</span></label>
            <input
              type="email"
              value={cliente.email || ""}
              placeholder="Serve per inviare buoni e comunicazioni"
              onChange={(e) => setCliente({ ...cliente, email: e.target.value })}
              className={campo}
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className={etichetta}>Data di nascita <span className="font-normal text-slate-500">(facoltativa)</span></label>
            <input
              type="date"
              max={new Date().toISOString().slice(0, 10)}
              value={cliente.dataNascita ? String(cliente.dataNascita).slice(0, 10) : ""}
              onChange={(e) => setCliente({ ...cliente, dataNascita: e.target.value || null })}
              className={campo}
            />
            <p className="text-[11px] text-slate-500 mt-1">Serve per il buono compleanno.</p>
          </div>
        </div>

        <div>
          <label className={etichetta}>Note e preferenze</label>
          <textarea
            rows={3}
            value={cliente.note || ""}
            onChange={(e) => setCliente({ ...cliente, note: e.target.value })}
            className={campoArea}
            placeholder="Taglio, barba, preferenze, prodotti usati..."
          />
        </div>

        <details className="group rounded-xl border border-slate-800 bg-slate-950/50">
          <summary className="cursor-pointer list-none flex items-center justify-between gap-2 px-3 py-3 text-sm font-semibold text-slate-200 [&::-webkit-details-marker]:hidden">
            <span>Consensi</span>
            <span className="text-[11px] font-medium text-slate-400">
              Privacy {cliente.consensoPrivacy ? "✓" : "✗"} · Promozioni {cliente.consensoMarketing ? "✓" : "✗"} <span className="ml-1 text-slate-500">▾</span>
            </span>
          </summary>
          <div className="px-3 pb-3 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 flex items-start gap-3 cursor-pointer">
              <input type="checkbox" checked={cliente.consensoPrivacy || false} onChange={(e) => setCliente({ ...cliente, consensoPrivacy: e.target.checked })} className="accent-amber-500 mt-0.5" />
              <span className="text-xs text-slate-400">
                <span className="block font-semibold text-slate-200">Privacy (GDPR)</span>
                {cliente.consensoPrivacy ? "Consenso rilasciato." : "Consenso non ancora esplicitato."}
              </span>
            </label>
            <label className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 flex items-start gap-3 cursor-pointer">
              <input type="checkbox" checked={cliente.consensoMarketing || false} onChange={(e) => setCliente({ ...cliente, consensoMarketing: e.target.checked })} className="accent-amber-500 mt-0.5" />
              <span className="text-xs text-slate-400">
                <span className="block font-semibold text-slate-200">Comunicazioni e promozioni</span>
                {cliente.consensoMarketing ? "Accetta offerte e buoni." : "Non ha dato il consenso."}
              </span>
            </label>
          </div>
        </details>

        <button
          type="submit"
          disabled={saving}
          className="hidden sm:inline-block px-5 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 rounded-xl text-sm font-bold transition cursor-pointer"
        >
          {saving ? "Salvataggio..." : "Salva Modifiche"}
        </button>
        <div className="sm:hidden fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] inset-x-3 z-[45]">
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] bg-amber-500 active:scale-[0.98] disabled:opacity-60 text-slate-950 font-bold text-base rounded-2xl shadow-lg"
          >
            {saving ? "Salvo..." : "💾 Salva modifiche"}
          </button>
        </div>
      </form>

      {/* Fedeltà, punti e invio tessera */}
      <ClienteFedeltaPanel
        clienteId={cliente.id}
        nomeCliente={`${cliente.nome || ""} ${cliente.cognome || ""}`.trim()}
        telefono={cliente.telefono || ""}
        email={cliente.email}
        punti={cliente.puntiFedelta ?? 0}
        tokenTessera={cliente.tokenTessera}
        movimenti={cliente.movimentiPunti || []}
        nomeAttivita={cliente.nomeAttivita}
        dark
        accent="amber"
        onSaldoAggiornato={ricaricaCliente}
      />

      {/* Buoni */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 sm:p-6 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Buoni</h2>
          <Link href="/dashboard/gift-cards" className="text-[11px] text-amber-400 font-semibold hover:underline">
            Gestisci buoni →
          </Link>
        </div>
        {(cliente.buoni || []).length === 0 ? (
          <p className="text-xs text-slate-500">Nessun buono attivo per questo cliente.</p>
        ) : (
          <div className="divide-y divide-slate-800">
            {cliente.buoni.map((b: any) => (
              <div key={b.id} className="py-2 text-xs">
                <p className="text-slate-200 font-medium">
                  {b.tipoValore === "PERCENTUALE"
                    ? `${b.percentuale}% di sconto`
                    : b.tipoValore === "SERVIZIO"
                    ? b.descrizioneServizio
                    : `${Number(b.saldoResiduo).toFixed(2)} € di credito`}
                </p>
                <p className="text-[10px] text-slate-500">
                  <span className="font-mono">{b.codice}</span> ·{" "}
                  {b.dataScadenza ? `scade il ${new Date(b.dataScadenza).toLocaleDateString("it-IT")}` : "senza scadenza"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Storico Visite Appuntamenti */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 sm:p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Calendar className="w-5 h-5 text-amber-500" />
          Storico appuntamenti ({cliente.appuntamenti?.length || 0})
        </h2>

        {(!cliente.appuntamenti || cliente.appuntamenti.length === 0) ? (
          <p className="text-xs text-slate-500 italic py-4 text-center">
            Nessun appuntamento registrato finora per questo cliente.
          </p>
        ) : (
          <div className="divide-y divide-slate-800">
            {cliente.appuntamenti.map((a: any) => (
              <div
                key={a.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-xs text-white flex items-center gap-2">
                    <span>{new Date(a.data).toLocaleDateString("it-IT")}</span>
                    <span className="font-mono text-amber-400 text-[11px] font-semibold">{a.orario}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                    <span className="flex items-center gap-1">
                      <Scissors className="w-3 h-3 text-amber-500" />
                      {a.servizio}
                    </span>
                    <span>•</span>
                    <span>Poltrona: {a.barbiere}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-bold text-slate-200">
                    € {Number(a.prezzo || 0).toFixed(2)}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      a.stato === "COMPLETED"
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                        : a.stato === "CANCELLED"
                        ? "bg-rose-500/10 text-rose-400 border-rose-500/30 line-through"
                        : a.stato === "CHANGE_REQUESTED"
                        ? "bg-sky-500/10 text-sky-300 border-sky-500/30"
                        : a.stato === "CONFIRMED"
                        ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                        : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                    }`}
                  >
                    {a.stato === "PENDING" ? "⏳ In attesa"
                      : a.stato === "CONFIRMED" ? "✅ Confermato"
                      : a.stato === "COMPLETED" ? "✨ Completato"
                      : a.stato === "CHANGE_REQUESTED" ? "🔄 Modifica"
                      : a.stato === "CANCELLED" ? "❌ Annullato"
                      : a.stato === "NO_SHOW" ? "🚫 No-show"
                      : a.stato === "IN_PROGRESS" ? "💈 In poltrona"
                      : a.stato}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
