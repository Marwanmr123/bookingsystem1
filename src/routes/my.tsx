import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/my")({ component: MyBookings });

type Result = {
  bookings: { booking_number: number; appt_date: string; appt_time: string; status: string; branch: string }[];
  reports: { report_date: string; content: string; url: string | null }[] | null;
  error?: string;
};

const STATUS: Record<string, [string, string]> = {
  pending: ["قيد الانتظار", "Pending"], confirmed: ["مؤكد", "Confirmed"],
  cancelled: ["ملغي", "Cancelled"], postponed: ["مؤجل", "Postponed"],
};

function MyBookings() {
  const { lang } = useLang();
  const L = (ar: string, en: string) => (lang === "ar" ? ar : en);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const search = async () => {
    setBusy(true);
    setMessage("");
    const { data, error } = await supabase.functions.invoke<Result>("patient-lookup", { body: { phone, code } });
    setBusy(false);
    setResult(data ?? null);
    if (error) setMessage(L("تعذر البحث، حاول تاني", "Search failed, try again"));
    else if (data?.error === "LOCKED") setMessage(L("محاولات كتير، حاول بعد ساعة", "Too many attempts, try in an hour"));
    else if (data?.error === "CODE") setMessage(L("رقم الحجز مش مطابق للموبايل", "Booking number does not match"));
    else if (!data?.bookings.length) setMessage(L("مفيش حجوزات بالرقم ده", "No bookings for this number"));
  };

  return (
    <SiteLayout>
      <div className="mx-auto max-w-xl space-y-4 px-4 py-10">
        <h1 className="text-2xl font-bold">{L("متابعة حجوزاتي / تقاريري", "My bookings and reports")}</h1>
        <Input inputMode="tel" placeholder={L("رقم الموبايل", "Mobile number")} value={phone}
          onChange={(e) => setPhone(e.target.value)} />
        <Input inputMode="numeric" placeholder={L("رقم الحجز (لعرض التقارير)", "Booking number (to see reports)")}
          value={code} onChange={(e) => setCode(e.target.value)} />
        <Button className="w-full" disabled={busy || !phone} onClick={() => void search()}>
          {busy ? L("جاري البحث…", "Searching…") : L("عرض", "Show")}
        </Button>
        {message && <p role="status" className="text-sm font-medium">{message}</p>}
        {result?.bookings.map((b) => (
          <div key={b.booking_number} className="rounded-xl border p-4">
            <p className="font-bold">#{b.booking_number} · {b.branch}</p>
            <p dir="ltr" className="text-start">{b.appt_date} · {b.appt_time.slice(0, 5)}</p>
            <p className="text-sm text-muted-foreground">{STATUS[b.status]?.[lang === "ar" ? 0 : 1]}</p>
          </div>
        ))}
        {result?.reports?.length === 0 && <p>{L("لسه مفيش تقارير", "No reports yet")}</p>}
        {result?.reports?.map((r, i) => (
          <div key={i} className="rounded-xl border p-4">
            <p className="font-bold">{L("تقرير", "Report")} · {r.report_date}</p>
            <p className="whitespace-pre-line">{r.content}</p>
            {r.url && <a href={r.url} target="_blank" rel="noreferrer"><img src={r.url} alt="" className="mt-2 rounded-lg" /></a>}
          </div>
        ))}
      </div>
    </SiteLayout>
  );
}
