import React from "react";
import { formatPrice } from "@/lib/utils";

interface StatsProps {
  oggi: number;
  confermatiOggi: number;
  daConfermare: number;
  incassoPrevisto: number;
  clienti: number;
}

// Stesse quattro tessere della dashboard di Schedly: Oggi, Da confermare, Incasso, Clienti
export function StatsOverview({ oggi, confermatiOggi, daConfermare, incassoPrevisto, clienti }: StatsProps) {
  const stats = [
    { label: "Oggi", value: String(oggi), sub: `${confermatiOggi} confermati/svolti`, subCls: "text-emerald-600", icon: "📅", iconCls: "bg-amber-50 border-amber-100/80", valCls: "text-slate-900" },
    { label: "Da confermare", value: String(daConfermare), sub: "Richieste dal web", subCls: "text-amber-600", icon: "⏳", iconCls: "bg-amber-50 border-amber-100/80", valCls: "text-slate-900" },
    { label: "Incasso previsto", value: formatPrice(incassoPrevisto), sub: "Appuntamenti di oggi", subCls: "text-sky-600", icon: "💶", iconCls: "bg-sky-50 border-sky-100/80", valCls: "text-sky-700" },
    { label: "Clienti", value: String(clienti), sub: "Nell'archivio", subCls: "text-slate-500", icon: "👥", iconCls: "bg-purple-50 border-purple-100/80", valCls: "text-slate-900" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
      {stats.map((s) => (
        <div key={s.label} className="bg-white px-3 py-2 sm:p-4 rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">{s.label}</p>
            <p className={`text-xl sm:text-3xl font-bold tracking-tight mt-0.5 sm:mt-1 ${s.valCls}`}>{s.value}</p>
            <p className={`hidden sm:block text-xs font-medium mt-1 ${s.subCls}`}>{s.sub}</p>
          </div>
          <div className={`hidden sm:flex w-10 h-10 rounded-2xl border items-center justify-center text-xl shadow-xs ${s.iconCls}`}>
            {s.icon}
          </div>
        </div>
      ))}
    </div>
  );
}
