"use client";

import React, { useEffect, useState } from "react";
import {
  Scissors,
  User,
  Calendar,
  Clock,
  CheckCircle2,
  Phone,
  MessageSquare,
  Sparkles,
  ChevronRight,
  ArrowLeft,
  Award,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";

interface ServiceItem {
  id: string;
  name: string;
  description?: string | null;
  durationMinutes: number;
  price: number;
  category: string;
}

interface BarberItem {
  id: string;
  name: string;
  nickname?: string | null;
}

interface BookingWizardProps {
  services: ServiceItem[];
  barbers: BarberItem[];
  brandName: string;
  phone?: string | null;
}

const AVAILABLE_SLOTS = [
  "09:30",
  "10:15",
  "11:00",
  "11:45",
  "12:30",
  "14:30",
  "15:15",
  "16:00",
  "16:45",
  "17:30",
  "18:15",
  "19:00",
];

export function BookingWizard({
  services,
  barbers,
  brandName,
  phone,
}: BookingWizardProps) {
  const [step, setStep] = useState<number>(1);
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(
    services[0] || null
  );
  const [selectedBarberId, setSelectedBarberId] = useState<string>("ANY");
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [selectedTime, setSelectedTime] = useState<string>("10:15");
  // Fasce bloccate dal titolare per il giorno scelto (pause, commissioni...): quegli orari non si possono scegliere
  const [fasceBloccate, setFasceBloccate] = useState<Array<{ oraInizio: string | null; oraFine: string | null; operatoreId: string | null }>>([]);
  useEffect(() => {
    let attivo = true;
    fetch(`/api/public/blocchi?data=${selectedDate}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { blocchi: [] }))
      .then((d) => {
        if (attivo) setFasceBloccate(d.blocchi || []);
      })
      .catch(() => {
        if (attivo) setFasceBloccate([]);
      });
    return () => {
      attivo = false;
    };
  }, [selectedDate]);
  const slotBloccato = (slot: string): boolean => {
    const [h, m] = slot.split(":").map(Number);
    const ini = h * 60 + m;
    const fin = ini + (selectedService?.durationMinutes || 30);
    return fasceBloccate.some((b) => {
      if (b.operatoreId && selectedBarberId !== "ANY" && b.operatoreId !== selectedBarberId) return false;
      const bi = b.oraInizio ? Number(b.oraInizio.split(":")[0]) * 60 + Number(b.oraInizio.split(":")[1]) : 0;
      const bf = b.oraFine ? Number(b.oraFine.split(":")[0]) * 60 + Number(b.oraFine.split(":")[1]) : 24 * 60;
      return ini < bf && fin > bi;
    });
  };
  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [customerEmail, setCustomerEmail] = useState<string>("");
  const [customerBirthDate, setCustomerBirthDate] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<any | null>(null);

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService || !selectedTime || !customerName || !customerPhone) {
      setErrorMsg("Per favore compila tutti i campi richiesti.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/public/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedService.id,
          barberId: selectedBarberId,
          date: selectedDate,
          time: selectedTime,
          customerName,
          customerPhone,
          customerEmail,
          customerBirthDate: customerBirthDate || undefined,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Errore durante la prenotazione");
      }

      setBookingSuccess({ ...data.appointment, linkGestione: data.linkGestione || null });
      setStep(5);
    } catch (err: any) {
      setErrorMsg(err.message || "Errore di connessione. Riprova.");
    } finally {
      setLoading(false);
    }
  };

  const selectedBarberName =
    selectedBarberId === "ANY"
      ? "Qualsiasi barbiere disponibile"
      : barbers.find((b) => b.id === selectedBarberId)?.name || "Barbiere";

  return (
    <div
      id="prenota"
      className="bg-white border border-slate-200/90 rounded-2xl shadow-sm p-6 sm:p-8 max-w-4xl mx-auto"
    >
      {/* Progress Steps Header stile Schedly */}
      {step < 5 && (
        <div className="mb-8 space-y-3">
          <div className="flex items-center justify-center gap-1 sm:gap-2">
            {["Trattamento", "Barbiere", "Data & Ora", "I tuoi dati"].map((label, idx) => {
              const currentIdx = step - 1;
              return (
                <div key={idx} className="flex items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      idx < currentIdx
                        ? "bg-amber-600 text-white"
                        : idx === currentIdx
                        ? "bg-amber-600 text-white ring-4 ring-amber-100"
                        : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {idx < currentIdx ? "✓" : idx + 1}
                  </div>
                  {idx < 3 && (
                    <div
                      className={`w-5 sm:w-10 h-0.5 ${
                        idx < currentIdx ? "bg-amber-500" : "bg-slate-200"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-center text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Step {step} di 4: <span className="text-amber-600 font-bold">{["Trattamento", "Barbiere", "Data & Ora", "I tuoi dati"][step - 1]}</span>
          </p>
        </div>
      )}

      {/* STEP 1: Scelta Servizio */}
      {step === 1 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              Scegli il tuo Trattamento
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Seleziona il servizio desiderato tra tagli classici, cura della barba e rituali completi.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {services.map((srv) => {
              const isSelected = selectedService?.id === srv.id;
              return (
                <div
                  key={srv.id}
                  onClick={() => setSelectedService(srv)}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    isSelected
                      ? "border-amber-600 bg-amber-50/40 shadow-xs"
                      : "border-slate-200 hover:border-slate-300 bg-slate-50/50"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">
                        {srv.name}
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {srv.description || "Trattamento professionale dedicato allo stile maschile."}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-amber-700 font-mono ml-2">
                      {formatPrice(srv.price)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-200/60 text-[11px] font-medium text-slate-500">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{srv.durationMinutes} minuti</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={() => setStep(2)}
              disabled={!selectedService}
              className="taaaac-btn-accent text-sm"
            >
              <span>Continua</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Scelta Barbiere */}
      {step === 2 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              Scegli il tuo Barbiere di Fiducia
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Affidati al tuo barbiere preferito oppure scegli il primo disponibile per la massima flessibilità.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {/* Qualsiasi */}
            <div
              onClick={() => setSelectedBarberId("ANY")}
              className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex flex-col items-center text-center ${
                selectedBarberId === "ANY"
                  ? "border-amber-600 bg-amber-50/40 shadow-xs"
                  : "border-slate-200 hover:border-slate-300 bg-slate-50/50"
              }`}
            >
              <div className="w-12 h-12 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center mb-3">
                <Sparkles className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">
                Prima Poltrona Libera
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                Consigliato per gli orari più richiesti
              </p>
            </div>

            {barbers.map((b) => {
              const isSelected = selectedBarberId === b.id;
              return (
                <div
                  key={b.id}
                  onClick={() => setSelectedBarberId(b.id)}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex flex-col items-center text-center ${
                    isSelected
                      ? "border-amber-600 bg-amber-50/40 shadow-xs"
                      : "border-slate-200 hover:border-slate-300 bg-slate-50/50"
                  }`}
                >
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-800 font-bold flex items-center justify-center mb-3 border border-slate-200">
                    {b.name.charAt(0)}
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm">{b.name}</h4>
                  {b.nickname && (
                    <p className="text-xs text-amber-600 font-semibold mt-0.5">
                      "{b.nickname}"
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400 mt-1">
                    Master Barber
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-4">
            <button
              onClick={() => setStep(1)}
              className="taaaac-btn-secondary text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Indietro</span>
            </button>
            <button
              onClick={() => setStep(3)}
              className="taaaac-btn-accent text-sm"
            >
              <span>Scegli Data e Ora</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Data e Orario */}
      {step === 3 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              Data e Slot Orario
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Seleziona il giorno e l'orario perfetto per il tuo appuntamento.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Selettore Giorno */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Seleziona Giorno
              </label>
              <input
                type="date"
                value={selectedDate}
                min={new Date().toISOString().split("T")[0]}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
                <p className="font-semibold text-slate-800">Riepilogo Scelta:</p>
                <p className="mt-1">
                  <strong>Servizio:</strong> {selectedService?.name} (
                  {selectedService?.durationMinutes} min)
                </p>
                <p>
                  <strong>Barbiere:</strong> {selectedBarberName}
                </p>
              </div>
            </div>

            {/* Griglia Orari Disponibili */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Orari Disponibili
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {AVAILABLE_SLOTS.map((slot) => {
                  const isSelected = selectedTime === slot;
                  const bloccato = slotBloccato(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={bloccato}
                      onClick={() => setSelectedTime(slot)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold font-mono transition-all ${
                        bloccato
                          ? "bg-slate-100 border border-slate-200 text-slate-300 line-through cursor-not-allowed"
                          : isSelected
                          ? "bg-slate-900 text-amber-400 shadow-xs ring-2 ring-amber-500 cursor-pointer"
                          : "bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4">
            <button
              onClick={() => setStep(2)}
              className="taaaac-btn-secondary text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Indietro</span>
            </button>
            <button
              onClick={() => setStep(4)}
              className="taaaac-btn-accent text-sm"
            >
              <span>Inserisci i Tuoi Dati</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: Dati Cliente & Conferma */}
      {step === 4 && (
        <form onSubmit={handleSubmitBooking} className="space-y-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              I tuoi recapiti per la conferma
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Riceverai il promemoria dell'appuntamento direttamente via WhatsApp o SMS.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome e Cognome *
              </label>
              <input
                type="text"
                required
                placeholder="Es. Mario Rossi"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Numero di Telefono (WhatsApp) *
              </label>
              <input
                type="tel"
                required
                placeholder="Es. 340 1234567"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email (opzionale)
              </label>
              <input
                type="email"
                placeholder="mario.rossi@email.com"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Data di nascita <span className="font-normal text-slate-400">(facoltativa, ma consigliata)</span>
              </label>
              <input
                type="date"
                max={new Date().toISOString().slice(0, 10)}
                value={customerBirthDate}
                onChange={(e) => setCustomerBirthDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <p className="text-[11px] text-slate-500 mt-1">Così possiamo farti gli auguri e riservarti una sorpresa per il tuo compleanno 🎂</p>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Note o Preferenze (opzionale)
              </label>
              <input
                type="text"
                placeholder="Es. Preferisco forbice a lama piena, barba sfumata a zero..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Scheda Riepilogo Prezzo */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 font-medium">Totale al banco:</p>
              <p className="text-lg font-bold text-slate-900">
                {selectedService?.name}
              </p>
              <p className="text-xs text-slate-500">
                {selectedDate} alle {selectedTime} con {selectedBarberName}
              </p>
            </div>
            <span className="text-2xl font-extrabold text-amber-600 font-mono">
              {formatPrice(selectedService?.price || 0)}
            </span>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="taaaac-btn-secondary text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Indietro</span>
            </button>
            <button
              type="submit"
              disabled={loading}
              className="taaaac-btn-accent text-sm px-6 shadow-md"
            >
              {loading ? (
                <span>Elaborazione in corso...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Conferma Prenotazione</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* STEP 5: Successo Prenotazione */}
      {step === 5 && bookingSuccess && (
        <div className="text-center py-8 space-y-5 animate-in fade-in zoom-in-95 duration-200">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Prenotazione Confermata
            </span>
            <h3 className="text-2xl font-extrabold text-slate-900 mt-2">
              Ti aspettiamo in poltrona, {bookingSuccess.clientName}!
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Il tuo appuntamento è stato registrato con successo. Ti aspettiamo!
            </p>
          </div>

          <div className="max-w-md mx-auto p-4 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-200/60">
              <span className="text-slate-500">Servizio:</span>
              <span className="font-bold text-slate-900">
                {bookingSuccess.serviceName}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-200/60">
              <span className="text-slate-500">Barbiere:</span>
              <span className="font-bold text-slate-900">
                {bookingSuccess.barberName}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-200/60">
              <span className="text-slate-500">Orario:</span>
              <span className="font-bold text-slate-900 font-mono">
                {bookingSuccess.startTime} - {bookingSuccess.endTime}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Importo previsto:</span>
              <span className="font-bold text-amber-600 font-mono">
                {formatPrice(bookingSuccess.price)}
              </span>
            </div>
          </div>

          {bookingSuccess.linkGestione && (
            <div className="max-w-md mx-auto text-xs text-slate-500">
              Se cambi idea puoi{" "}
              <a href={bookingSuccess.linkGestione} className="font-bold text-slate-900 underline">
                annullare o chiedere di spostare l&apos;appuntamento
              </a>
              . Salva questo link: è personale.
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
            {phone && (
              <a
                href={`https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                  `Ciao! Ho appena prenotato un appuntamento per ${bookingSuccess.serviceName} alle ${bookingSuccess.startTime}. Nome: ${bookingSuccess.clientName}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="taaaac-btn-secondary text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50 w-full sm:w-auto"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Invia promemoria WhatsApp al salone</span>
              </a>
            )}
            {customerPhone && (
              <a
                href={`https://admin.taaaac.eu/api/telegram/connect?subdomain=${typeof window !== "undefined" ? window.location.hostname.split(".")[0] : ""}&phone=${encodeURIComponent(customerPhone)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="taaaac-btn-secondary text-xs text-sky-700 border-sky-200 hover:bg-sky-50 w-full sm:w-auto inline-flex items-center justify-center gap-1.5"
              >
                <span>✈️ Promemoria su Telegram</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => {
                setStep(1);
                setBookingSuccess(null);
                setCustomerName("");
                setCustomerPhone("");
              }}
              className="taaaac-btn-primary text-xs w-full sm:w-auto"
            >
              Nuova Prenotazione
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
