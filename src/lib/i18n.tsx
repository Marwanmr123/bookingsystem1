import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import type { Lang } from "@/lib/format";

const en = {
  navHome: "Home",
  navAbout: "About Doctor",
  navServices: "Services",
  navContact: "Contact Us",
  book: "Book Appointment",
  switchLanguage: "العربية",
  menu: "Menu",
  heroFact1: "3 clinics in Cairo",
  heroFact2: "Book online in under a minute",
  heroFact3: "Ongoing heart care follow-up",
  viewClinics: "Our clinics",
  aboutEyebrow: "About the doctor",
  qualifications: "Qualifications",
  yearsExperience: "years of experience",
  servicesEyebrow: "Medical services",
  servicesTitle: "Care for every stage of your visit",
  branchesEyebrow: "Our clinics",
  branchesTitle: "Three branches, one doctor",
  branchesText: "Choose the clinic closest to you. Appointments are available on the days the doctor attends each branch.",
  viewLocation: "View Location",
  bookHere: "Book at this branch",
  contactEyebrow: "Contact us",
  contactTitle: "We are here to help",
  contactText: "Call or message the clinic, or book your appointment online at any time.",
  phone: "Phone",
  whatsapp: "WhatsApp",
  chatOnWhatsapp: "Chat on WhatsApp",
  toBeAdded: "To be added",
  addresses: "Clinic addresses",
  followUs: "Follow us",
  footerLinks: "Quick links",
  footerBranches: "Branches",
  footerContact: "Contact",
  rights: "All rights reserved.",
  staffLogin: "Staff login",
  bookTitle: "Book an appointment",
  bookSubtitle: "Four short steps. No account or login needed.",
  step1: "Branch",
  step2: "Date & time",
  step3: "Your details",
  step4: "Confirmation",
  chooseBranch: "Choose a branch",
  chooseDate: "Choose a date",
  chooseTime: "Choose a time",
  noDates: "No appointments are available at this branch right now. Please try another branch or contact the clinic.",
  noSlots: "No times left on this day. Please choose another date.",
  pickDateFirst: "Choose a date to see the available times.",
  loading: "Loading…",
  back: "Back",
  next: "Continue",
  yourDetails: "Your details",
  fullName: "Full name",
  phoneNumber: "Phone number",
  age: "Age",
  gender: "Gender",
  male: "Male",
  female: "Female",
  confirmBooking: "Confirm booking",
  booking: "Booking…",
  errRequired: "This field is required",
  errName: "Enter your full name",
  errPhone: "Enter a valid Egyptian mobile number (11 digits)",
  errAge: "Enter a valid age",
  slotTaken: "That time has just been booked. Please choose another time.",
  bookingFailed: "We could not complete the booking. Please try again.",
  confirmedTitle: "Your appointment is booked",
  confirmedText: "Please keep your booking number and arrive a few minutes early.",
  bookingNumber: "Booking number",
  patientName: "Patient name",
  branch: "Branch",
  date: "Date",
  time: "Time",
  bookAnother: "Book another appointment",
  backHome: "Back to home",
  summary: "Your appointment",
};

type Key = keyof typeof en;

