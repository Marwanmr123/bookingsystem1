import { queryOptions, type QueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type SiteSettings = Tables<"site_settings">;
export type Service = Tables<"services">;
export type Branch = Tables<"branches">;

export const settingsQuery = queryOptions({
  queryKey: ["site", "settings"],
  queryFn: async (): Promise<SiteSettings | null> => {
    const { data, error } = await supabase.from("site_settings").select("*").maybeSingle();
    if (error) throw error;
    return data;
  },
  staleTime: 30_000,
});

export const servicesQuery = queryOptions({
  queryKey: ["site", "services"],
  queryFn: async (): Promise<Service[]> => {
    const { data, error } = await supabase
      .from("services")
      .select("*")
      .order("sort_order")
      .order("id");
    if (error) throw error;
    return data;
  },
  staleTime: 30_000,
});

export const branchesQuery = queryOptions({
  queryKey: ["site", "branches"],
  queryFn: async (): Promise<Branch[]> => {
    const { data, error } = await supabase
      .from("branches")
      .select("*")
      .order("sort_order")
      .order("id");
    if (error) throw error;
    return data;
  },
  staleTime: 30_000,
});

export async function loadSiteData(queryClient: QueryClient) {
  const [settings] = await Promise.all([
    queryClient.ensureQueryData(settingsQuery),
    queryClient.ensureQueryData(servicesQuery),
    queryClient.ensureQueryData(branchesQuery),
  ]);
  return { settings };
}

export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}

export function clinicTitle(settings: SiteSettings | null | undefined, page: string): string {
  const name = settings?.doctor_name_en.trim();
  return name ? `${page} | ${name}` : `${page} | Clinic`;
}
