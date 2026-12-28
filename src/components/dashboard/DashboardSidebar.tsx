"use client";

import SidebarGruppi, { ElementoMenu } from "@/components/dashboard/SidebarGruppi";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import NotificationBell from "@/components/dashboard/NotificationBell";
import { TaaaacLogo } from "@/components/common/TaaaacLogo";
import { useTenantConfig } from "@/components/providers/TenantConfigProvider";
import { TAAAAC_ADDONS } from "@/lib/taaaac-client";
import {
  Scissors,
  Calendar,
  CalendarCheck,
  Clock,
  Users,
  UserCheck,
  Tag,
  Settings,
  Gift,
  Award,
  Share2,
  Star,
  ExternalLink,
  LogOut,
  ChevronRight,
  Palette,
  Images,
} from "lucide-react";
import SidebarPwaInstall from "@/components/dashboard/SidebarPwaInstall";

const baseNavLinks = [
  { href: "/dashboard", label: "Dashboard", icon: Scissors },
  { href: "/dashboard/calendario", label: "Calendario", icon: Calendar },
  { href: "/dashboard/appuntamenti", label: "Appuntamenti", icon: Clock },
  { href: "/dashboard/clienti", label: "Clienti", icon: Users },
  { href: "/dashboard/barbieri", label: "Barbieri & Poltrone", icon: UserCheck },
  { href: "/dashboard/listino", label: "Listino & Combo", icon: Tag },
  { href: "/dashboard/orari", label: "Orari di apertura", icon: CalendarCheck },
];

const vocePer = (href: string) => baseNavLinks.find((l) => l.href === href)!;

// Le voci proprie del modulo sono raccolte in gruppi apribili: il menu mostra meno cose insieme
const baseNavVoci: ElementoMenu[] = [
  vocePer("/dashboard"),
  { gruppo: "Agenda", icona: vocePer("/dashboard/calendario").icon, voci: [vocePer("/dashboard/calendario"), vocePer("/dashboard/appuntamenti"), vocePer("/dashboard/orari")] },
  { gruppo: "Bottega", icona: vocePer("/dashboard/barbieri").icon, voci: [vocePer("/dashboard/barbieri"), vocePer("/dashboard/listino")] },
  vocePer("/dashboard/clienti"),
];

const addonNavLinks = [
  {
    addonId: TAAAAC_ADDONS.LOYALTY_CARD,
    href: "/dashboard/fedelta",
    label: "Fedeltà e punti",
    icon: Award,
    badge: "Fidelity",
  },
  {
    addonId: TAAAAC_ADDONS.MARKETING_1CLICK,
    href: "/dashboard/marketing",
    label: "Promozioni",
    icon: Share2,
    badge: "Promo",
  },
  {
    addonId: TAAAAC_ADDONS.GIFT_CARDS,
    href: "/dashboard/gift-cards",
    label: "Buoni",
    icon: Gift,
    badge: "Voucher",
  },
  {
    addonId: TAAAAC_ADDONS.GRAFICA_CARTE,
    href: "/dashboard/grafica-carte",
    label: "Grafica carte e buoni",
    icon: Palette,
    badge: "Stile",
  },
  {
    addonId: TAAAAC_ADDONS.GRAFICA_CARTE,
    href: "/dashboard/galleria-ai",
    label: "Foto AI",
    icon: Images,
    badge: "AI",
  },
  {
    addonId: TAAAAC_ADDONS.GOOGLE_REVIEWS,
    href: "/dashboard/recensioni",
    label: "Recensioni Google",
    icon: Star,
    badge: "Rating",
  },
];