const ar: Record<Key, string> = {
  navHome: "الرئيسية",
  navAbout: "عن الطبيب",
  navServices: "الخدمات",
  navContact: "اتصل بنا",
  book: "احجز موعد",
  switchLanguage: "English",
  menu: "القائمة",
  heroFact1: "٣ فروع في القاهرة",
  heroFact2: "احجز أونلاين في أقل من دقيقة",
  heroFact3: "متابعة دورية لمرضى القلب",
  viewClinics: "فروعنا",
  aboutEyebrow: "عن الطبيب",
  qualifications: "المؤهلات العلمية",
  yearsExperience: "سنة خبرة",
  servicesEyebrow: "الخدمات الطبية",
  servicesTitle: "رعاية في كل مرحلة من زيارتك",
  branchesEyebrow: "فروعنا",
  branchesTitle: "ثلاثة فروع وطبيب واحد",
  branchesText: "اختر الفرع الأقرب لك. المواعيد متاحة في الأيام التي يتواجد فيها الطبيب بكل فرع.",
  viewLocation: "عرض الموقع",
  bookHere: "احجز في هذا الفرع",
  contactEyebrow: "اتصل بنا",
  contactTitle: "نحن هنا لمساعدتك",
  contactText: "اتصل بالعيادة أو راسلنا، أو احجز موعدك أونلاين في أي وقت.",
  phone: "الهاتف",
  whatsapp: "واتساب",
  chatOnWhatsapp: "تواصل عبر واتساب",
  toBeAdded: "يضاف لاحقاً",
  addresses: "عناوين الفروع",
  followUs: "تابعنا",
  footerLinks: "روابط سريعة",
  footerBranches: "الفروع",
  footerContact: "التواصل",
  rights: "جميع الحقوق محفوظة.",
  staffLogin: "دخول الموظفين",
  bookTitle: "احجز موعدك",
  bookSubtitle: "أربع خطوات قصيرة، بدون حساب أو تسجيل دخول.",
  step1: "الفرع",
  step2: "التاريخ والوقت",
  step3: "بياناتك",
  step4: "التأكيد",
  chooseBranch: "اختر الفرع",
  chooseDate: "اختر التاريخ",
  chooseTime: "اختر الوقت",
  noDates: "لا توجد مواعيد متاحة في هذا الفرع حالياً. جرّب فرعاً آخر أو تواصل مع العيادة.",
  noSlots: "لا توجد أوقات متاحة في هذا اليوم. اختر تاريخاً آخر.",
  pickDateFirst: "اختر تاريخاً لعرض الأوقات المتاحة.",
  loading: "جارٍ التحميل…",
  back: "رجوع",
  next: "متابعة",
  yourDetails: "بياناتك",
  fullName: "الاسم الكامل",
  phoneNumber: "رقم الهاتف",
  age: "السن",
  gender: "النوع",
  male: "ذكر",
  female: "أنثى",
  confirmBooking: "تأكيد الحجز",
  booking: "جارٍ الحجز…",
  errRequired: "هذا الحقل مطلوب",
  errName: "اكتب الاسم الكامل",
  errPhone: "اكتب رقم موبايل مصري صحيح (11 رقم)",
  errAge: "اكتب سناً صحيحاً",
  slotTaken: "تم حجز هذا الوقت للتو. اختر وقتاً آخر.",
  bookingFailed: "تعذّر إتمام الحجز. حاول مرة أخرى.",
  confirmedTitle: "تم حجز موعدك",
  confirmedText: "احتفظ برقم الحجز واحضر قبل موعدك بدقائق.",
  bookingNumber: "رقم الحجز",
  patientName: "اسم المريض",
  branch: "الفرع",
  date: "التاريخ",
  time: "الوقت",
  bookAnother: "حجز موعد آخر",
  backHome: "العودة للرئيسية",
  summary: "موعدك",
};

const dictionaries: Record<Lang, Record<Key, string>> = { en, ar };

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: Key) => string;
  pick: (english: string | null | undefined, arabic: string | null | undefined) => string;
  setForceEnglish: (force: boolean) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = "clinic-lang";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [chosen, setChosen] = useState<Lang>("ar");
  const [forceEnglish, setForceEnglish] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "ar") setChosen(stored);
  }, []);

  const lang: Lang = forceEnglish ? "en" : chosen;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setChosen(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      t: (key) => dictionaries[lang][key],
      pick: (english, arabic) => (lang === "ar" ? arabic || english || "" : english || arabic || ""),
      setForceEnglish,
    }),
    [lang, setLang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLang(): LanguageContextValue {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLang must be used inside LanguageProvider");
  return value;
}

/** The staff area is English only, whatever language the patient site is in. */
export function useForceEnglish() {
  const { setForceEnglish } = useLang();
  useEffect(() => {
    setForceEnglish(true);
    return () => setForceEnglish(false);
  }, [setForceEnglish]);
}
