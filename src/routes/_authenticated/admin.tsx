import { ThemeToggle } from "@/components/ThemeToggle";
import { setAdminLang, tr } from "@/lib/admin-i18n";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { CalendarClock, CalendarDays, ExternalLink, LayoutDashboard, LogOut, Settings, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { BackupButton } from "@/components/admin/tools";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => {
    // The first account to arrive becomes the admin; everyone else needs a role.
    const { data, error } = await supabase.rpc("claim_admin_access");
    return { hasAccess: !error && data === true };
  },
  head: () => ({ meta: [{ title: tr("Clinic dashboard") }, { name: "robots", content: "noindex" }] }),
  component: AdminLayout,
});

const NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/admin/appointments", label: "Appointments", icon: CalendarClock, exact: false },
  { to: "/admin/patients", label: "Patients", icon: Users, exact: false },
  { to: "/admin/schedule", label: "Schedule", icon: CalendarDays, exact: false },
  { to: "/admin/settings", label: "Settings", icon: Settings, exact: false },
] as const;

function AdminLayout() {
  const { lang, setLang } = useLang();
  setAdminLang(lang);
  const { hasAccess, user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };

  if (!hasAccess) {
    return (
      <div className="grid min-h-screen place-items-center bg-secondary px-4">
        <div className="max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-soft">
          <h1 className="text-2xl font-semibold text-foreground">{tr("No dashboard access")}</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {user.email}{" "}{tr("is signed in but has not been given access to the clinic dashboard. Ask the clinic admin to add you.")}{" "}</p>
          <Button className="mt-6" onClick={() => void signOut()}>{tr("Sign out")}{" "}</Button>
        </div>
      </div>
    );
  }

  return (
    <div key={lang} dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-muted md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="bg-sidebar text-sidebar-foreground md:sticky md:top-0 md:flex md:h-screen md:flex-col">
        <div className="flex items-center justify-between gap-3 px-5 py-4 md:py-6">
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold">{tr("Clinic dashboard")}</p>
            <p className="truncate text-xs text-sidebar-foreground/60">{user.email}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground md:hidden"
            aria-label={tr("Sign out")}
            onClick={() => void signOut()}
          >
            <LogOut />
          </Button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible">
          {NAV.map(({ to, label, icon: Icon, exact }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact }}
              className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-primary data-[status=active]:text-sidebar-primary-foreground"
            >
              <Icon className="size-4 shrink-0" />
              {tr(label)}
            </Link>
          ))}
        </nav>
        <div className="hidden space-y-1 border-t border-sidebar-border p-3 md:block">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <ExternalLink className="size-4" />{tr("View website")}{" "}</Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <LogOut className="size-4" />{tr("Sign out")}{" "}</button>
        </div>
      </aside>
      <main className="min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="mb-3 flex justify-end gap-2">
          <ThemeToggle />
          <BackupButton />
          <Button variant="outline" size="sm" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>
            {lang === "ar" ? "English" : "عربي"}
          </Button>
        </div>
        <Outlet />
      </main>
    </div>
  );
}
