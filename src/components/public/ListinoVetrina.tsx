"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

export interface ServizioVetrina {
  id: string;
  name: string;
  description: string | null;
  category: string;
  durationMinutes: number;
  price: number;
}

function euro(n: number) {
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(n);
}

export default function ListinoVetrina({ servizi, accent }: { servizi: ServizioVetrina[]; accent: string }) {
  const [aperte, setAperte] = useState<Record<string, boolean>>({});

  const gruppi = useMemo(() => {
    const acc: Record<string, ServizioVetrina[]> = {};
    servizi.forEach((s) => {
      const c = (s.category || "").trim() || "Servizi";
      (acc[c] ||= []).push(s);
    });
    return Object.entries(acc);
  }, [servizi]);

  return (
    <div className="space-y-3 max-w-3xl mx-auto">
      {gruppi.map(([cat, items], idx) => {
        const aperta = aperte[cat] ?? idx === 0;
        return (
          <div key={cat} className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <button
              type="button"
              onClick={() => setAperte((p) => ({ ...p, [cat]: !aperta }))}
              aria-expanded={aperta}
              className="w-full flex items-center gap-2.5 px-4 py-3.5 text-left cursor-pointer hover:bg-amber-50/40 transition"
            >
              <h4 className="flex-1 min-w-0 truncate text-base sm:text-lg font-bold text-slate-900">{cat}</h4>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/70 shrink-0">
                {items.length}
              </span>
              <span className={`text-slate-400 text-xs shrink-0 transition-transform ${aperta ? "rotate-180" : ""}`}>▾</span>
            </button>

            {aperta && (
              <ul className="divide-y divide-slate-100 border-t border-slate-100">
                {items.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 text-sm sm:text-[15px] leading-snug">{s.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        ⏱ {s.durationMinutes} min{s.description ? ` · ${s.description}` : ""}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-extrabold text-slate-900 text-sm sm:text-base whitespace-nowrap font-mono">{euro(s.price)}</p>
                      <Link
                        href="/prenotazione"
                        style={{ color: accent }}
                        className="inline-block mt-1 text-[11px] font-bold bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-full transition"
                      >
                        Prenota
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
