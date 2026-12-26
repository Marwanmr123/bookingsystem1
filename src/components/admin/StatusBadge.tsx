import { tr } from "@/lib/admin-i18n";
import { STATUS_LABELS, type AppointmentStatus } from "@/lib/admin-data";
import { cn } from "@/lib/utils";

const STYLES: Record<AppointmentStatus, string> = {
  pending: "bg-muted text-muted-foreground",
  confirmed: "bg-success-soft text-success",
  cancelled: "bg-destructive-soft text-destructive",
  postponed: "bg-warning-soft text-warning",
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap",
        STYLES[status],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {tr(STATUS_LABELS[status])}
    </span>
  );
}
