import { createFileRoute } from "@tanstack/react-router";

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
  return (
    <SiteLayout>
      <Hero />
      <AboutSection />
      <ServicesSection />
      <BranchesSection />
      <ContactSection />
    </SiteLayout>
  );
}
