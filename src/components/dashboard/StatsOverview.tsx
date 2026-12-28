import React from "react";

interface StatsProps {
  oggi: number;
  confermatiOggi: number;
  daConfermare: number;
  modifiche: number;
  clienti: number;
}

// Stesse quattro tessere della dashboard di Schedly: Oggi, Da confermare, Modifiche, Clienti
export function StatsOverview({ oggi, confermatiOggi, daConfermare, modifiche, clienti }: StatsProps) {
  const stats = [
    { label: "Oggi", value: String(oggi), sub: `${confermatiOggi} confermati/svolti`, subCls: "text-emerald-400", icon: "📅", iconCls: "bg-amber-500/10 border-amber-500/30", valCls: "text-white" },
    { label: "Da confermare", value: String(daConfermare), sub: "Richieste dal web", subCls: "text-amber-400", icon: "⏳", iconCls: "bg-amber-500/10 border-amber-500/30", valCls: "text-white" },
    { label: "Modifiche", value: String(modifiche), sub: "Da verificare con clienti", subCls: "text-sky-400", icon: "🔄", iconCls: "bg-sky-500/10 border-sky-500/30", valCls: "text-sky-300" },
    { label: "Clienti", value: String(clienti), sub: "Nell'archivio clienti", subCls: "text-slate-500", icon: "👥", iconCls: "bg-purple-500/10 border-purple-500/30", valCls: "text-white" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
      {stats.map((s) => (
        <div key={s.label} className="bg-slate-900 px-3 py-2 sm:p-4 rounded-2xl border border-slate-800 shadow-xs flex items-center justify-between">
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
