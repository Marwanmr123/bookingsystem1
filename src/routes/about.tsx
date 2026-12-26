import { createFileRoute } from "@tanstack/react-router";

import { AboutSection, BranchesSection } from "@/components/site/sections";
import { SiteLayout } from "@/components/site/SiteLayout";
import { clinicTitle, loadSiteData, pageHead } from "@/lib/clinic-data";

export const Route = createFileRoute("/about")({
  loader: ({ context }) => loadSiteData(context.queryClient),
  head: ({ loaderData }) =>
    pageHead(
      clinicTitle(loaderData?.settings, "About the doctor"),
      "The doctor's specialty, qualifications, experience and professional background.",
    ),
  component: AboutPage,
});

function AboutPage() {
  return (
    <SiteLayout>
      <AboutSection showPhoto />
      <BranchesSection />
    </SiteLayout>
  );
}
