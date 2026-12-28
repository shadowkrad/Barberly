import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { isAdminAuthenticated } from "@/lib/auth";
import { StatsOverview } from "@/components/dashboard/StatsOverview";
import { AppointmentTimeline } from "@/components/dashboard/AppointmentTimeline";
import { QuickBookingModal } from "@/components/dashboard/QuickBookingModal";
import Link from "next/link";
import { prisma, ensureDatabase } from "@/lib/db";
import BannerPreavvisoFestivita from "@/components/dashboard/BannerPreavvisoFestivita";
import { getProssimeFestivitaBarberly, PreavvisoFestivita } from "@/lib/festivita-italiane";

export const dynamic = "force-dynamic";

export default async function DashboardMainPage() {
  // il controllo va fatto anche qui: quello del layout da solo non ferma la lettura dei dati
  if (!(await isAdminAuthenticated())) redirect("/login");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  let appointments: any[] = [];
  let barbers: any[] = [
    { id: "b1", name: "Marco Rossi", nickname: "The Blade", chair: "Poltrona 1" },
    { id: "b2", name: "Luca Fontana", nickname: "Razor Master", chair: "Poltrona 2" },
  ];
  let services: any[] = [
    { id: "s1", name: "Taglio Sartoriale Barberly", price: 28.0, durationMinutes: 35 },
    { id: "s2", name: "Rituale Barba Tradizionale", price: 20.0, durationMinutes: 25 },
    { id: "s3", name: "Combo Vip (Taglio + Barba)", price: 44.0, durationMinutes: 60 },
  ];
  let clients: any[] = [
    { id: "c1", firstName: "Alessandro", lastName: "Bianchi", phone: "+39 333 1122334" },
    { id: "c2", firstName: "Davide", lastName: "Moretti", phone: "+39 349 9988776" },
  ];
  let totalClientsCount = 2;
  let appuntamentiInAttesa = 0;
  let modificheRichieste = 0;
  let prossimeFestivita: PreavvisoFestivita[] = [];

  try {
    await ensureDatabase();
    const [dbAppointments, dbBarbers, dbServices, dbClients, dbClientsCount, dbProssimeFestivita, dbInAttesa, dbModifiche] =
      await Promise.all([
        prisma.appointment.findMany({
          where: {
            date: {
              gte: today,
              lt: tomorrow,
            },
          },
          include: {
            barber: true,
            client: true,
            service: true,
          },
          orderBy: {
            startTime: "asc",
          },
        }),
        prisma.barber.findMany({
          where: { isActive: true },
          select: { id: true, name: true, nickname: true },
        }),
        prisma.service.findMany({
          where: { isActive: true },
          select: { id: true, name: true, price: true, durationMinutes: true },
        }),
        prisma.client.findMany({
          select: { id: true, firstName: true, lastName: true, phone: true },
        }),
        prisma.client.count(),
        getProssimeFestivitaBarberly(7, today),
        prisma.appointment.count({ where: { status: "PENDING" } }),
        prisma.appointment.count({ where: { status: "CHANGE_REQUESTED" } }),
      ]);

    appointments = dbAppointments;
    if (dbBarbers.length > 0) barbers = dbBarbers;
    if (dbServices.length > 0) services = dbServices;
    if (dbClients.length > 0) clients = dbClients;
    totalClientsCount = dbClientsCount;
    appuntamentiInAttesa = dbInAttesa;
    modificheRichieste = dbModifiche;
    if (dbProssimeFestivita) prossimeFestivita = dbProssimeFestivita;
  } catch (err) {
    console.warn("Dati fallback per Barberly dashboard:", err);
  }

  const totalAppointments = appointments.length;
  const confermatiOggi = appointments.filter((a) => a.status === "CONFIRMED" || a.status === "COMPLETED" || a.status === "IN_PROGRESS").length;
  const estimatedRevenue = appointments
    .filter((a) => a.status !== "CANCELLED")
    .reduce((sum, a) => sum + (a.pricePaid || a.service?.price || 0), 0);

  let nomeSaluto = "";
  try {
    nomeSaluto = decodeURIComponent((await cookies()).get("barberly_nome")?.value || "");
  } catch {}

  const formattedDate = new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const optionsBarbers = barbers.map((b) => ({
    id: b.id,
    name: b.nickname ? `${b.name} (${b.nickname})` : b.name,
  }));

  const optionsClients = clients.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName} (${c.phone})`,
  }));

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Ciao{nomeSaluto ? `, ${nomeSaluto}` : ""} 👋</h1>
          <p className="text-sm text-slate-400 capitalize mt-0.5">{formattedDate}</p>
        </div>
        <div className="flex items-center gap-3">
          <QuickBookingModal barbers={optionsBarbers} services={services} clients={optionsClients} />
        </div>
      </div>

      {/* Numeri di oggi */}
      <StatsOverview
        oggi={appointments.length}
        confermatiOggi={confermatiOggi}
        daConfermare={appuntamentiInAttesa}
        modifiche={modificheRichieste}
        clienti={totalClientsCount}
      />

      {/* Avviso festività */}
      <BannerPreavvisoFestivita festivita={prossimeFestivita} />

      {/* Da gestire */}
      {(appuntamentiInAttesa > 0 || modificheRichieste > 0) && (
        <div className="relative overflow-hidden rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-200 bg-amber-500/20 px-2.5 py-1 rounded-lg">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-600"></span>
              </span>
              <span>Da gestire</span>
            </span>
            {appuntamentiInAttesa > 0 && (
              <Link
                href="/dashboard/appuntamenti?stato=PENDING"
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 rounded-xl text-xs font-bold transition shadow-xs"
              >
                <span>⏳</span>
                <span>{appuntamentiInAttesa} {appuntamentiInAttesa === 1 ? "richiesta dal web da confermare" : "richieste dal web da confermare"}</span>
                <span className="text-amber-300 font-extrabold">→</span>
              </Link>
            )}
            {modificheRichieste > 0 && (
              <Link
                href="/dashboard/appuntamenti?stato=CHANGE_REQUESTED"
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/30 rounded-xl text-xs font-bold transition shadow-xs"
              >
                <span>🔄</span>
                <span>{modificheRichieste} {modificheRichieste === 1 ? "cliente chiede modifica orario" : "clienti chiedono modifica orario"}</span>
                <span className="text-sky-300 font-extrabold">→</span>
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Agenda di oggi */}
      <div>
          <AppointmentTimeline
            initialAppointments={appointments.map((a) => ({
              id: a.id,
              startTime: a.startTime,
              endTime: a.endTime,
              status: a.status,
              notes: a.notes,
              pricePaid: a.pricePaid,
              barber: {
                id: a.barber?.id || "b1",
                name: a.barber?.name || "Barbiere",
                nickname: a.barber?.nickname,
              },
              client: {
                id: a.client?.id || "c1",
                firstName: a.client?.firstName || "Cliente",
                lastName: a.client?.lastName || "Ospite",
                phone: a.client?.phone || "+39 0000000000",
                loyaltyPoints: a.client?.loyaltyPoints || 0,
              },
              service: {
                id: a.service?.id || "s1",
                name: a.service?.name || "Servizio",
                price: a.service?.price || 25.0,
                durationMinutes: a.service?.durationMinutes || 30,
              },
            }))}
            hasWhatsAppModule={true}
            hasLoyaltyModule={true}
          />
      </div>
    </div>
  );
}
