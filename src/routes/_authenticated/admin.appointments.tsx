import { adminLang, tr } from "@/lib/admin-i18n";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";

import { AppointmentsTable } from "@/components/admin/AppointmentsTable";
import { AddBookingButton } from "@/components/admin/add-dialogs";
import { PageHeader } from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { ADMIN_REFRESH_MS, cleanSearch, STATUS_LABELS, useBranches, type AppointmentStatus } from "@/lib/admin-data";
import { cairoToday } from "@/lib/format";

interface AppointmentSearch {
  date?: string;
  q?: string;
  branch?: string;
  status?: string;
}

const SEARCH_KEYS = ["date", "q", "branch", "status"] as const;
const PAGE_LIMIT = 200;

export const Route = createFileRoute("/_authenticated/admin/appointments")({
  validateSearch: (search: Record<string, unknown>): AppointmentSearch => {
    const out: AppointmentSearch = {};
    for (const key of SEARCH_KEYS) {
      const value = search[key];
      if (typeof value === "string" && value) out[key] = value;
      else if (typeof value === "number") out[key] = String(value);
    }
    return out;
  },
  component: AppointmentsPage,
});

function isStatus(value: string | undefined): value is AppointmentStatus {
  return value === "pending" || value === "confirmed" || value === "cancelled" || value === "postponed";
}

function AppointmentsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { branches } = useBranches();
  const today = cairoToday();
  const date = search.date ?? today;
  const allDates = date === "all";
  const [term, setTerm] = useState(search.q ?? "");

  const setParam = (key: (typeof SEARCH_KEYS)[number], value: string) => {
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next = { ...prev };
        if (value) next[key] = value;
        else delete next[key];
        return next;
      },
    });
  };

  const q = cleanSearch(search.q ?? "");
  const status = isStatus(search.status) ? search.status : undefined;
  const branch = search.branch;

  const appointments = useQuery({
    queryKey: ["admin", "appointments", "list", date, q, branch ?? "", status ?? ""],
    queryFn: async () => {
      let query = supabase.from("appointments").select("*");
      if (!allDates) query = query.eq("appt_date", date);
      if (branch) query = query.eq("branch_id", branch);
      if (status) query = query.eq("status", status);
      if (q) {
        const filters = [`patient_name.ilike.%${q}%`, `patient_phone.ilike.%${q}%`];
        if (/^\d{1,15}$/.test(q)) filters.push(`booking_number.eq.${q}`);
        query = query.or(filters.join(","));
      }
      const { data, error } = await query
        .order("appt_date", { ascending: !allDates })
        .order("appt_time")
        .order("booking_number")
        .limit(PAGE_LIMIT);
      if (error) throw error;
      return data;
    },
    refetchInterval: ADMIN_REFRESH_MS,
  });

  return (
    <div>
      <PageHeader
        title={tr("Appointments")}
        description={tr("Today's appointments by default. Change the date, search or filter to find others.")}
      >
        <AddBookingButton />
      </PageHeader>

      <div className="mb-4 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Label htmlFor="appointment-search">{tr("Search")}</Label>
          <div className="relative mt-1.5">
            <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="appointment-search"
              className="ps-9"
              placeholder={tr("Booking number, name or phone")}
              value={term}
              onChange={(event) => {
                setTerm(event.target.value);
                setParam("q", event.target.value.trim());
              }}
            />
          </div>
        </div>
        <div>
          <Label htmlFor="appointment-date">{tr("Date")}</Label>
          <div className="mt-1.5 flex gap-2">
            <Input
              id="appointment-date"
              type="date"
              value={allDates ? "" : date}
              onChange={(event) => setParam("date", event.target.value === today ? "" : event.target.value)}
            />
            <Button
              variant={allDates ? "default" : "outline"}
              aria-pressed={allDates}
              onClick={() => setParam("date", allDates ? "" : "all")}
            >{tr("All dates")}{" "}</Button>
          </div>
        </div>
        <div>
          <Label>{tr("Branch")}</Label>
          <Select value={branch ?? "all"} onValueChange={(value) => setParam("branch", value === "all" ? "" : value)}>
            <SelectTrigger className="mt-1.5 w-full" aria-label={tr("Branch filter")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{tr("All branches")}</SelectItem>
              {branches.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {adminLang() === "ar" ? item.name_ar : item.name_en}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>{tr("Status")}</Label>
          <Select value={status ?? "all"} onValueChange={(value) => setParam("status", value === "all" ? "" : value)}>
            <SelectTrigger className="mt-1.5 w-full" aria-label={tr("Status filter")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{tr("All statuses")}</SelectItem>
              {(Object.keys(STATUS_LABELS) as AppointmentStatus[]).map((value) => (
                <SelectItem key={value} value={value}>
                  {tr(STATUS_LABELS[value])}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {appointments.isPending ? (
        <p className="text-sm text-muted-foreground">{tr("Loading…")}</p>
      ) : appointments.isError ? (
        <p className="rounded-xl bg-destructive-soft p-4 text-sm text-destructive">{tr("Could not load the appointments.")}{" "}</p>
      ) : (
        <>
          <AppointmentsTable
            appointments={appointments.data}
            emptyText={allDates ? tr("No appointments match.") : tr("No appointments match on this date.")}
          />
          {appointments.data.length === PAGE_LIMIT && (
            <p className="mt-3 text-sm text-muted-foreground">{tr("Showing the first")}{" "}{PAGE_LIMIT}{" "}{tr("appointments. Narrow the search or pick a date to see the rest.")}{" "}</p>
          )}
        </>
      )}
    </div>
  );
}
