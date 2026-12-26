import { tr, adminLang } from "@/lib/admin-i18n";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarCheck, CalendarClock, CalendarX, CheckCircle2, Clock, Users, type LucideIcon } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { AppointmentsTable } from "@/components/admin/AppointmentsTable";
import { PageHeader } from "@/components/admin/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { ADMIN_REFRESH_MS } from "@/lib/admin-data";
import { cairoToday, dateParts, formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: OverviewPage,
});

interface Stats {
  today_total: number;
  confirmed: number;
  cancelled: number;
  postponed: number;
  total_patients: number;
  upcoming: number;
  by_day: { date: string; count: number }[];
  by_branch: { name: string; count: number }[];
}

function OverviewPage() {
  const today = cairoToday();

  const stats = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_dashboard_stats");
      if (error) throw error;
      return data as unknown as Stats;
    },
    refetchInterval: ADMIN_REFRESH_MS,
  });

  const todays = useQuery({
    queryKey: ["admin", "appointments", "today", today],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("*")
        .eq("appt_date", today)
        .order("appt_time")
        .order("booking_number");
      if (error) throw error;
      return data;
    },
    refetchInterval: ADMIN_REFRESH_MS,
  });

  const s = stats.data;
  const cards: { label: string; value: number | undefined; icon: LucideIcon; tone: string }[] = [
    { label: tr("Appointments today"), value: s?.today_total, icon: CalendarCheck, tone: "bg-accent text-primary" },
    { label: tr("Upcoming appointments"), value: s?.upcoming, icon: Clock, tone: "bg-accent text-primary" },
    { label: tr("Total patients"), value: s?.total_patients, icon: Users, tone: "bg-accent text-primary" },
    { label: tr("Confirmed (all time)"), value: s?.confirmed, icon: CheckCircle2, tone: "bg-success-soft text-success" },
    { label: tr("Postponed (all time)"), value: s?.postponed, icon: CalendarClock, tone: "bg-warning-soft text-warning" },
    { label: tr("Cancelled (all time)"), value: s?.cancelled, icon: CalendarX, tone: "bg-destructive-soft text-destructive" },
  ];

  const byDay = (s?.by_day ?? []).map((row) => {
    const parts = dateParts(row.date, adminLang());
    return { label: `${parts.weekday} ${parts.day}`, count: row.count };
  });

  return (
    <div>
      <PageHeader title={tr("Overview")} description={formatDate(today, adminLang())} />

      {stats.isError && (
        <p className="mb-4 rounded-xl bg-destructive-soft p-4 text-sm text-destructive">{tr("Could not load the statistics.")}{" "}</p>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="rounded-2xl border border-border bg-card p-5">
            <span className={`grid size-10 place-items-center rounded-xl ${tone}`}>
              <Icon className="size-5" />
            </span>
            <p className="mt-4 font-display text-3xl font-semibold text-foreground">{value ?? "–"}</p>
            <p className="mt-1 text-sm text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">{tr("Next 7 days")}</h2>
          <p className="text-sm text-muted-foreground">{tr("Booked appointments per day, cancelled ones left out.")}</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byDay}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis allowDecimals={false} width={28} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="count" name="Appointments" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">{tr("By branch")}</h2>
          <p className="text-sm text-muted-foreground">{tr("All booked appointments, cancelled ones left out.")}</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s?.by_branch ?? []} layout="vertical">
                <CartesianGrid horizontal={false} stroke="var(--border)" />
                <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                <YAxis type="category" dataKey="name" width={96} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="count" name="Appointments" fill="var(--chart-2)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="mt-6">
        <h2 className="mb-3 text-base font-semibold text-foreground">{tr("Today's appointments")}</h2>
        {todays.isPending ? (
          <p className="text-sm text-muted-foreground">{tr("Loading…")}</p>
        ) : todays.isError ? (
          <p className="text-sm text-destructive">{tr("Could not load today's appointments.")}</p>
        ) : (
          <AppointmentsTable appointments={todays.data} emptyText={tr("No appointments today.")} />
        )}
      </section>
    </div>
  );
}
