import { createFileRoute } from "@tanstack/react-router";

import { BranchesSection, ContactSection } from "@/components/site/sections";
import { SiteLayout } from "@/components/site/SiteLayout";
import { clinicTitle, loadSiteData, pageHead } from "@/lib/clinic-data";

export const Route = createFileRoute("/contact")({
  loader: ({ context }) => loadSiteData(context.queryClient),
  head: ({ loaderData }) =>
    pageHead(
      clinicTitle(loaderData?.settings, "Contact and locations"),
      "Phone, WhatsApp and the addresses of the Gesr El Suez, Nasr City and Maadi clinic branches.",
    ),
  component: ContactPage,
});

function ContactPage() {
  return (
    <SiteLayout>
      <ContactSection />
      <BranchesSection />
    </SiteLayout>
  );
}
