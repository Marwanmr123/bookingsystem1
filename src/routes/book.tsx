import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, MapPin } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { SiteLayout } from "@/components/site/SiteLayout";
import { SlotPicker } from "@/components/SlotPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { validatePatient, type PatientErrors, type PatientField } from "@/lib/booking-validation";
import { branchesQuery, clinicTitle, loadSiteData, pageHead } from "@/lib/clinic-data";
import { errorMessage, formatDate, formatTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/book")({
  loader: ({ context }) => loadSiteData(context.queryClient),
  head: ({ loaderData }) =>
    pageHead(
      clinicTitle(loaderData?.settings, "Book an appointment"),
      "Choose a branch, pick a free date and time, enter your details and get your booking number. No account needed.",
    ),
  component: BookPage,
});

interface Confirmation {
  bookingNumber: number;
  patientName: string;
  branchId: string;
  date: string;
  time: string;
}

function BookPage() {
  const { t, lang, pick } = useLang();
  const queryClient = useQueryClient();
  const { data: branches } = useSuspenseQuery(branchesQuery);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [branchId, setBranchId] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", age: "", gender: "" });
  const [errors, setErrors] = useState<PatientErrors>({});
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  // Preselect the branch when arriving from a branch card (/book#<branch id>).
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (branches.some((item) => item.id === id)) {
      setBranchId(id);
      setStep(2);
    }
  }, []);

  const branch = branches.find((item) => item.id === branchId);
  const branchName = (id: string | null) => {
    const found = branches.find((item) => item.id === id);
    return found ? pick(found.name_en, found.name_ar) : "";
  };

  const bookMutation = useMutation({
    mutationFn: async (input: {
      branchId: string;
      date: string;
      time: string;
      name: string;
      phone: string;
      age: number;
      gender: "male" | "female";
    }) => {
      const { data, error } = await supabase.rpc("book_appointment", {
        p_branch: input.branchId,
        p_date: input.date,
        p_time: input.time,
        p_name: input.name,
        p_phone: input.phone,
        p_age: input.age,
        p_gender: input.gender,
      });
      if (error) throw error;
      const result = data as { booking_number?: unknown; patient_name?: unknown } | null;
      if (!result || typeof result.booking_number !== "number") throw new Error("BOOKING_FAILED");
      return {
        bookingNumber: result.booking_number,
        patientName: typeof result.patient_name === "string" ? result.patient_name : input.name,
        branchId: input.branchId,
        date: input.date,
        time: input.time,
      } satisfies Confirmation;
    },
    onSuccess: (result) => {
      setConfirmation(result);
      setStep(4);
      void queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (error) => {
      void queryClient.invalidateQueries({ queryKey: ["availability"] });
      if (errorMessage(error).includes("SLOT_UNAVAILABLE")) {
        toast.error(t("slotTaken"));
        setTime(null);
        setStep(2);
      } else {
        toast.error(t("bookingFailed"));
      }
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!branchId || !date || !time) return;
    const result = validatePatient(form);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    bookMutation.mutate({ branchId, date, time, ...result.value });
  };

  const reset = () => {
    setStep(1);
    setBranchId(null);
    setDate(null);
    setTime(null);
    setForm({ name: "", phone: "", age: "", gender: "" });
    setErrors({});
    setConfirmation(null);
  };

  const fieldError = (field: PatientField) => {
    const kind = errors[field];
    if (!kind) return null;
    const text =
      kind === "required"
        ? t("errRequired")
        : field === "name"
          ? t("errName")
          : field === "phone"
            ? t("errPhone")
            : t("errAge");
    return (
      <p role="alert" className="mt-1.5 text-sm font-medium text-destructive">
        {text}
      </p>
    );
  };

  const steps = [t("step1"), t("step2"), t("step3"), t("step4")];
  const BackIcon = ArrowLeft;

  return (
    <SiteLayout>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">{t("bookTitle")}</h1>
        <p className="mt-2 text-base text-muted-foreground">{t("bookSubtitle")}</p>

        <ol className="mt-8 grid grid-cols-4 gap-2">
          {steps.map((label, index) => {
            const number = index + 1;
            const done = step > number;
            const current = step === number;
            return (
              <li key={label} aria-current={current ? "step" : undefined}>
                <div className={cn("h-1.5 rounded-full", done || current ? "bg-primary" : "bg-border")} />
                <p
                  className={cn(
                    "mt-2 flex items-center gap-1.5 text-xs font-semibold sm:text-sm",
                    done || current ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-full text-[0.7rem]",
                      done || current ? "bg-primary text-primary-foreground" : "bg-muted",
                    )}
                  >
                    {done ? <Check className="size-3" /> : number}
                  </span>
                  <span className="truncate">{label}</span>
                </p>
              </li>
            );
          })}
        </ol>

        <div className="mt-8 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
          {step === 1 && (
            <div>
              <h2 className="text-xl font-semibold text-foreground">{t("chooseBranch")}</h2>
              <div className="mt-5 grid gap-3">
                {branches.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id !== branchId) {
                        setDate(null);
                        setTime(null);
                      }
                      setBranchId(item.id);
                      setStep(2);
                    }}
                    className={cn(
                      "flex cursor-pointer items-center gap-4 rounded-2xl border p-4 text-start transition-colors hover:border-primary",
                      item.id === branchId ? "border-primary bg-accent" : "border-border bg-background",
                    )}
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                      <MapPin className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-foreground">{pick(item.name_en, item.name_ar)}</span>
                      <span className="block text-sm text-muted-foreground">
                        {pick(item.address_en, item.address_ar)}
                      </span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && branchId && (
            <div>
              <p className="mb-5 rounded-xl bg-secondary px-4 py-3 text-sm font-medium text-secondary-foreground">
                {lang === "ar"
                  ? "كل فرع ليه مواعيد مخصصة. لو ملقتش الميعاد المناسب ليك، شوف فرع تاني."
                  : "Each branch has its own hours. If no time suits you, check another branch."}
              </p>
              <div className="mb-6 grid gap-2 sm:grid-cols-3">
                {branches.map((item) => (
                  <Button
                    key={item.id}
                    type="button"
                    variant={item.id === branchId ? "default" : "outline"}
                    aria-pressed={item.id === branchId}
                    onClick={() => {
                      if (item.id === branchId) return;
                      setBranchId(item.id);
                      setDate(null);
                      setTime(null);
                    }}
                  >
                    <MapPin />
                    {pick(item.name_en, item.name_ar)}
                  </Button>
                ))}
              </div>
              <h2 className="text-xl font-semibold text-foreground">{branch ? pick(branch.name_en, branch.name_ar) : ""}</h2>
              <div className="mt-6">
                <SlotPicker
                  branchId={branchId}
                  date={date}
                  time={time}
                  onDateChange={(next) => {
                    setDate(next);
                    setTime(null);
                  }}
                  onTimeChange={setTime}
                  lang={lang}
                  labels={{
                    chooseDate: t("chooseDate"),
                    chooseTime: t("chooseTime"),
                    noDates: t("noDates"),
                    noSlots: t("noSlots"),
                    pickDateFirst: t("pickDateFirst"),
                    loading: t("loading"),
                  }}
                />
              </div>
              <div className="mt-8 flex justify-between gap-3">
                <Button variant="outline" onClick={() => setStep(1)}>
                  <BackIcon className="rtl:rotate-180" />
                  {t("back")}
                </Button>
                <Button disabled={!date || !time} onClick={() => setStep(3)}>
                  {t("next")}
                  <ArrowRight className="rtl:rotate-180" />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && branchId && date && time && (
            <form onSubmit={submit} noValidate>
              <h2 className="text-xl font-semibold text-foreground">{t("yourDetails")}</h2>
              <p className="mt-2 rounded-xl bg-secondary px-4 py-3 text-sm font-medium text-secondary-foreground">
                {branchName(branchId)} · {formatDate(date, lang)} · {formatTime(time, lang)}
              </p>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="patient-name">{t("fullName")}</Label>
                  <Input
                    id="patient-name"
                    className="mt-1.5 h-11"
                    autoComplete="name"
                    maxLength={100}
                    value={form.name}
                    aria-invalid={Boolean(errors.name)}
                    onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                  />
                  {fieldError("name")}
                </div>
                <div>
                  <Label htmlFor="patient-phone">{t("phoneNumber")}</Label>
                  <Input
                    id="patient-phone"
                    className="mt-1.5 h-11"
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    autoComplete="tel"
                    maxLength={20}
                    placeholder="01xxxxxxxxx"
                    value={form.phone}
                    aria-invalid={Boolean(errors.phone)}
                    onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                  />
                  {fieldError("phone")}
                </div>
                <div>
                  <Label htmlFor="patient-age">{t("age")}</Label>
                  <Input
                    id="patient-age"
                    className="mt-1.5 h-11"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={3}
                    value={form.age}
                    aria-invalid={Boolean(errors.age)}
                    onChange={(event) => setForm((prev) => ({ ...prev, age: event.target.value }))}
                  />
                  {fieldError("age")}
                </div>
                <fieldset className="sm:col-span-2">
                  <legend className="text-sm leading-none font-medium">{t("gender")}</legend>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    {(["male", "female"] as const).map((value) => (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={form.gender === value}
                        onClick={() => setForm((prev) => ({ ...prev, gender: value }))}
                        className={cn(
                          "h-11 cursor-pointer rounded-xl border text-sm font-semibold transition-colors",
                          form.gender === value
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-background text-foreground hover:border-primary",
                        )}
                      >
                        {t(value)}
                      </button>
                    ))}
                  </div>
                  {fieldError("gender")}
                </fieldset>
              </div>
              <div className="mt-8 flex justify-between gap-3">
                <Button type="button" variant="outline" onClick={() => setStep(2)}>
                  <BackIcon className="rtl:rotate-180" />
                  {t("back")}
                </Button>
                <Button type="submit" disabled={bookMutation.isPending}>
                  {bookMutation.isPending ? t("booking") : t("confirmBooking")}
                </Button>
              </div>
            </form>
          )}

          {step === 4 && confirmation && (
            <div className="text-center">
              <CheckCircle2 className="mx-auto size-14 text-success" />
              <h2 className="mt-4 text-2xl font-semibold text-foreground">{t("confirmedTitle")}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{t("confirmedText")}</p>
              <div className="mx-auto mt-6 max-w-sm rounded-2xl bg-secondary p-6">
                <p className="text-xs font-bold tracking-wide text-secondary-foreground/70 uppercase">
                  {t("bookingNumber")}
                </p>
                <p data-testid="booking-number" className="font-display text-6xl font-semibold text-primary-deep">
                  {confirmation.bookingNumber}
                </p>
              </div>
              <dl className="mx-auto mt-6 max-w-sm divide-y divide-border text-start text-sm">
                {[
                  [t("patientName"), confirmation.patientName],
                  [t("branch"), branchName(confirmation.branchId)],
                  [t("date"), formatDate(confirmation.date, lang)],
                  [t("time"), formatTime(confirmation.time, lang)],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-3">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-semibold text-foreground">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button variant="outline" onClick={reset}>
                  {t("bookAnother")}
                </Button>
                <Button asChild>
                  <Link to="/">{t("backHome")}</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </SiteLayout>
  );
}