export default function DashboardSidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAddonActive, config } = useTenantConfig();

  const activeAddons = addonNavLinks.filter((item) => isAddonActive(item.addonId));

  // Le funzioni extra stanno tutte in un solo gruppo chiuso «Promozione»: il menu resta corto
  const menuVoci: ElementoMenu[] = [
    ...baseNavVoci,
    ...(activeAddons.length > 0
      ? [{ gruppo: "Promozione", icona: "📣", voci: activeAddons.map((a) => ({ href: a.href, label: a.label, icon: a.icon })) } as ElementoMenu]
      : []),
  ];
  const vociBarraBassa = [
    { href: "/dashboard", label: "Oggi", icon: "📊" },
    { href: "/dashboard/calendario", label: "Calendario", icon: "📅" },
    { href: "/dashboard/appuntamenti", label: "Appuntamenti", icon: "📝" },
    { href: "/dashboard/clienti", label: "Clienti", icon: "👥" },
  ];

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden flex items-center justify-between px-4 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40">
<Link href="/dashboard" className="flex items-center gap-1.5 min-w-0">
          <TaaaacLogo iconSize={24} textSize="text-base" showBadge={true} badgeText="Barberly" variant="dark" />
        </Link>
        <div className="flex items-center gap-1.5">
          <NotificationBell placement="topbar" />
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="hidden md:flex min-w-[44px] min-h-[44px] items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800"
            aria-label="Menu"
          >
            {mobileOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {/* Drawer Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-slate-950/60 z-[46] backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Desktop & Mobile */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 max-w-[85vw] bg-slate-950 text-slate-200 border-r border-slate-800 flex flex-col h-[100dvh] max-h-[100dvh] transition-transform duration-200 ease-in-out ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand */}
        <div className="px-4 py-4 border-b border-slate-800 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-1.5 min-w-0 flex-1">
            <TaaaacLogo iconSize={24} textSize="text-base" showBadge={true} badgeText="Barberly" variant="dark" />
          </Link>
          <div className="flex items-center gap-1 shrink-0">
            <div className="hidden lg:block"><NotificationBell placement="sidebar" /></div>
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white p-2 rounded-lg"
            >
              ✕
            </button>
          </div>
        </div>

        {/* User Card */}
        <div className="px-3 py-2 mx-3 my-2 lg:my-3 bg-slate-900/80 rounded-2xl border border-slate-800 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 text-slate-950 font-black flex items-center justify-center shrink-0 shadow-xs">
            💈
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">
              {config?.nomeAttivita || "Barberly Studio"}
            </p>
            <p className="text-[10px] text-amber-400 font-mono">Master Barber</p>
          </div>
        </div>

        {/* Links Navigation */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 pb-1">
            Gestione Bottega
          </p>
          <SidebarGruppi
            elementi={menuVoci}
            isActive={isActive}
            onNavigate={() => setMobileOpen(false)}
            attivo="bg-amber-500 text-slate-950 font-semibold"
            inattivo="text-slate-300 hover:bg-slate-900 hover:text-white"
            chevron="text-slate-400"
            linea="border-slate-800"
          />

          {/* Core Footer Section */}
          <div className="pt-4 pb-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 pb-1">
              Sistema
            </p>
            <Link
              href="/dashboard/impostazioni"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                isActive("/dashboard/impostazioni")
                  ? "bg-amber-500 text-slate-950 font-bold"
                  : "text-slate-300 hover:bg-slate-900 hover:text-white"
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Impostazioni</span>
            </Link>
          </div>
        </nav>

        {/* Bottom Bar: Link Vetrina & Info */}
        <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-800 bg-slate-900/60 space-y-2">
          <SidebarPwaInstall onAction={() => setMobileOpen(false)} />
          <Link
            href="/"
            target="_blank"
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900 text-slate-300 hover:text-white text-xs transition"
          >
            <span className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
              Sito vetrina
            </span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
          <div className="flex items-center justify-between px-1 text-[10px] text-slate-400/80 font-mono">
            <span>Barberly · Taaaac</span>
            <span className="bg-slate-800/80 text-amber-400/90 border border-slate-700/60 px-1.5 py-0.5 rounded text-[9px] font-mono">
              v{process.env.NEXT_PUBLIC_APP_VERSION || "1.0.0"}
            </span>
          </div>
        </div>
      </aside>

      {/* Barra in basso (solo telefono): le 4 cose di ogni giorno + il menu completo */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-900/95 backdrop-blur border-t border-slate-800 grid grid-cols-5 pb-[env(safe-area-inset-bottom)]"
        aria-label="Navigazione principale"
      >
        {vociBarraBassa.map((v) => {
          const attiva = isActive(v.href);
          return (
            <Link
              key={v.href}
              href={v.href}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[56px] text-[11px] font-semibold ${attiva ? "text-amber-400" : "text-slate-400"}`}
            >
              <span className="text-xl leading-none">{v.icon}</span>
              <span>{v.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[56px] text-[11px] font-semibold text-slate-400 cursor-pointer"
        >
          <span className="text-xl leading-none">☰</span>
          <span>Altro</span>
        </button>
      </nav>
    </>
  );
}
