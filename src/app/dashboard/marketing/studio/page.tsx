import AddonModuleGuard from "@/components/dashboard/AddonModuleGuard";
import { TAAAAC_ADDONS } from "@/lib/taaaac-client";
import StudioGrafico, { type PresetCampagna } from "@/components/marketing/StudioGrafico";
import { Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

const PRESETS: PresetCampagna[] = [
  { id: "combo", nome: "Combo Taglio + Barba", kicker: "✦ RITUALE BARBERIA ✦", titolo: "Taglio + Barba Sartoriale", sottotitolo: "Panno caldo, rifinitura a rasoio e styling su misura.", badge: "Solo 32 €", temaAI: "luxury vintage barbershop leather chair and warm lighting" },
  { id: "barba", nome: "Giovedì Panno Caldo", kicker: "✦ PROMO INFRASETTIMANALE ✦", titolo: "Rituale Barba & Relax", sottotitolo: "Oli essenziali, vapore caldo e sagomatura perfetta.", badge: "-20%", temaAI: "hot towel beard grooming ritual in modern barbershop" },
  { id: "padre", nome: "Papà & Figlio", kicker: "✦ INSIEME IN POLTRONA ✦", titolo: "Speciale Papà & Figlio", sottotitolo: "Doppio taglio su appuntamento con tariffa dedicata.", badge: "Promo Coppia", temaAI: "classic barber tools scissors and comb on dark wood" },
  { id: "regalo", nome: "Gift Card Barber", kicker: "✦ IDEA REGALO ✦", titolo: "Regala Stile & Cura", sottotitolo: "Buono regalo digitale o stampabile per taglio e barba.", badge: "Buono Regalo", temaAI: "luxury black and gold gift box with grooming products" },
];

export default function BarberlyStudioGraficoPage() {
  return (
    <AddonModuleGuard
      addonId={TAAAAC_ADDONS.MARKETING_1CLICK}
      title="Studio Grafico AI per la Barberia"
      description="Crea locandine, post e storie con il tuo logo, il tuo QR e uno sfondo professionale."
      icon="🎨"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-amber-400" />
              Studio Grafico AI
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Descrivi la promozione della barberia, genera locandina e foto con AI e condividila su WhatsApp o Instagram.
            </p>
          </div>
          <a
            href="/dashboard/marketing"
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition"
          >
            ← Torna alla Cabina Marketing
          </a>
        </div>
        <StudioGrafico settore="parrucchiere" presets={PRESETS} />
      </div>
    </AddonModuleGuard>
  );
}
