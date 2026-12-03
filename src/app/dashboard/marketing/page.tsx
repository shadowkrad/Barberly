import AddonModuleGuard from "@/components/dashboard/AddonModuleGuard";
import MarketingHub from "@/components/marketing/MarketingHub";
import { TAAAAC_ADDONS } from "@/lib/taaaac-client";

export const dynamic = "force-dynamic";

export default function BarberlyMarketingPage() {
  return (
    <AddonModuleGuard
      addonId={TAAAAC_ADDONS.MARKETING_1CLICK}
      title="Marketing, Compleanni & Studio Grafico per la Barberia"
      description="Invia auguri di compleanno con buono regalo, avvisa chi è vicino a un premio fedeltà, riattiva i clienti assenti e crea locandine AI."
      icon="📣"
    >
      <MarketingHub settore="parrucchiere" />
    </AddonModuleGuard>
  );
}
