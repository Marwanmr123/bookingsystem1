import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import {
  ADMIN_REFRESH_MS,
  EXCEPTION_LABELS,
  friendlyError,
  useBranches,
  type ExceptionKind,
  type ExceptionRow,
  type WeeklyRow,
} from "@/lib/admin-data";
import {
  cairoToday,
  errorMessage,
  formatDate,
  formatDateTime,
  formatShortDate,
  formatTime,
  isoWeekday,
  WEEKDAYS_EN,
  weekdayName,
} from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/schedule")({
  component: SchedulePage,
});

interface WeeklyDraft {
  id: string | null;
  weekday: string;
  branchId: string;
  start: string;
  end: string;
  slot: string;
}

interface ExceptionDraft {
  id: string | null;
  kind: ExceptionKind;
  date: string;
  branchId: string;
  start: string;
  end: string;
  slot: string;
  note: string;
}

const toIso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const fromIso = (iso: string) => {
  const [y = "2000", m = "1", d = "1"] = iso.split("-");
  return new Date(Number(y), Number(m) - 1, Number(d));
};

const hhmm = (time: string | null) => (time ? time.slice(0, 5) : "");

function SchedulePage() {
  const queryClient = useQueryClient();
  const { branches, branchName } = useBranches();
  const today = cairoToday();
  const [selected, setSelected] = useState(today);
  const [month, setMonth] = useState(fromIso(today));
  const [weeklyDraft, setWeeklyDraft] = useState<WeeklyDraft | null>(null);
  const [exceptionDraft, setExceptionDraft] = useState<ExceptionDraft | null>(null);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin"] });
    void queryClient.invalidateQueries({ queryKey: ["availability"] });
  };

  const weekly = useQuery({
    queryKey: ["admin", "schedule", "weekly"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("weekly_schedule")
        .select("*")
        .order("weekday")
        .order("start_time");
      if (error) throw error;
      return data;
    },
  });

  const exceptions = useQuery({
    queryKey: ["admin", "schedule", "exceptions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("schedule_exceptions")
        .select("*")
        .order("exception_date", { ascending: false })
        .order("start_time")
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

  const monthStart = toIso(new Date(month.getFullYear(), month.getMonth(), 1));
  const monthEnd = toIso(new Date(month.getFullYear(), month.getMonth() + 1, 0));
  const monthAppointments = useQuery({
    queryKey: ["admin", "appointments", "month", monthStart],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("id, booking_number, appt_date, appt_time, patient_name, branch_id, status")
        .gte("appt_date", monthStart)
        .lte("appt_date", monthEnd)
        .neq("status", "cancelled")
        .order("appt_time")
        .limit(1000);
      if (error) throw error;
      return data;
    },
    refetchInterval: ADMIN_REFRESH_MS,
  });

  const history = useQuery({
    queryKey: ["admin", "schedule", "history"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audit_log")
        .select("*")
        .in("table_name", ["weekly_schedule", "schedule_exceptions"])
        .order("changed_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  const saveWeekly = useMutation({
    mutationFn: async (draft: WeeklyDraft) => {
      const row = {
        weekday: Number(draft.weekday),
        branch_id: draft.branchId,
        start_time: draft.start,
        end_time: draft.end,
        slot_minutes: Number(draft.slot),
      };
      const { error } = draft.id
        ? await supabase.from("weekly_schedule").update(row).eq("id", draft.id)
        : await supabase.from("weekly_schedule").insert(row);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Working hours saved. The booking page is updated.");
      setWeeklyDraft(null);
      refresh();
    },
    onError: (error) => toast.error(friendlyError(errorMessage(error))),
  });

  const saveException = useMutation({
    mutationFn: async (draft: ExceptionDraft) => {
      const timed = draft.kind !== "closed";
      const row = {
        kind: draft.kind,
        exception_date: draft.date,
        branch_id: draft.branchId === "all" ? null : draft.branchId,
        start_time: timed ? draft.start : null,
        end_time: timed ? draft.end : null,
        slot_minutes: Number(draft.slot) || 15,
        note: draft.note.trim(),
      };
      const { error } = draft.id
        ? await supabase.from("schedule_exceptions").update(row).eq("id", draft.id)
        : await supabase.from("schedule_exceptions").insert(row);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Saved. The booking page is updated.");
      setExceptionDraft(null);
      refresh();
    },
    onError: (error) => toast.error(friendlyError(errorMessage(error))),
  });

  const remove = useMutation({
    mutationFn: async ({ table, id }: { table: "weekly_schedule" | "schedule_exceptions"; id: string }) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Removed. Appointments already booked are kept.");
      refresh();
    },
    onError: (error) => toast.error(friendlyError(errorMessage(error))),
  });

  const firstBranch = branches[0]?.id ?? "";
  const newWeekly = (): WeeklyDraft => ({
    id: null,
    weekday: String(isoWeekday(selected)),
    branchId: firstBranch,
    start: "14:00",
    end: "20:00",
    slot: "15",
  });
  const editWeekly = (row: WeeklyRow): WeeklyDraft => ({
    id: row.id,
    weekday: String(row.weekday),
    branchId: row.branch_id,
    start: hhmm(row.start_time),
    end: hhmm(row.end_time),
    slot: String(row.slot_minutes),
  });
  const newException = (kind: ExceptionKind, date: string): ExceptionDraft => ({
    id: null,
    kind,
    date,
    branchId: kind === "extra" ? firstBranch : "all",
    start: "14:00",
    end: "16:00",
    slot: "15",
    note: "",
  });
  const editException = (row: ExceptionRow): ExceptionDraft => ({
    id: row.id,
    kind: row.kind,
    date: row.exception_date,
    branchId: row.branch_id ?? "all",
    start: hhmm(row.start_time) || "14:00",
    end: hhmm(row.end_time) || "16:00",
    slot: String(row.slot_minutes),
    note: row.note,
  });

  const weeklyRows = weekly.data ?? [];
  const exceptionRows = exceptions.data ?? [];
  const monthRows = monthAppointments.data ?? [];

  const dayWeekly = weeklyRows.filter((row) => row.weekday === isoWeekday(selected));
  const dayExceptions = exceptionRows.filter((row) => row.exception_date === selected);
  const dayAppointments = monthRows.filter((row) => row.appt_date === selected);
  const dayClosedAll = dayExceptions.some((row) => row.kind === "closed" && row.branch_id === null);

  const bookedDays = [...new Set(monthRows.map((row) => row.appt_date))].map(fromIso);
  const closedDays = exceptionRows.filter((row) => row.kind === "closed").map((row) => fromIso(row.exception_date));

  const describeException = (row: ExceptionRow) =>
    `${EXCEPTION_LABELS[row.kind]} · ${branchName(row.branch_id)}${
      row.start_time && row.end_time ? ` · ${formatTime(row.start_time, "en")} – ${formatTime(row.end_time, "en")}` : ""
    }${row.note ? ` · ${row.note}` : ""}`;

  return (
    <div>
      <PageHeader
        title="Schedule"
        description="Set when the doctor works at each branch. Patients only see times that are open here and not yet booked."
      >
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setWeeklyDraft(newWeekly())}>
            <Plus />
            Add working hours
          </Button>
          <Button variant="outline" onClick={() => setExceptionDraft(newException("closed", selected))}>
            <Plus />
            Add holiday or change
          </Button>
        </div>
      </PageHeader>

      <Tabs defaultValue="calendar">
        <TabsList>
          <TabsTrigger value="calendar">Calendar</TabsTrigger>
          <TabsTrigger value="weekly">Weekly hours</TabsTrigger>
          <TabsTrigger value="exceptions">Holidays &amp; changes</TabsTrigger>
          <TabsTrigger value="history">Change history</TabsTrigger>
        </TabsList>

        <TabsContent value="calendar" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)]">
            <div className="w-fit rounded-2xl border border-border bg-card p-3">
              <Calendar
                mode="single"
                required
                selected={fromIso(selected)}
                onSelect={(day) => setSelected(toIso(day))}
                month={month}
                onMonthChange={setMonth}
                modifiers={{ booked: bookedDays, closed: closedDays }}
                modifiersClassNames={{
                  booked: "[&>button]:font-bold [&>button]:underline [&>button]:decoration-highlight [&>button]:decoration-2 [&>button]:underline-offset-4",
                  closed: "[&>button]:text-destructive [&>button]:line-through",
                }}
                className="bg-card [--cell-size:2.5rem]"
              />
              <p className="px-3 pb-2 text-xs text-muted-foreground">
                Underlined days have bookings. Crossed-out days are closed.
              </p>
            </div>

            <div className="space-y-5 rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">{formatDate(selected, "en")}</h2>
                  {dayClosedAll && <p className="text-sm font-semibold text-destructive">Closed for all branches</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setExceptionDraft(newException("closed", selected))}>
                    Close this day
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setExceptionDraft(newException("blocked", selected))}>
                    Block a time
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setExceptionDraft(newException("extra", selected))}>
                    Add extra hours
                  </Button>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-foreground">Working hours</h3>
                {dayWeekly.length === 0 ? (
                  <p className="mt-1 text-sm text-muted-foreground">
                    No regular hours on {weekdayName(isoWeekday(selected))}s.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {dayWeekly.map((row) => (
                      <li key={row.id}>
                        <span className="font-semibold">{branchName(row.branch_id)}</span> ·{" "}
                        {formatTime(row.start_time, "en")} – {formatTime(row.end_time, "en")} · {row.slot_minutes} min
                        appointments
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {dayExceptions.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-foreground">Changes on this day</h3>
                  <ul className="mt-2 space-y-2 text-sm">
                    {dayExceptions.map((row) => (
                      <li key={row.id} className="flex items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2">
                        <span className="min-w-0">{describeException(row)}</span>
                        <span className="flex shrink-0 gap-1">
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            aria-label="Edit change"
                            onClick={() => setExceptionDraft(editException(row))}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            aria-label="Remove change"
                            onClick={() => remove.mutate({ table: "schedule_exceptions", id: row.id })}
                          >
                            <Trash2 />
                          </Button>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <h3 className="text-sm font-bold text-foreground">Booked appointments ({dayAppointments.length})</h3>
                {dayAppointments.length === 0 ? (
                  <p className="mt-1 text-sm text-muted-foreground">Nothing booked on this day.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-border text-sm">
                    {dayAppointments.map((row) => (
                      <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                        <span className="w-20 font-semibold">{formatTime(row.appt_time, "en")}</span>
                        <span className="min-w-0 flex-1">
                          #{row.booking_number} · {row.patient_name}
                        </span>
                        <span className="text-muted-foreground">{branchName(row.branch_id)}</span>
                        <StatusBadge status={row.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="weekly" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            {weeklyRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No working hours yet. Patients cannot book until you add some.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {weeklyRows.map((row) => (
                  <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                    <div className="min-w-0 text-sm">
                      <p className="font-semibold text-foreground">
                        {weekdayName(row.weekday)} · {branchName(row.branch_id)}
                      </p>
                      <p className="text-muted-foreground">
                        {formatTime(row.start_time, "en")} – {formatTime(row.end_time, "en")} · {row.slot_minutes}{" "}
                        minutes per patient
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Edit ${weekdayName(row.weekday)} hours`}
                        onClick={() => setWeeklyDraft(editWeekly(row))}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Remove ${weekdayName(row.weekday)} hours`}
                        onClick={() => remove.mutate({ table: "weekly_schedule", id: row.id })}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </TabsContent>

        <TabsContent value="exceptions" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            {exceptionRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No holidays, closed days, blocked times or extra hours yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {exceptionRows.map((row) => (
                  <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                    <div className="min-w-0 text-sm">
                      <p className="font-semibold text-foreground">{formatShortDate(row.exception_date, "en")}</p>
                      <p className="text-muted-foreground">{describeException(row)}</p>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Edit change"
                        onClick={() => setExceptionDraft(editException(row))}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Remove change"
                        onClick={() => remove.mutate({ table: "schedule_exceptions", id: row.id })}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            {(history.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No schedule changes recorded yet.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {(history.data ?? []).map((row) => (
                  <li key={row.id} className="py-2.5">
                    <span className="font-semibold text-foreground">
                      {row.action === "INSERT" ? "Added" : row.action === "UPDATE" ? "Edited" : "Removed"}{" "}
                      {row.table_name === "weekly_schedule" ? "weekly working hours" : "a holiday or one-day change"}
                    </span>
                    <span className="text-muted-foreground"> · {formatDateTime(row.changed_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {weeklyDraft && (
        <Dialog open onOpenChange={(open) => !open && setWeeklyDraft(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{weeklyDraft.id ? "Edit working hours" : "Add working hours"}</DialogTitle>
              <DialogDescription>
                These hours repeat every week. Two branches cannot overlap on the same day.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Day of the week</Label>
                <Select value={weeklyDraft.weekday} onValueChange={(value) => setWeeklyDraft({ ...weeklyDraft, weekday: value })}>
                  <SelectTrigger className="mt-1.5 w-full" aria-label="Day of the week">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {WEEKDAYS_EN.map((name, index) => (
                      <SelectItem key={name} value={String(index)}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Branch</Label>
                <Select value={weeklyDraft.branchId} onValueChange={(value) => setWeeklyDraft({ ...weeklyDraft, branchId: value })}>
                  <SelectTrigger className="mt-1.5 w-full" aria-label="Branch">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.name_en}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="weekly-start">Start time</Label>
                <Input
                  id="weekly-start"
                  type="time"
                  className="mt-1.5"
                  value={weeklyDraft.start}
                  onChange={(event) => setWeeklyDraft({ ...weeklyDraft, start: event.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="weekly-end">End time</Label>
                <Input
                  id="weekly-end"
                  type="time"
                  className="mt-1.5"
                  value={weeklyDraft.end}
                  onChange={(event) => setWeeklyDraft({ ...weeklyDraft, end: event.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="weekly-slot">Minutes per appointment</Label>
                <Input
                  id="weekly-slot"
                  type="number"
                  min={5}
                  max={120}
                  step={5}
                  className="mt-1.5"
                  value={weeklyDraft.slot}
                  onChange={(event) => setWeeklyDraft({ ...weeklyDraft, slot: event.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setWeeklyDraft(null)}>
                Cancel
              </Button>
              <Button
                disabled={
                  saveWeekly.isPending ||
                  !weeklyDraft.branchId ||
                  !weeklyDraft.start ||
                  !weeklyDraft.end ||
                  weeklyDraft.end <= weeklyDraft.start ||
                  !(Number(weeklyDraft.slot) >= 5 && Number(weeklyDraft.slot) <= 120)
                }
                onClick={() => saveWeekly.mutate(weeklyDraft)}
              >
                {saveWeekly.isPending ? "Saving…" : "Save hours"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {exceptionDraft && (
        <Dialog open onOpenChange={(open) => !open && setExceptionDraft(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{exceptionDraft.id ? "Edit holiday or change" : "Add holiday or change"}</DialogTitle>
              <DialogDescription>
                Applies to one date only. Appointments already booked are never removed; cancel or postpone them
                from the Appointments page.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Type</Label>
                <Select
                  value={exceptionDraft.kind}
                  onValueChange={(value) => {
                    const kind = value as ExceptionKind;
                    setExceptionDraft({
                      ...exceptionDraft,
                      kind,
                      branchId:
                        kind === "extra" && exceptionDraft.branchId === "all" ? firstBranch : exceptionDraft.branchId,
                    });
                  }}
                >
                  <SelectTrigger className="mt-1.5 w-full" aria-label="Type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(EXCEPTION_LABELS) as ExceptionKind[]).map((kind) => (
                      <SelectItem key={kind} value={kind}>
                        {EXCEPTION_LABELS[kind]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="exception-date">Date</Label>
                <Input
                  id="exception-date"
                  type="date"
                  className="mt-1.5"
                  value={exceptionDraft.date}
                  onChange={(event) => setExceptionDraft({ ...exceptionDraft, date: event.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Branch</Label>
                <Select value={exceptionDraft.branchId} onValueChange={(value) => setExceptionDraft({ ...exceptionDraft, branchId: value })}>
                  <SelectTrigger className="mt-1.5 w-full" aria-label="Branch">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {exceptionDraft.kind !== "extra" && <SelectItem value="all">All branches</SelectItem>}
                    {branches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.name_en}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {exceptionDraft.kind !== "closed" && (
                <>
                  <div>
                    <Label htmlFor="exception-start">From</Label>
                    <Input
                      id="exception-start"
                      type="time"
                      className="mt-1.5"
                      value={exceptionDraft.start}
                      onChange={(event) => setExceptionDraft({ ...exceptionDraft, start: event.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="exception-end">To</Label>
                    <Input
                      id="exception-end"
                      type="time"
                      className="mt-1.5"
                      value={exceptionDraft.end}
                      onChange={(event) => setExceptionDraft({ ...exceptionDraft, end: event.target.value })}
                    />
                  </div>
                </>
              )}
              {exceptionDraft.kind === "extra" && (
                <div>
                  <Label htmlFor="exception-slot">Minutes per appointment</Label>
                  <Input
                    id="exception-slot"
                    type="number"
                    min={5}
                    max={120}
                    step={5}
                    className="mt-1.5"
                    value={exceptionDraft.slot}
                    onChange={(event) => setExceptionDraft({ ...exceptionDraft, slot: event.target.value })}
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <Label htmlFor="exception-note">Note (optional)</Label>
                <Input
                  id="exception-note"
                  className="mt-1.5"
                  maxLength={200}
                  value={exceptionDraft.note}
                  onChange={(event) => setExceptionDraft({ ...exceptionDraft, note: event.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setExceptionDraft(null)}>
                Cancel
              </Button>
              <Button
                disabled={
                  saveException.isPending ||
                  !exceptionDraft.date ||
                  (exceptionDraft.kind !== "closed" &&
                    (!exceptionDraft.start || !exceptionDraft.end || exceptionDraft.end <= exceptionDraft.start)) ||
                  (exceptionDraft.kind === "extra" && (exceptionDraft.branchId === "all" || !exceptionDraft.branchId))
                }
                onClick={() => saveException.mutate(exceptionDraft)}
              >
                {saveException.isPending ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
