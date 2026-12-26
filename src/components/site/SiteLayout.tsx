import { ThemeToggle } from "@/components/ThemeToggle";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Menu, MessageCircle, Phone, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { branchesQuery, settingsQuery } from "@/lib/clinic-data";
import { ChatBot } from "@/components/site/ChatBot";
import { whatsappLink } from "@/lib/format";
import { useLang } from "@/lib/i18n";

const NAV = [
  { to: "/", key: "navHome" },
  { to: "/about", key: "navAbout" },
  { to: "/services", key: "navServices" },
  { to: "/contact", key: "navContact" },
] as const;

function BrandMark() {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
      <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
        <path d="M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z" />
      </svg>
    </span>
  );
}

function Header() {
  const { t, lang, setLang, pick } = useLang();
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const [open, setOpen] = useState(false);
  const name = pick(settings?.doctor_name_en, settings?.doctor_name_ar);
  const specialty = pick(settings?.specialty_en, settings?.specialty_ar);

  const languageButton = (
    <div className="flex items-center gap-2">
    <ThemeToggle />
    <div role="group" aria-label={t("switchLanguage")} dir="ltr" className="inline-flex shrink-0 rounded-full border border-border bg-secondary p-0.5">
      {(["ar", "en"] as const).map((code) => (
        <button key={code} type="button" lang={code} aria-pressed={lang === code} onClick={() => setLang(code)}
          className={`min-h-8 rounded-full px-3 text-xs font-bold transition-colors ${lang === code ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
          {code === "ar" ? "ع" : "EN"}
        </button>
      ))}
    </div>
    </div>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link to="/" className="flex min-w-0 items-center gap-3">
          <BrandMark />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-bold text-foreground">{name}</span>
            <span className="block truncate text-xs text-muted-foreground">{specialty}</span>
          </span>
        </Link>

        <nav className="ms-auto hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: true }}
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:bg-accent data-[status=active]:text-accent-foreground"
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-2 lg:ms-2">
          <span className="hidden sm:inline-flex">{languageButton}</span>
          <Button asChild className="rounded-full px-5">
            <Link to="/book">{t("book")}</Link>
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="lg:hidden"
            aria-label={t("menu")}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-border bg-background px-4 py-3 lg:hidden">
          <div className="mx-auto flex max-w-6xl flex-col gap-1">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: true }}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground data-[status=active]:bg-accent"
              >
                {t(item.key)}
              </Link>
            ))}
            <div className="pt-1 sm:hidden">{languageButton}</div>
          </div>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const { t, pick } = useLang();
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const { data: branches } = useSuspenseQuery(branchesQuery);
  const wa = whatsappLink(settings?.whatsapp ?? "");
  const phone = settings?.phone.trim();

  return (
    <footer className="mt-24 pb-24 bg-primary-deep text-primary-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-1">
          <p className="font-display text-xl font-semibold">
            {pick(settings?.doctor_name_en, settings?.doctor_name_ar)}
          </p>
          <p className="mt-1 text-sm text-primary-foreground/70">
            {pick(settings?.specialty_en, settings?.specialty_ar)}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold tracking-wide text-primary-foreground/60 uppercase">
            {t("footerLinks")}
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {NAV.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="text-primary-foreground/85 hover:text-primary-foreground">
                  {t(item.key)}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/book" className="text-primary-foreground/85 hover:text-primary-foreground">
                {t("book")}
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold tracking-wide text-primary-foreground/60 uppercase">
            {t("footerBranches")}
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {branches.map((branch) => (
              <li key={branch.id}>
                <a
                  href={branch.maps_url || undefined}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary-foreground/85 hover:text-primary-foreground"
                >
                  {pick(branch.name_en, branch.name_ar)}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold tracking-wide text-primary-foreground/60 uppercase">
            {t("footerContact")}
          </p>
          <ul className="mt-3 space-y-2 text-sm text-primary-foreground/85">
            <li className="flex items-center gap-2">
              <Phone className="size-4 shrink-0" />
              {phone ? (
                <a href={`tel:${phone}`} dir="ltr" className="hover:text-primary-foreground">
                  {phone}
                </a>
              ) : (
                <span>{t("toBeAdded")}</span>
              )}
            </li>
            <li className="flex items-center gap-2">
              <MessageCircle className="size-4 shrink-0" />
              {wa ? (
                <a href={wa} target="_blank" rel="noreferrer" className="hover:text-primary-foreground">
                  {t("chatOnWhatsapp")}
                </a>
              ) : (
                <span>{t("toBeAdded")}</span>
              )}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-primary-foreground/15">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-primary-foreground/60 sm:px-6">
          <p>
            © {new Date().getFullYear()} {pick(settings?.doctor_name_en, settings?.doctor_name_ar)}.{" "}
            {t("rights")}
          </p>
          <Link to="/admin" className="hover:text-primary-foreground">
            {t("staffLogin")}
          </Link>
        </div>
      </div>
    </footer>
  );
}

function WhatsAppButton() {
  const { t } = useLang();
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const wa = whatsappLink(settings?.whatsapp ?? "");
  if (!wa) return null;
  return (
    <a
      href={wa}
      target="_blank"
      rel="noreferrer"
      aria-label={t("chatOnWhatsapp")}
      className="fixed end-5 bottom-5 z-50 grid size-14 place-items-center rounded-full bg-whatsapp text-primary-foreground shadow-soft transition-transform hover:scale-105"
    >
      <svg viewBox="0 0 24 24" className="size-7" fill="currentColor" aria-hidden="true">
        <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.2-1.36A9.93 9.93 0 1 0 12.04 2Zm0 1.8a8.1 8.1 0 1 1-4.13 15.08l-.3-.18-3.07.8.82-2.98-.2-.31A8.1 8.1 0 0 1 12.04 3.8Zm-3.2 3.9c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1 0 1.23.9 2.42 1.03 2.59.13.17 1.76 2.8 4.33 3.82 2.14.84 2.58.68 3.04.63.47-.04 1.5-.61 1.72-1.2.21-.6.21-1.1.15-1.21-.07-.1-.23-.17-.49-.3-.25-.12-1.5-.74-1.74-.82-.23-.09-.4-.13-.57.12-.17.26-.66.83-.8 1-.15.16-.3.18-.55.06-.26-.13-1.08-.4-2.06-1.27a7.7 7.7 0 0 1-1.42-1.77c-.15-.25-.02-.39.11-.52.12-.11.26-.3.39-.44.12-.15.17-.25.25-.42.09-.17.04-.32-.02-.44-.06-.13-.56-1.39-.78-1.9-.2-.48-.41-.42-.57-.43l-.47-.01Z" />
      </svg>
    </a>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <WhatsAppButton />
      <ChatBot />
    </div>
  );
}
