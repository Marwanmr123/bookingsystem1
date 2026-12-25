import { createFileRoute } from "@tanstack/react-router";

import { ContactSection, ServicesSection } from "@/components/site/sections";
import { SiteLayout } from "@/components/site/SiteLayout";
import { clinicTitle, loadSiteData, pageHead } from "@/lib/clinic-data";

export const Route = createFileRoute("/services")({
  loader: ({ context }) => loadSiteData(context.queryClient),
  head: ({ loaderData }) =>
    pageHead(
      clinicTitle(loaderData?.settings, "Medical services"),
      "The medical services offered at the clinic, from first consultation to follow-up and medical reports.",
    ),
  component: ServicesPage,
});

function ServicesPage() {
  return (
    <SiteLayout>
      <ServicesSection />
      <ContactSection />
    </SiteLayout>
  );
}
