import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck, Clock, GraduationCap, MapPin, MessageCircle, Phone, UserCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { branchesQuery, servicesQuery, settingsQuery } from "@/lib/clinic-data";
import { whatsappLink } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { serviceIcon } from "@/lib/service-icons";

// Files live in /public so they are served by any host.
const clinicImage = { url: "/clinic.jpg" };
const doctorImage = { url: "/doctor.jpg" };

function Eyebrow({ children }: { children: string }) {
  return (
    <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-primary uppercase">
      <span className="h-px w-8 bg-highlight" />
      {children}
    </p>
  );
}

export function Hero() {
  const { t, pick, lang } = useLang();
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const name = pick(settings?.doctor_name_en, settings?.doctor_name_ar);

  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 -z-10 h-[85%] bg-secondary" />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pt-20">
        <div>
          <Eyebrow>{pick(settings?.specialty_en, settings?.specialty_ar)}</Eyebrow>
          <h1 className="mt-5 text-4xl leading-[1.1] font-semibold text-foreground sm:text-5xl lg:text-6xl">
            {name}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            {pick(settings?.intro_en, settings?.intro_ar)}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-12 rounded-full px-7 text-base">
              <Link to="/book">
                <CalendarCheck />
                {t("book")}
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 rounded-full bg-background px-7 text-base">
              <Link to="/contact">{t("viewClinics")}</Link>
            </Button>
          </div>
          <ul className="mt-10 grid max-w-xl gap-3 text-sm font-medium text-foreground sm:grid-cols-3">
            {[
              { icon: MapPin, label: t("heroFact1") },
              { icon: Clock, label: t("heroFact2") },
              { icon: UserCheck, label: t("heroFact3") },
            ].map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 rounded-xl bg-background/80 px-3 py-2.5">
                <Icon className="size-4 shrink-0 text-primary" />
                {label}
              </li>
            ))}
          </ul>
          <Button asChild size="lg" variant="outline" className="mt-3 h-12 w-full max-w-xl rounded-xl bg-background text-base">
            <Link to="/my">{lang === "ar" ? "متابعة حجوزاتي / تقاريري" : "My bookings / reports"}</Link>
          </Button>
        </div>
        <div className="relative mx-auto w-full max-w-sm lg:max-w-none">
          <div className="absolute -end-4 -bottom-4 h-full w-full rounded-[2rem] bg-highlight/60" />
          <img
            src={settings?.profile_image_url || doctorImage.url}
            alt={name}
            width={1152}
            height={1440}
            fetchPriority="high"
            className="relative aspect-[4/5] w-full rounded-[2rem] object-cover shadow-soft"
          />
        </div>
      </div>
    </section>
  );
}

