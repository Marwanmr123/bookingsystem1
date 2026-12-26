import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";

import { AboutSection, BranchesSection, ContactSection, Hero, ServicesSection } from "@/components/site/sections";
import { SiteLayout } from "@/components/site/SiteLayout";
import { clinicTitle, loadSiteData, pageHead } from "@/lib/clinic-data";

export const Route = createFileRoute("/")({
  loader: ({ context }) => loadSiteData(context.queryClient),
  head: ({ loaderData }) =>
    pageHead(
      clinicTitle(loaderData?.settings, "Book an appointment"),
      "Meet the doctor, see the medical services and three clinic branches in Cairo, and book your appointment online without an account.",
    ),
  component: HomePage,
});

function HomePage() {
  const { lang } = useLang();
  return (
    <SiteLayout>
      <Hero />
      <div className="mx-auto max-w-6xl px-4 pt-6 text-center">
        <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
          <Link to="/my">{lang === "ar" ? "متابعة حجوزاتي / تقاريري" : "My bookings / reports"}</Link>
        </Button>
      </div>
      <BranchesSection />
      <AboutSection />
      <ServicesSection />
      <ContactSection />
    </SiteLayout>
  );
}
