import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { dateParts, formatTime, type Lang } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface SlotPickerLabels {
  chooseDate: string;
  chooseTime: string;
  noDates: string;
  noSlots: string;
  pickDateFirst: string;
  loading: string;
}

interface SlotPickerProps {
  branchId: string;
  date: string | null;
  time: string | null;
  onDateChange: (date: string) => void;
  onTimeChange: (time: string) => void;
  lang: Lang;
  labels: SlotPickerLabels;
}

/** Shows only the days and times the doctor is free at a branch, straight from the schedule. */
export function SlotPicker({ branchId, date, time, onDateChange, onTimeChange, lang, labels }: SlotPickerProps) {
  const dates = useQuery({
    queryKey: ["availability", "dates", branchId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_available_dates", { p_branch: branchId });
      if (error) throw error;
      return data.map((row) => row.available_date);
    },
    refetchInterval: 60_000,
  });

  const slots = useQuery({
    queryKey: ["availability", "slots", branchId, date],
    enabled: date !== null,
    queryFn: async () => {
      if (!date) return [];
      const { data, error } = await supabase.rpc("get_available_slots", { p_branch: branchId, p_date: date });
      if (error) throw error;
      return data.map((row) => row.slot_time);
    },
    refetchInterval: 20_000,
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-bold text-foreground">{labels.chooseDate}</p>
        {dates.isPending ? (
          <p className="mt-3 text-sm text-muted-foreground">{labels.loading}</p>
        ) : !dates.data || dates.data.length === 0 ? (
          <p className="mt-3 rounded-xl bg-muted p-4 text-sm text-muted-foreground">{labels.noDates}</p>
        ) : (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
            {dates.data.map((iso) => {
              const parts = dateParts(iso, lang);
              const selected = iso === date;
              return (
                <button
                  key={iso}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${parts.weekday} ${parts.day} ${parts.month}`}
                  onClick={() => onDateChange(iso)}
                  className={cn(
                    "flex w-[4.75rem] shrink-0 cursor-pointer flex-col items-center rounded-2xl border px-2 py-3 transition-colors",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-primary",
                  )}
                >
                  <span className="text-xs font-medium opacity-80">{parts.weekday}</span>
                  <span className="font-display text-2xl leading-tight font-semibold">{parts.day}</span>
                  <span className="text-xs font-medium opacity-80">{parts.month}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <p className="text-sm font-bold text-foreground">{labels.chooseTime}</p>
        {!date ? (
          <p className="mt-3 text-sm text-muted-foreground">{labels.pickDateFirst}</p>
        ) : slots.isPending ? (
          <p className="mt-3 text-sm text-muted-foreground">{labels.loading}</p>
        ) : !slots.data || slots.data.length === 0 ? (
          <p className="mt-3 rounded-xl bg-muted p-4 text-sm text-muted-foreground">{labels.noSlots}</p>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {slots.data.map((slot) => {
              const selected = slot === time;
              return (
                <button
                  key={slot}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onTimeChange(slot)}
                  className={cn(
                    "cursor-pointer rounded-xl border px-2 py-2.5 text-sm font-semibold transition-colors",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-primary",
                  )}
                >
                  {formatTime(slot, lang)}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
