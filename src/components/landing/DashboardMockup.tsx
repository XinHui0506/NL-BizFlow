import {
  IconCalendarCheck,
  IconChartOverview,
  IconInvoice,
  IconMessageRequest,
  IconTags,
} from "./icons";

const sidebarItems = [
  { label: "Overview", icon: IconChartOverview, active: true },
  { label: "Requests", icon: IconMessageRequest, active: false },
  { label: "Appointments", icon: IconCalendarCheck, active: false },
  { label: "Invoices", icon: IconInvoice, active: false },
  { label: "Services", icon: IconTags, active: false },
];

const pendingRequests = [
  { name: "Sarah L.", service: "Haircut & styling", time: "2h ago" },
  { name: "Aiman R.", service: "Colour touch-up", time: "5h ago" },
  { name: "Wei Ling", service: "Bridal makeup", time: "1d ago" },
];

const upcomingAppointments = [
  { time: "09:30", client: "Nurul H.", service: "Facial treatment" },
  { time: "11:00", client: "Chong W.", service: "Haircut" },
  { time: "14:15", client: "Priya S.", service: "Manicure" },
];

const salesBars = [
  { label: "Mon", height: "35%" },
  { label: "Tue", height: "55%" },
  { label: "Wed", height: "45%" },
  { label: "Thu", height: "70%" },
  { label: "Fri", height: "90%" },
  { label: "Sat", height: "100%" },
];

export function DashboardMockup() {
  return (
    <div
      aria-hidden="true"
      className="w-full overflow-hidden rounded-2xl border border-brown/10 bg-white shadow-xl shadow-golden/20"
    >
      {/* Window chrome */}
      <div className="flex items-center gap-2 border-b border-brown/10 bg-soft px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-golden" />
        <span className="h-2.5 w-2.5 rounded-full bg-butter" />
        <span className="h-2.5 w-2.5 rounded-full bg-brown/15" />
        <span className="ml-3 rounded-md bg-white px-3 py-1 text-[11px] font-medium text-brown/60">
          app.nlbizflow.com/dashboard
        </span>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <div className="hidden w-36 shrink-0 flex-col gap-1 border-r border-brown/10 bg-cream p-3 sm:flex">
          <div className="mb-2 flex items-center gap-2 px-2 py-1">
            <span className="h-6 w-6 rounded-lg bg-golden" />
            <span className="text-[11px] font-bold text-ink">Lily&apos;s Salon</span>
          </div>
          {sidebarItems.map((item) => (
            <div
              key={item.label}
              className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] font-medium ${
                item.active ? "bg-gold text-ink" : "text-brown/60"
              }`}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </div>
          ))}
        </div>

        {/* Main panel */}
        <div className="flex-1 space-y-3 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-ink">Overview</p>
              <p className="text-[11px] text-brown/50">Tuesday, 9 December</p>
            </div>
            <span className="rounded-full bg-butter px-2.5 py-1 text-[10px] font-semibold text-brown">
              3 pending requests
            </span>
          </div>

          {/* Stat tiles */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Requests", value: "3" },
              { label: "Appointments", value: "8" },
              { label: "Invoices", value: "5" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl bg-soft p-2.5"
              >
                <p className="text-[10px] font-medium text-brown/50">
                  {stat.label}
                </p>
                <p className="text-base font-bold text-ink">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-2 md:grid-cols-2">
            {/* Pending requests */}
            <div className="rounded-xl border border-brown/10 p-3">
              <p className="mb-2 text-[11px] font-semibold text-brown/70">
                Pending requests
              </p>
              <ul className="space-y-2">
                {pendingRequests.map((req) => (
                  <li
                    key={req.name}
                    className="flex items-center gap-2 text-[11px]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold text-[9px] font-bold text-ink">
                      {req.name.charAt(0)}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium text-ink/80">
                      {req.name}
                    </span>
                    <span className="hidden truncate text-brown/50 sm:inline sm:max-w-[90px]">
                      {req.service}
                    </span>
                    <span className="shrink-0 text-brown/40">{req.time}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Upcoming appointments */}
            <div className="rounded-xl border border-brown/10 p-3">
              <p className="mb-2 text-[11px] font-semibold text-brown/70">
                Upcoming appointments
              </p>
              <ul className="space-y-2">
                {upcomingAppointments.map((appt) => (
                  <li key={appt.time} className="flex items-center gap-2 text-[11px]">
                    <span className="shrink-0 rounded-md bg-butter px-1.5 py-0.5 font-bold text-brown">
                      {appt.time}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium text-ink/80">
                      {appt.client}
                    </span>
                    <span className="hidden truncate text-brown/50 sm:inline sm:max-w-[90px]">
                      {appt.service}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Sales summary */}
          <div className="flex items-end justify-between gap-2 rounded-xl bg-soft p-3">
            <div className="flex h-16 flex-1 items-end justify-between gap-1.5">
              {salesBars.map((bar) => (
                <div
                  key={bar.label}
                  className="flex w-full flex-col items-center gap-1"
                >
                  <span
                    className="w-full rounded-t-md bg-golden"
                    style={{ height: bar.height }}
                  />
                  <span className="text-[9px] text-brown/40">{bar.label}</span>
                </div>
              ))}
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[10px] font-medium text-brown/50">This week</p>
              <p className="text-sm font-bold text-ink">RM 1,240</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
