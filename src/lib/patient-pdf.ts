import { supabase } from "@/integrations/supabase/client";

const STATUS: Record<string, string> = { pending: "قيد الانتظار", confirmed: "مؤكد", cancelled: "ملغي", postponed: "مؤجل" };
const W = 1240;
const H = 1754;
const M = 80;

/** Pages are drawn on a canvas so the browser joins and orders Arabic text correctly. */
export async function buildPatientPdf(patientId: string): Promise<File> {
  const [patient, visits, reports] = await Promise.all([
    supabase.from("patients").select("*").eq("id", patientId).single(),
    supabase.from("appointments").select("*, branches(name_ar)").eq("patient_id", patientId).order("appt_date"),
    supabase.from("medical_reports").select("*").eq("patient_id", patientId).order("report_date"),
  ]);
  const error = patient.error ?? visits.error ?? reports.error;
  if (error) throw error;
  const p = patient.data!;
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "px", format: [W, H], compress: true, hotfixes: ["px_scaling"] });
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  let y = 0;
  let pages = 0;
  const blank = () => {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#111";
    ctx.direction = "rtl";
    ctx.textAlign = "right";
    y = M + 30;
  };
  const flush = () => {
    if (pages++) pdf.addPage([W, H]);
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.9), "JPEG", 0, 0, W, H);
    blank();
  };
  const line = (text: string, size = 30, bold = false) => {
    const font = `${bold ? "bold " : ""}${size}px "IBM Plex Sans Arabic", Tahoma, Arial, sans-serif`;
    ctx.font = font;
    let row = "";
    const put = () => {
      if (y > H - M) {
        flush();
        ctx.font = font;
      }
      ctx.fillText(row, W - M, y);
      y += size * 1.7;
    };
    for (const word of text.split(/\s+/)) {
      if (row && ctx.measureText(`${row} ${word}`).width > W - 2 * M) {
        put();
        row = word;
      } else row = row ? `${row} ${word}` : word;
    }
    put();
  };

  await document.fonts.ready;
  blank();
  line(`ملف المريض: ${p.name}`, 44, true);
  line(`التليفون: ${p.phone}`);
  line(`السن: ${p.age ?? "-"}    النوع: ${p.gender === "female" ? "أنثى" : "ذكر"}`);
  line("الحجوزات", 36, true);
  for (const v of visits.data ?? [])
    line(`حجز رقم ${v.booking_number}: ${v.appt_date}، الساعة ${v.appt_time.slice(0, 5)}، ${v.branches?.name_ar ?? ""}، ${STATUS[v.status] ?? v.status}`);
  if (reports.data?.length) line("التقارير", 36, true);
  for (const r of reports.data ?? []) line(`${r.report_date}: ${r.content || "تقرير مصور"}`);
  flush();

  for (const r of reports.data ?? []) {
    if (!r.image_path) continue;
    const file = await supabase.storage.from("reports").download(r.image_path);
    if (file.error) throw file.error;
    const image = await createImageBitmap(file.data);
    line(`تقرير ${r.report_date}`, 36, true);
    const scale = Math.min((W - 2 * M) / image.width, (H - y - M) / image.height);
    ctx.drawImage(image, (W - image.width * scale) / 2, y, image.width * scale, image.height * scale);
    flush();
  }
  const name = p.name.replace(/[\\/:*?"<>|]/g, "-").trim() || "patient";
  return new File([pdf.output("blob")], `${name}.pdf`, { type: "application/pdf" });
}
