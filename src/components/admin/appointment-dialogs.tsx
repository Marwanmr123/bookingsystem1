import { tr, adminLang } from "@/lib/admin-i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { SlotPicker } from "@/components/SlotPicker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError, STATUS_LABELS, useBranches, type Appointment, type AppointmentStatus } from "@/lib/admin-data";
import { cairoToday, errorMessage, formatDateTime, formatShortDate, formatTime } from "@/lib/format";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddReportDialog({ appointment, open, onOpenChange }: DialogProps & { appointment: Appointment }) {
  const queryClient = useQueryClient();
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [reportDate, setReportDate] = useState(cairoToday());

  const save = useMutation({
    mutationFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!file) return;
      const path = `${appointment.patient_id}/${crypto.randomUUID()}.${file.name.split(".").pop()}`;
      const upload = await supabase.storage.from("reports").upload(path, file);
      if (upload.error) throw upload.error;
      const { error } = await supabase.from("medical_reports").insert({
        image_path: path,
        patient_id: appointment.patient_id,
        appointment_id: appointment.id,
        content: content.trim(),
        report_date: reportDate,
        created_by_name: auth.user?.email ?? "",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(tr("Report saved"));
      setContent("");
      setFile(null);
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      onOpenChange(false);
    },
    onError: (error) => toast.error(friendlyError(errorMessage(error))),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tr("Add medical report")}</DialogTitle>
          <DialogDescription>
            {appointment.patient_name}{" "}{tr("· booking #")}{appointment.booking_number} ·{" "}
            {formatShortDate(appointment.appt_date, adminLang())}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="report-date">{tr("Report date")}</Label>
            <Input
              id="report-date"
              type="date"
              className="mt-1.5"
              value={reportDate}
              onChange={(event) => setReportDate(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="report-image">{tr("Report image (max 5 MB)")}</Label>
            <Input id="report-image" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1.5"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          </div>
          <div>
            <Label htmlFor="report-content">{tr("Note (optional)")}</Label>
            <Textarea
              id="report-content"
              className="mt-1.5 min-h-20"
              maxLength={10000}
              value={content}
              onChange={(event) => setContent(event.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{tr("Cancel")}{" "}</Button>
          <Button disabled={!file || !reportDate || save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? tr("Saving…") : tr("Save report")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ReportsList({ patientId }: { patientId: string }) {
  const reports = useQuery({
    queryKey: ["admin", "reports", patientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("medical_reports")
        .select("*, appointments(booking_number, appt_date)")
        .eq("patient_id", patientId)
        .order("report_date", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return Promise.all(
        data.map(async (report) => {
          if (!report.image_path) return { ...report, imageUrl: null };
          const signed = await supabase.storage.from("reports").createSignedUrl(report.image_path, 3600);
          return { ...report, imageUrl: signed.data?.signedUrl ?? null };
        }),
      );
    },
  });

  if (reports.isPending) return <p className="text-sm text-muted-foreground">{tr("Loading…")}</p>;
  if (reports.isError) return <p className="text-sm text-destructive">{tr("Could not load the reports.")}</p>;
  if (reports.data.length === 0)
    return <p className="text-sm text-muted-foreground">{tr("No medical reports for this patient yet.")}</p>;

  return (
    <ul className="space-y-3">
      {reports.data.map((report) => (
        <li key={report.id} className="rounded-xl border border-border bg-background p-4">
          <p className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-muted-foreground">
            <span>{formatShortDate(report.report_date, adminLang())}</span>
            <span>{tr("Booking #")}{report.appointments.booking_number} ·{" "}
              {formatShortDate(report.appointments.appt_date, adminLang())}
            </span>
          </p>
          <p className="mt-2 text-sm whitespace-pre-wrap text-foreground">{report.content}</p>
          {report.imageUrl && (
            <a href={report.imageUrl} target="_blank" rel="noreferrer">
              <img src={report.imageUrl} alt="Medical report" className="mt-2 max-h-72 rounded-lg" />
            </a>
          )}
          {report.created_by_name && (
            <p className="mt-2 text-xs text-muted-foreground">{tr("Written by")}{" "}{report.created_by_name}</p>
          )}
        </li>
      ))}
    </ul>
  );
}

export function ReportsDialog({
  patientId,
  patientName,
  open,
  onOpenChange,
}: DialogProps & { patientId: string; patientName: string }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{tr("Medical reports")}</DialogTitle>
          <DialogDescription>{tr("All reports for")}{" "}{patientName}{tr(", newest first.")}</DialogDescription>
        </DialogHeader>
        <ReportsList patientId={patientId} />
      </DialogContent>
    </Dialog>
  );
}

export function RescheduleDialog({ appointment, open, onOpenChange }: DialogProps & { appointment: Appointment }) {
  const queryClient = useQueryClient();
  const { branches } = useBranches();
  const [branchId, setBranchId] = useState(appointment.branch_id);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      if (!date || !time) return;
      const { error } = await supabase.rpc("reschedule_appointment", {
        p_id: appointment.id,
        p_branch: branchId,
        p_date: date,
        p_time: time,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(tr("Appointment postponed to the new time"));
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      void queryClient.invalidateQueries({ queryKey: ["availability"] });
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error(friendlyError(errorMessage(error)));
      void queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{tr("Postpone appointment")}</DialogTitle>
          <DialogDescription>
            {appointment.patient_name}{" "}{tr("· booking #")}{appointment.booking_number}{" "}{tr("· currently")}{" "}
            {formatShortDate(appointment.appt_date, adminLang())}{" "}{tr("at")}{" "}{formatTime(appointment.appt_time, adminLang())}{tr(". The old time becomes free again.")}{" "}</DialogDescription>
        </DialogHeader>
        <div>
          <Label>{tr("Branch")}</Label>
          <Select
            value={branchId}
            onValueChange={(value) => {
              setBranchId(value);
              setDate(null);
              setTime(null);
            }}
          >
            <SelectTrigger className="mt-1.5 w-full" aria-label={tr("Branch")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {branches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>
                  {adminLang() === "ar" ? branch.name_ar : branch.name_en}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <SlotPicker
          branchId={branchId}
          date={date}
          time={time}
          onDateChange={(next) => {
            setDate(next);
            setTime(null);
          }}
          onTimeChange={setTime}
          lang={adminLang()}
          labels={{
            chooseDate: tr("New date"),
            chooseTime: tr("New time"),
            noDates: tr("No free days at this branch in the coming weeks."),
            noSlots: tr("No free times on this day."),
            pickDateFirst: tr("Choose a date to see the free times."),
            loading: tr("Loading…"),
          }}
        />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{tr("Cancel")}{" "}</Button>
          <Button disabled={!date || !time || save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? tr("Saving…") : tr("Move appointment")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function HistoryDialog({ appointment, open, onOpenChange }: DialogProps & { appointment: Appointment }) {
  const { branchName } = useBranches();
  const history = useQuery({
    queryKey: ["admin", "history", appointment.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audit_log")
        .select("*")
        .eq("table_name", "appointments")
        .eq("row_id", appointment.id)
        .order("changed_at", { ascending: false })
        .order("id", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const describe = (action: string, oldData: unknown, newData: unknown): string[] => {
    const before = asRecord(oldData);
    const after = asRecord(newData);
    if (action === "INSERT")
      return [
        `${tr("Booked for")} ${formatShortDate(String(after["appt_date"]), adminLang())} ${tr("at")} ${formatTime(String(after["appt_time"]), adminLang())} — ${branchName(String(after["branch_id"]))}`,
      ];
    const lines: string[] = [];
    if (before["status"] !== after["status"]) {
      const from = tr(STATUS_LABELS[before["status"] as AppointmentStatus]) ?? String(before["status"]);
      const to = tr(STATUS_LABELS[after["status"] as AppointmentStatus]) ?? String(after["status"]);
      lines.push(`${tr("Status")}: ${from} → ${to}`);
    }
    if (before["appt_date"] !== after["appt_date"] || before["appt_time"] !== after["appt_time"])
      lines.push(
        `${tr("Time")}: ${formatShortDate(String(before["appt_date"]), adminLang())} ${formatTime(String(before["appt_time"]), adminLang())} → ${formatShortDate(String(after["appt_date"]), adminLang())} ${formatTime(String(after["appt_time"]), adminLang())}`,
      );
    if (before["branch_id"] !== after["branch_id"])
      lines.push(`${tr("Branch")}: ${branchName(String(before["branch_id"]))} → ${branchName(String(after["branch_id"]))}`);
    return lines.length > 0 ? lines : [tr("Details updated")];
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{tr("Appointment history")}</DialogTitle>
          <DialogDescription>{tr("Every change to booking #")}{appointment.booking_number}{tr(", newest first.")}{" "}</DialogDescription>
        </DialogHeader>
        {history.isPending ? (
          <p className="text-sm text-muted-foreground">{tr("Loading…")}</p>
        ) : history.isError ? (
          <p className="text-sm text-destructive">{tr("Could not load the history.")}</p>
        ) : (
          <ol className="space-y-3">
            {history.data.map((row) => (
              <li key={row.id} className="rounded-xl border border-border bg-background p-3">
                <p className="text-xs font-semibold text-muted-foreground">
                  {formatDateTime(row.changed_at)} · {row.changed_by ? "by staff" : "by patient (online booking)"}
                </p>
                {describe(row.action, row.old_data, row.new_data).map((line) => (
                  <p key={line} className="mt-1 text-sm text-foreground">
                    {line}
                  </p>
                ))}
              </li>
            ))}
          </ol>
        )}
      </DialogContent>
    </Dialog>
  );
}