export function AboutSection({ showPhoto = false }: { showPhoto?: boolean }) {
  const { t, pick } = useLang();
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const name = pick(settings?.doctor_name_en, settings?.doctor_name_ar);
  const qualifications = pick(settings?.qualifications_en, settings?.qualifications_ar)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className={showPhoto ? "grid items-start gap-12 lg:grid-cols-[0.8fr_1.2fr]" : "max-w-3xl"}>
        {showPhoto && (
        <img
          src={settings?.profile_image_url || doctorImage.url}
          alt={name}
          width={1152}
          height={1440}
          loading="lazy"
          className="aspect-[4/5] w-full max-w-sm rounded-3xl object-cover"
        />
        )}
        <div>
          <Eyebrow>{t("aboutEyebrow")}</Eyebrow>
          <h2 className="mt-4 text-3xl font-semibold text-foreground sm:text-4xl">{name}</h2>
          <p className="mt-2 text-base font-semibold text-primary">
            {pick(settings?.specialty_en, settings?.specialty_ar)}
          </p>
          {settings?.years_experience != null && (
            <p className="mt-5 inline-flex items-baseline gap-2 rounded-2xl bg-secondary px-4 py-2">
              <span className="font-display text-3xl font-semibold text-primary-deep">
                {settings.years_experience}+
              </span>
              <span className="text-sm font-medium text-secondary-foreground">{t("yearsExperience")}</span>
            </p>
          )}
          <p className="mt-6 text-base leading-relaxed whitespace-pre-line text-muted-foreground">
            {pick(settings?.bio_en, settings?.bio_ar)}
          </p>
          {qualifications.length > 0 && (
            <div className="mt-8">
              <p className="text-sm font-bold text-foreground">{t("qualifications")}</p>
              <ul className="mt-3 space-y-2.5">
                {qualifications.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-foreground">
                    <GraduationCap className="mt-0.5 size-4 shrink-0 text-primary" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function ServicesSection() {
  const { t, pick } = useLang();
  const { data: services } = useSuspenseQuery(servicesQuery);

  return (
    <section className="bg-secondary/60">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <Eyebrow>{t("servicesEyebrow")}</Eyebrow>
        <h2 className="mt-4 max-w-2xl text-3xl font-semibold text-foreground sm:text-4xl">
          {t("servicesTitle")}
        </h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => {
            const Icon = serviceIcon(service.icon);
            return (
              <article key={service.id} className="rounded-2xl border border-border bg-card p-6">
                <span className="grid size-11 place-items-center rounded-xl bg-accent text-primary">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-foreground">
                  {pick(service.name_en, service.name_ar)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {pick(service.description_en, service.description_ar)}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function BranchesSection() {
  const { t, pick } = useLang();
  const { data: branches } = useSuspenseQuery(branchesQuery);

  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <Eyebrow>{t("branchesEyebrow")}</Eyebrow>
      <h2 className="mt-4 text-3xl font-semibold text-foreground sm:text-4xl">{t("branchesTitle")}</h2>
      <p className="mt-3 max-w-2xl text-base text-muted-foreground">{t("branchesText")}</p>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {branches.map((branch) => (
          <article
            key={branch.id}
            className="flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-soft"
          >
            <Link to="/book" hash={branch.id} aria-label={`${t("bookHere")}: ${pick(branch.name_en, branch.name_ar)}`}>
              <img
                src={branch.image_url || clinicImage.url}
                alt={pick(branch.name_en, branch.name_ar)}
                width={1536}
                height={1024}
                loading="lazy"
                className="aspect-[3/2] w-full object-cover"
              />
            </Link>
            <div className="flex flex-1 flex-col p-6">
              <h3 className="text-xl font-semibold text-foreground">{pick(branch.name_en, branch.name_ar)}</h3>
              <p className="mt-2 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                {pick(branch.address_en, branch.address_ar)}
              </p>
              {branch.phone.trim() && (
                <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <Phone className="size-4 shrink-0 text-primary" />
                  <a href={`tel:${branch.phone}`} dir="ltr">
                    {branch.phone}
                  </a>
                </p>
              )}
              <div className="mt-6 flex flex-wrap gap-2 pt-1">
                {branch.maps_url && (
                  <Button asChild variant="outline" className="rounded-full">
                    <a href={branch.maps_url} target="_blank" rel="noreferrer">
                      <MapPin />
                      {t("viewLocation")}
                    </a>
                  </Button>
                )}
                <Button asChild variant="ghost" className="rounded-full text-primary">
                  <Link to="/book" hash={branch.id}>
                    {t("bookHere")}
                    <ArrowRight className="rtl:rotate-180" />
                  </Link>
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function ContactSection() {
  const { t, pick } = useLang();
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const { data: branches } = useSuspenseQuery(branchesQuery);
  const wa = whatsappLink(settings?.whatsapp ?? "");
  const phone = settings?.phone.trim();
  const socials = [
    { label: "Facebook", url: settings?.facebook_url.trim() },
    { label: "Instagram", url: settings?.instagram_url.trim() },
  ].filter((item): item is { label: string; url: string } => Boolean(item.url));

  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="grid gap-10 rounded-[2rem] bg-primary-deep p-8 text-primary-foreground sm:p-12 lg:grid-cols-2">
        <div>
          <p className="text-xs font-bold tracking-[0.14em] text-highlight uppercase">{t("contactEyebrow")}</p>
          <h2 className="mt-4 text-3xl font-semibold sm:text-4xl">{t("contactTitle")}</h2>
          <p className="mt-3 max-w-md text-base text-primary-foreground/75">{t("contactText")}</p>
          <dl className="mt-8 space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-full bg-primary-foreground/10">
                <Phone className="size-4" />
              </span>
              <div>
                <dt className="text-primary-foreground/60">{t("phone")}</dt>
                <dd className="font-semibold">
                  {phone ? (
                    <a href={`tel:${phone}`} dir="ltr">
                      {phone}
                    </a>
                  ) : (
                    t("toBeAdded")
                  )}
                </dd>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-full bg-primary-foreground/10">
                <MessageCircle className="size-4" />
              </span>
              <div>
                <dt className="text-primary-foreground/60">{t("whatsapp")}</dt>
                <dd className="font-semibold">
                  {wa ? (
                    <a href={wa} target="_blank" rel="noreferrer">
                      {t("chatOnWhatsapp")}
                    </a>
                  ) : (
                    t("toBeAdded")
                  )}
                </dd>
              </div>
            </div>
          </dl>
          {socials.length > 0 && (
            <p className="mt-6 flex flex-wrap items-center gap-3 text-sm">
              <span className="text-primary-foreground/60">{t("followUs")}</span>
              {socials.map((social) => (
                <a key={social.label} href={social.url} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">
                  {social.label}
                </a>
              ))}
            </p>
          )}
          <Button asChild size="lg" className="mt-8 h-12 rounded-full bg-highlight px-7 text-base text-highlight-foreground hover:bg-highlight/90">
            <Link to="/book">{t("book")}</Link>
          </Button>
        </div>
        <div>
          <p className="text-sm font-bold">{t("addresses")}</p>
          <ul className="mt-4 space-y-3">
            {branches.map((branch) => (
              <li key={branch.id} className="rounded-2xl bg-primary-foreground/8 p-4">
                <p className="font-semibold">{pick(branch.name_en, branch.name_ar)}</p>
                <p className="mt-1 text-sm text-primary-foreground/70">
                  {pick(branch.address_en, branch.address_ar)}
                </p>
                {branch.maps_url && (
                  <a
                    href={branch.maps_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-highlight"
                  >
                    <MapPin className="size-4" />
                    {t("viewLocation")}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
