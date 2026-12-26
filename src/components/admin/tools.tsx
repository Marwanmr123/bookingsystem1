import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { adminLang } from "@/lib/admin-i18n";
import { validatePatient } from "@/lib/booking-validation";
import { errorMessage, whatsappLink } from "@/lib/format";

const L = (ar: string, en: string) => (adminLang() === "ar" ? ar : en);

/** Visit number of every non-cancelled booking, counted per patient. */
export function useVisitNumbers(patientIds: string[]) {
  return useQuery({
    queryKey: ["admin", "visits", patientIds],
    enabled: patientIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("appointments").select("id, patient_id")
        .in("patient_id", patientIds).neq("status", "cancelled")
        .order("appt_date").order("appt_time");
      if (error) throw error;
      const seen: Record<string, number> = {};
      return Object.fromEntries(data.map((a) => [a.id, (seen[a.patient_id] = (seen[a.patient_id] ?? 0) + 1)]));
    },
  });
}

export const visitLabel = (n?: number) =>
  !n ? "" : n === 1 ? L("أول مرة", "First visit") : L(`زيارة رقم ${n}`, `Visit #${n}`);

export function SendToDoctor({ patientId }: { patientId: string }) {
  const send = async () => {
    // Open the tab during the click, otherwise mobile browsers block it.
    const tab = window.open("about:blank", "_blank");
    try {
      const [patient, visits, reports, settings] = await Promise.all([
        supabase.from("patients").select("*").eq("id", patientId).single(),
        supabase.from("appointments").select("*, branches(name_ar)").eq("patient_id", patientId).order("appt_date"),
        supabase.from("medical_reports").select("*").eq("patient_id", patientId).order("report_date"),
        supabase.from("site_settings").select("whatsapp").single(),
      ]);
      const error = patient.error ?? visits.error ?? reports.error ?? settings.error;
      if (error) throw error;
      const p = patient.data!;
      const lines = [`ملف المريض: ${p.name}`, `تليفون: ${p.phone}`, `السن: ${p.age ?? "-"}`,
        `النوع: ${p.gender === "female" ? "أنثى" : "ذكر"}`, "", "الحجوزات:"];
      for (const v of visits.data ?? [])
        lines.push(`#${v.booking_number} - ${v.appt_date} ${v.appt_time.slice(0, 5)} - ${v.branches?.name_ar ?? ""} - ${v.status}`);
      if (reports.data?.length) lines.push("", "التقارير:");
      for (const r of reports.data ?? []) {
        lines.push(`${r.report_date}: ${r.content}`);
        if (r.image_path) {
          const signed = await supabase.storage.from("reports").createSignedUrl(r.image_path, 86400);
          if (signed.data) lines.push(signed.data.signedUrl);
        }
      }
      const base = whatsappLink(settings.data?.whatsapp ?? "");
      if (!base) throw new Error(L("اكتب رقم واتساب الدكتور في الإعدادات", "Add the WhatsApp number in Settings"));
      const url = `${base.split("?")[0]}?text=${encodeURIComponent(lines.join("\n"))}`;
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (error) {
      tab?.close();
      toast.error(errorMessage(error));
    }
  };
  return (
    <Button variant="outline" size="sm" onClick={() => void send()}>
      {L("إرسال الملف للدكتور", "Send file to doctor")}
    </Button>
  );
}

type Patient = { id: string; name: string; phone: string; age: number | null; gender: "male" | "female" | null };

export function PatientActions({ patient, onDeleted }: { patient: Patient; onDeleted?: () => void }) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<"edit" | "delete" | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", age: "", gender: "male" as string });
  const done = (message: string) => {
    toast.success(message);
    setMode(null);
    void queryClient.invalidateQueries({ queryKey: ["admin"] });
  };
  const save = useMutation({
    mutationFn: async () => {
      const result = validatePatient(form);
      if (!result.ok) throw new Error(L("راجع الاسم ورقم الموبايل والسن", "Check the name, mobile number and age"));
      const { error } = await supabase.from("patients").update(result.value).eq("id", patient.id);
      if (error?.code === "23505") throw new Error(L("الرقم ده مسجل لمريض تاني", "That phone belongs to another patient"));
      if (error) throw error;
    },
    onSuccess: () => done(L("تم التعديل", "Saved")),
    onError: (error) => toast.error(errorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: async () => {
      const files = await supabase.storage.from("reports").list(patient.id);
      const { error } = await supabase.rpc("delete_patient", { p_id: patient.id });
      if (error) throw error;
      if (files.data?.length)
        await supabase.storage.from("reports").remove(files.data.map((f) => `${patient.id}/${f.name}`));
    },
    onSuccess: () => {
      done(L("تم المسح", "Deleted"));
      onDeleted?.();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <div className="flex w-max flex-nowrap items-center gap-1">
      <SendToDoctor patientId={patient.id} />
      <Button variant="outline" size="sm" onClick={() => {
        setForm({ name: patient.name, phone: patient.phone, age: String(patient.age ?? ""), gender: patient.gender ?? "male" });
        setMode("edit");
      }}>{L("تعديل", "Edit")}</Button>
      <Button variant="destructive" size="sm" onClick={() => setMode("delete")}>{L("مسح", "Delete")}</Button>
      <Dialog open={mode !== null} onOpenChange={(open) => !open && setMode(null)}>
        <DialogContent dir={adminLang() === "ar" ? "rtl" : "ltr"}>
          <DialogHeader>
            <DialogTitle>{mode === "delete" ? L("مسح العميل", "Delete patient") : L("تعديل البيانات", "Edit details")}</DialogTitle>
          </DialogHeader>
          {mode === "edit" ? (
            <>
              {(["name", "phone", "age"] as const).map((key) => (
                <Input key={key} aria-label={key} value={form[key]}
                  onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))} />
              ))}
              <select aria-label="gender" className="h-10 rounded-md border border-input bg-background px-3"
                value={form.gender} onChange={(e) => setForm((prev) => ({ ...prev, gender: e.target.value }))}>
                <option value="male">{L("ذكر", "Male")}</option>
                <option value="female">{L("أنثى", "Female")}</option>
              </select>
              <Button disabled={save.isPending} onClick={() => save.mutate()}>{L("حفظ", "Save")}</Button>
            </>
          ) : (
            <>
              <p className="text-sm">{L(`هيتمسح ${patient.name} وكل حجوزاته وتقاريره نهائياً.`, `${patient.name} and all their bookings and reports will be permanently deleted.`)}</p>
              <Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate()}>
                {L("تأكيد المسح", "Confirm delete")}
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function BackupButton() {
  const [busy, setBusy] = useState(false);
  const backup = async () => {
    setBusy(true);
    try {
      const XLSX = await import("xlsx");
      const book = XLSX.utils.book_new();
      const tables = ["patients", "appointments", "medical_reports", "branches", "services",
        "weekly_schedule", "schedule_exceptions", "site_settings", "audit_log"] as const;
      for (const table of tables) {
        const rows: Record<string, unknown>[] = [];
        for (let from = 0; ; from += 1000) {
          const { data, error } = await supabase.from(table).select("*").order("id").range(from, from + 999);
          if (error) throw error;
          rows.push(...(data as Record<string, unknown>[]));
          if (data.length < 1000) break;
        }
        const flat = rows.map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) =>
          [k, v !== null && typeof v === "object" ? JSON.stringify(v).slice(0, 32000) : v])));
        XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(flat), table);
      }
      // A readable report sheet, plus every report image, packed into one zip.
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      const reports = [];
      let missing = 0;
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase.from("medical_reports")
          .select("*, patients(name, phone), appointments(booking_number)")
          .order("id").range(from, from + 999);
        if (error) throw error;
        for (const r of data) {
          let file = "";
          if (r.image_path) {
            const image = await supabase.storage.from("reports").download(r.image_path);
            if (image.data) {
              const patient = `${r.patients?.name ?? ""} ${r.patients?.phone ?? ""}`.replace(/[\\/:*?"<>|]/g, "-");
              file = `reports/${patient}/${r.report_date}-${r.id.slice(0, 8)}.${r.image_path.split(".").pop()}`;
              zip.file(file, image.data);
            } else missing++;
          }
          reports.push({ "المريض": r.patients?.name, "التليفون": r.patients?.phone,
            "رقم الحجز": r.appointments?.booking_number, "التاريخ": r.report_date,
            "التقرير": r.content, "ملف الصورة": file, "كتبه": r.created_by_name });
        }
        if (data.length < 1000) break;
      }
      XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(reports), "تقارير المرضى");
      const day = new Date().toISOString().slice(0, 10);
      zip.file(`backup-${day}.xlsx`, XLSX.write(book, { type: "array", bookType: "xlsx" }));
      const link = document.createElement("a");
      link.href = URL.createObjectURL(await zip.generateAsync({ type: "blob" }));
      link.download = `backup-${day}.zip`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      if (missing) toast.error(L(`${missing} صورة تقرير متحملتش`, `${missing} report images failed to download`));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button variant="outline" size="sm" disabled={busy} onClick={() => void backup()}>
      {busy ? L("جاري التحضير…", "Preparing…") : "Backup"}
    </Button>
  );
}
