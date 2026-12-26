import { tr, adminLang } from "@/lib/admin-i18n";
import { SendToDoctor, useVisitNumbers, visitLabel } from "@/components/admin/tools";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AddReportDialog, HistoryDialog, ReportsDialog, RescheduleDialog } from "@/components/admin/appointment-dialogs";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError, useBranches, type Appointment, type AppointmentStatus } from "@/lib/admin-data";
import { errorMessage, formatShortDate, formatTime } from "@/lib/format";

type DialogKind = "report" | "reports" | "reschedule" | "history";

export function AppointmentsTable({ appointments, emptyText }: { appointments: Appointment[]; emptyText: string }) {
  const queryClient = useQueryClient();
  const { branchName } = useBranches();
  const [dialog, setDialog] = useState<{ kind: DialogKind; appointment: Appointment } | null>(null);

  const visits = useVisitNumbers([...new Set(appointments.map((a) => a.patient_id))]);
  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: AppointmentStatus }) => {
      const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_data, variables) => {
      toast.success(
        variables.status === "cancelled"
          ? tr("Appointment cancelled. The time is free again.")
          : (adminLang() === "ar" ? "تم تغيير الحالة" : `Appointment marked as ${variables.status}`),
      );
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      void queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (error) => toast.error(friendlyError(errorMessage(error))),
  });

  if (appointments.length === 0)
    return <p className="rounded-xl bg-muted p-6 text-center text-sm text-muted-foreground">{emptyText}</p>;

  const close = (open: boolean) => {
    if (!open) setDialog(null);
  };

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{tr("No.")}</TableHead>
              <TableHead>{tr("Patient")}</TableHead>
              <TableHead>{tr("Phone")}</TableHead>
              <TableHead>{tr("Age")}</TableHead>
              <TableHead>{tr("Gender")}</TableHead>
              <TableHead>{tr("Branch")}</TableHead>
              <TableHead>{tr("Date")}</TableHead>
              <TableHead>{tr("Time")}</TableHead>
              <TableHead>{tr("Status")}</TableHead>
              <TableHead className="text-end">{tr("Actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {appointments.map((appointment) => (
              <TableRow key={appointment.id}>
                <TableCell className="font-bold">#{appointment.booking_number}</TableCell>
                <TableCell className="font-medium whitespace-nowrap">
                  <Link
                    to="/admin/patients/$id"
                    params={{ id: appointment.patient_id }}
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    {appointment.patient_name}
                    <span className="block text-xs font-normal text-muted-foreground">{visitLabel(visits.data?.[appointment.id])}</span>
                  </Link>
                </TableCell>
                <TableCell className="whitespace-nowrap">{appointment.patient_phone}</TableCell>
                <TableCell>{appointment.patient_age}</TableCell>
                <TableCell>{tr(appointment.patient_gender === "male" ? "Male" : "Female")}</TableCell>
                <TableCell className="whitespace-nowrap">{branchName(appointment.branch_id)}</TableCell>
                <TableCell className="whitespace-nowrap">{formatShortDate(appointment.appt_date, adminLang())}</TableCell>
                <TableCell className="whitespace-nowrap">{formatTime(appointment.appt_time, adminLang())}</TableCell>
                <TableCell>
                  <StatusBadge status={appointment.status} />
                </TableCell>
                <TableCell className="text-end whitespace-nowrap">
                  <Button variant="outline" size="sm" className="me-1" onClick={() => setDialog({ kind: "report", appointment })}>{tr("Add report")}{" "}</Button>
                  <Button variant="outline" size="sm" className="me-1" onClick={() => setDialog({ kind: "reports", appointment })}>
                    {tr("View previous reports")}
                  </Button>
                  <span className="me-1"><SendToDoctor patientId={appointment.patient_id} /></span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Actions for booking ${appointment.booking_number}`}
                      >
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {appointment.status !== "confirmed" && (
                        <DropdownMenuItem
                          onSelect={() => setStatus.mutate({ id: appointment.id, status: "confirmed" })}
                        >{tr("Mark as confirmed")}{" "}</DropdownMenuItem>
                      )}
                      {appointment.status !== "pending" && (
                        <DropdownMenuItem onSelect={() => setStatus.mutate({ id: appointment.id, status: "pending" })}>{tr("Mark as pending")}{" "}</DropdownMenuItem>
                      )}
                      <DropdownMenuItem onSelect={() => setDialog({ kind: "reschedule", appointment })}>{tr("Postpone to a new time")}{" "}</DropdownMenuItem>
                      {appointment.status !== "cancelled" && (
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onSelect={() => setStatus.mutate({ id: appointment.id, status: "cancelled" })}
                        >{tr("Cancel appointment")}{" "}</DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => setDialog({ kind: "report", appointment })}>{tr("Add report")}{" "}</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setDialog({ kind: "reports", appointment })}>{tr("View previous reports")}{" "}</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setDialog({ kind: "history", appointment })}>{tr("Change history")}{" "}</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {dialog?.kind === "report" && <AddReportDialog open onOpenChange={close} appointment={dialog.appointment} />}
      {dialog?.kind === "reports" && (
        <ReportsDialog
          open
          onOpenChange={close}
          patientId={dialog.appointment.patient_id}
          patientName={dialog.appointment.patient_name}
        />
      )}
      {dialog?.kind === "reschedule" && (
        <RescheduleDialog open onOpenChange={close} appointment={dialog.appointment} />
      )}
      {dialog?.kind === "history" && <HistoryDialog open onOpenChange={close} appointment={dialog.appointment} />}
    </>
  );
}
