import { adminLang, tr } from "@/lib/admin-i18n";
import { useQuery } from "@tanstack/react-query";

import type { Enums, Tables } from "@/integrations/supabase/types";
import { branchesQuery } from "@/lib/clinic-data";

export type Appointment = Tables<"appointments">;
export type Patient = Tables<"patients">;
export type MedicalReport = Tables<"medical_reports">;
export type WeeklyRow = Tables<"weekly_schedule">;
export type ExceptionRow = Tables<"schedule_exceptions">;
export type AuditRow = Tables<"audit_log">;
export type AppointmentStatus = Enums<"appointment_status">;
export type ExceptionKind = Enums<"schedule_exception_kind">;

/** How often dashboard lists re-read the database so new bookings appear on their own. */
export const ADMIN_REFRESH_MS = 20_000;

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  postponed: "Postponed",
};

export const EXCEPTION_LABELS: Record<ExceptionKind, string> = {
  closed: "Closed day / holiday",
  blocked: "Blocked time",
  extra: "Extra working hours",
};

export function useBranches() {
  const { data } = useQuery(branchesQuery);
  const branches = data ?? [];
  const branchName = (id: string | null | undefined) =>
    id ? (branches.find((branch) => branch.id === id)?.[adminLang() === "ar" ? "name_ar" : "name_en"] ?? "") : tr("All branches");
  return { branches, branchName };
}

/** Removes characters that would break a search filter. */
export function cleanSearch(term: string): string {
  return term.replace(/[,()%*\\"']/g, " ").trim();
}

export function friendlyError(message: string): string {
  if (message.includes("SLOT_UNAVAILABLE") || message.includes("appointments_no_overlap"))
    return tr("That time is no longer free. Another appointment is using it.");
  if (message.includes("SCHEDULE_OVERLAP"))
    return tr("These hours overlap with working hours that already exist. The doctor cannot be in two places at once.");
  if (message.includes("NOT_ALLOWED")) return tr("Your account does not have access to do this.");
  return message;
}
