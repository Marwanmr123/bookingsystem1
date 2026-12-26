import { Link } from "@tanstack/react-router";
import { MessageCircleQuestion, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";

type Branch = { id: string; name_ar: string; name_en: string };
type Answer = { text: string; branch?: string };

export function ChatBot() {
  const { lang, pick } = useLang();
  const L = (ar: string, en: string) => (lang === "ar" ? ar : en);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [times, setTimes] = useState<string[]>([]);
  const [dayBranches, setDayBranches] = useState<Branch[]>([]);
  const answerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Bring the answer and its Book link into view once it appears.
    answerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [answers]);
  const days = Array.from({ length: 14 }, (_, i) =>
    new Date(Date.now() + i * 86400000).toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" }));

  const load = async (day: string) => {
    setDate(day);
    setAnswers([]);
    setDayBranches([]);
    const [{ data }, branches] = await Promise.all([
      supabase.rpc("working_times", { p_date: day }),
      supabase.from("branches").select("id, name_ar, name_en").order("sort_order"),
    ]);
    const ids = new Set((data ?? []).map((r) => r.branch_id));
    setDayBranches((branches.data ?? []).filter((b) => ids.has(b.id)));
    setTimes([...new Set((data ?? []).map((r) => r.slot_time.slice(0, 5)))].sort());
  };

  const check = async (time: string) => {
    const [working, branches] = await Promise.all([
      supabase.rpc("working_times", { p_date: date }),
      supabase.from("branches").select("id, name_ar, name_en").order("sort_order"),
    ]);
    const here = (working.data ?? []).filter((r) => r.slot_time.startsWith(time));
    const found: Answer[] = [];
    for (const row of here) {
      const free = await supabase.rpc("get_available_slots", { p_branch: row.branch_id, p_date: date });
      const branch = (branches.data as Branch[] | null)?.find((b) => b.id === row.branch_id);
      if (branch && free.data?.some((s) => s.slot_time.startsWith(time)))
        found.push({ branch: branch.id, text: L("الميعاد متوفر في فرع ", "Available at ") + pick(branch.name_en, branch.name_ar) });
    }
    setAnswers(found.length ? found : [{
      text: here.length
        ? L("الميعاد ده محجوز، اختار ساعة تانية.", "That time is booked, pick another.")
        : L("الدكتور غير متوفر في الميعاد ده.", "The doctor is not available then."),
    }]);
  };

  const chip = "rounded-full border px-3 py-1.5 text-sm";
  return (
    <div className="fixed start-4 bottom-5 z-50">
      {open && (
        <div className="mb-3 max-h-[60dvh] w-[min(20rem,calc(100vw-2rem))] space-y-3 overflow-y-auto rounded-2xl border bg-background p-4 shadow-soft">
          <p className="font-bold">{L("عايز تحجز امتى؟ اختار اليوم", "When would you like to visit? Pick a day")}</p>
          <div className="flex flex-wrap gap-2">
            {days.map((d) => (
              <button type="button" key={d} className={`${chip} ${d === date ? "bg-primary text-primary-foreground" : ""}`} onClick={() => void load(d)}>
                {new Date(`${d}T12:00:00`).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { weekday: "short", day: "numeric", month: "numeric" })}
              </button>
            ))}
          </div>
          {dayBranches.length > 0 && (
            <p className="rounded-xl bg-secondary p-3 text-sm">
              {L("الدكتور موجود اليوم ده في: ", "The doctor is at: ")}
              <strong>{dayBranches.map((b) => pick(b.name_en, b.name_ar)).join(lang === "ar" ? "، " : ", ")}</strong>
            </p>
          )}
          {date && <p className="font-bold">{times.length ? L("اختار الساعة", "Pick a time") : L("الدكتور غير متوفر في اليوم ده.", "The doctor is not available that day.")}</p>}
          <div className="flex flex-wrap gap-2">
            {times.map((t) => <button type="button" key={t} className={chip} onClick={() => void check(t)}>{formatTime(t, lang)}</button>)}
          </div>
          <div ref={answerRef} className="space-y-2">
          {answers.map((a) => (
            <div key={a.text} role="status" className="rounded-xl bg-secondary p-3 text-sm">
              {a.text}
              {a.branch && <Link to="/book" hash={a.branch} className="mt-1 block font-bold text-primary">{L("احجز", "Book")}</Link>}
            </div>
          ))}
          </div>
        </div>
      )}
      <Button size="icon" className="size-14 rounded-full" aria-label={L("مساعد الحجز", "Booking assistant")} onClick={() => setOpen(!open)}>
        {open ? <X /> : <MessageCircleQuestion />}
      </Button>
    </div>
  );
}
