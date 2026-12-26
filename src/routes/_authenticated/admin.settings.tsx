import { adminLang, tr } from "@/lib/admin-i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError } from "@/lib/admin-data";
import { branchesQuery, servicesQuery, settingsQuery, type Branch, type Service, type SiteSettings } from "@/lib/clinic-data";
import { errorMessage } from "@/lib/format";
import { SERVICE_ICON_NAMES, serviceIcon } from "@/lib/service-icons";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  component: SettingsPage,
});

function Field({ label, htmlFor, children, wide }: { label: string; htmlFor: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <Label htmlFor={htmlFor}>{label}</Label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function useSaved() {
  const queryClient = useQueryClient();
  return (message: string) => {
    toast.success(message);
    void queryClient.invalidateQueries({ queryKey: ["site"] });
  };
}

function SettingsPage() {
  const settings = useQuery(settingsQuery);
  const services = useQuery(servicesQuery);
  const branches = useQuery(branchesQuery);

  return (
    <div>
      <PageHeader
        title={tr("Settings")}
        description={tr("Everything patients see on the website. Changes appear on the site as soon as you save.")}
      />
      <Tabs defaultValue="doctor">
        <TabsList>
          <TabsTrigger value="doctor">{tr("Doctor")}</TabsTrigger>
          <TabsTrigger value="contact">{tr("Contact")}</TabsTrigger>
          <TabsTrigger value="services">{tr("Services")}</TabsTrigger>
          <TabsTrigger value="branches">{tr("Branches")}</TabsTrigger>
        </TabsList>
        <TabsContent value="doctor" className="mt-4">
          {settings.data ? (
            <DoctorForm key={settings.data.updated_at} settings={settings.data} />
          ) : (
            <p className="text-sm text-muted-foreground">{tr("Loading…")}</p>
          )}
        </TabsContent>
        <TabsContent value="contact" className="mt-4">
          {settings.data ? (
            <ContactForm key={settings.data.updated_at} settings={settings.data} />
          ) : (
            <p className="text-sm text-muted-foreground">{tr("Loading…")}</p>
          )}
        </TabsContent>
        <TabsContent value="services" className="mt-4">
          <ServicesEditor services={services.data ?? []} />
        </TabsContent>
        <TabsContent value="branches" className="mt-4">
          <div className="grid gap-5">
            {(branches.data ?? []).map((branch) => (
              <BranchForm key={branch.id} branch={branch} />
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function useSettingsSave() {
  const saved = useSaved();
  return useMutation({
    mutationFn: async (values: Partial<SiteSettings>) => {
      const { error } = await supabase
        .from("site_settings")
        .update({ ...values, updated_at: new Date().toISOString() })
        .eq("id", true);
      if (error) throw error;
    },
    onSuccess: () => saved(tr("Saved. The website is updated.")),
    onError: (error) => toast.error(friendlyError(errorMessage(error))),
  });
}

function DoctorForm({ settings }: { settings: SiteSettings }) {
  const save = useSettingsSave();
  const [form, setForm] = useState({
    doctor_name_en: settings.doctor_name_en,
    doctor_name_ar: settings.doctor_name_ar,
    specialty_en: settings.specialty_en,
    specialty_ar: settings.specialty_ar,
    intro_en: settings.intro_en,
    intro_ar: settings.intro_ar,
    bio_en: settings.bio_en,
    bio_ar: settings.bio_ar,
    qualifications_en: settings.qualifications_en,
    qualifications_ar: settings.qualifications_ar,
    years_experience: settings.years_experience != null ? String(settings.years_experience) : "",
    profile_image_url: settings.profile_image_url ?? "",
  });
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  return (
    <form
      className="rounded-2xl border border-border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        const years = form.years_experience.trim();
        save.mutate({
          ...form,
          years_experience: years && Number.isInteger(Number(years)) ? Number(years) : null,
          profile_image_url: form.profile_image_url.trim() || null,
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tr("Doctor's name (English)")} htmlFor="doctor-name-en">
          <Input id="doctor-name-en" value={form.doctor_name_en} onChange={set("doctor_name_en")} />
        </Field>
        <Field label={tr("Doctor's name (Arabic)")} htmlFor="doctor-name-ar">
          <Input id="doctor-name-ar" dir="rtl" value={form.doctor_name_ar} onChange={set("doctor_name_ar")} />
        </Field>
        <Field label={tr("Specialty (English)")} htmlFor="specialty-en">
          <Input id="specialty-en" value={form.specialty_en} onChange={set("specialty_en")} />
        </Field>
        <Field label={tr("Specialty (Arabic)")} htmlFor="specialty-ar">
          <Input id="specialty-ar" dir="rtl" value={form.specialty_ar} onChange={set("specialty_ar")} />
        </Field>
        <Field label={tr("Short introduction (English)")} htmlFor="intro-en">
          <Textarea id="intro-en" value={form.intro_en} onChange={set("intro_en")} />
        </Field>
        <Field label={tr("Short introduction (Arabic)")} htmlFor="intro-ar">
          <Textarea id="intro-ar" dir="rtl" value={form.intro_ar} onChange={set("intro_ar")} />
        </Field>
        <Field label={tr("Biography (English)")} htmlFor="bio-en">
          <Textarea id="bio-en" className="min-h-32" value={form.bio_en} onChange={set("bio_en")} />
        </Field>
        <Field label={tr("Biography (Arabic)")} htmlFor="bio-ar">
          <Textarea id="bio-ar" dir="rtl" className="min-h-32" value={form.bio_ar} onChange={set("bio_ar")} />
        </Field>
        <Field label={tr("Qualifications (English, one per line)")} htmlFor="qualifications-en">
          <Textarea id="qualifications-en" className="min-h-28" value={form.qualifications_en} onChange={set("qualifications_en")} />
        </Field>
        <Field label={tr("Qualifications (Arabic, one per line)")} htmlFor="qualifications-ar">
          <Textarea id="qualifications-ar" dir="rtl" className="min-h-28" value={form.qualifications_ar} onChange={set("qualifications_ar")} />
        </Field>
        <Field label={tr("Years of experience")} htmlFor="years-experience">
          <Input id="years-experience" type="number" min={0} max={80} value={form.years_experience} onChange={set("years_experience")} />
        </Field>
        <Field label={tr("Profile photo (link to an image)")} htmlFor="profile-image">
          <Input
            id="profile-image"
            type="url"
            placeholder="https://…  Leave empty to keep the placeholder photo"
            value={form.profile_image_url}
            onChange={set("profile_image_url")}
          />
        </Field>
      </div>
      <Button type="submit" className="mt-5" disabled={save.isPending}>
        {save.isPending ? tr("Saving…") : tr("Save doctor details")}
      </Button>
    </form>
  );
}

function ContactForm({ settings }: { settings: SiteSettings }) {
  const save = useSettingsSave();
  const [form, setForm] = useState({
    phone: settings.phone,
    whatsapp: settings.whatsapp,
    facebook_url: settings.facebook_url,
    instagram_url: settings.instagram_url,
  });
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  return (
    <form
      className="rounded-2xl border border-border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({
          phone: form.phone.trim(),
          whatsapp: form.whatsapp.trim(),
          facebook_url: form.facebook_url.trim(),
          instagram_url: form.instagram_url.trim(),
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tr("Clinic phone number")} htmlFor="clinic-phone">
          <Input id="clinic-phone" type="tel" value={form.phone} onChange={set("phone")} />
        </Field>
        <Field label={tr("WhatsApp number")} htmlFor="clinic-whatsapp">
          <Input id="clinic-whatsapp" type="tel" placeholder="e.g. 01xxxxxxxxx" value={form.whatsapp} onChange={set("whatsapp")} />
        </Field>
        <Field label={tr("Facebook page link")} htmlFor="clinic-facebook">
          <Input id="clinic-facebook" type="url" value={form.facebook_url} onChange={set("facebook_url")} />
        </Field>
        <Field label={tr("Instagram link")} htmlFor="clinic-instagram">
          <Input id="clinic-instagram" type="url" value={form.instagram_url} onChange={set("instagram_url")} />
        </Field>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{tr("The floating WhatsApp button appears on the website once a WhatsApp number is saved.")}{" "}</p>
      <Button type="submit" className="mt-5" disabled={save.isPending}>
        {save.isPending ? tr("Saving…") : tr("Save contact details")}
      </Button>
    </form>
  );
}

interface ServiceDraft {
  id: string | null;
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  icon: string;
  sort_order: number;
}

function ServicesEditor({ services }: { services: Service[] }) {
  const saved = useSaved();
  const [draft, setDraft] = useState<ServiceDraft | null>(null);

  const save = useMutation({
    mutationFn: async (value: ServiceDraft) => {
      const { id, ...row } = value;
      const { error } = id
        ? await supabase.from("services").update(row).eq("id", id)
        : await supabase.from("services").insert(row);
      if (error) throw error;
    },
    onSuccess: () => {
      setDraft(null);
      saved(tr("Service saved. The website is updated."));
    },
    onError: (error) => toast.error(friendlyError(errorMessage(error))),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("services").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => saved(tr("Service removed")),
    onError: (error) => toast.error(friendlyError(errorMessage(error))),
  });

  const nextOrder = services.reduce((max, service) => Math.max(max, service.sort_order), 0) + 1;

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-3 flex justify-end">
        <Button
          onClick={() =>
            setDraft({
              id: null,
              name_en: "",
              name_ar: "",
              description_en: "",
              description_ar: "",
              icon: "stethoscope",
              sort_order: nextOrder,
            })
          }
        >
          <Plus />{tr("Add service")}{" "}</Button>
      </div>
      {services.length === 0 ? (
        <p className="text-sm text-muted-foreground">{tr("No services yet.")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {services.map((service) => {
            const Icon = serviceIcon(service.icon);
            return (
              <li key={service.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3">
                <span className="grid size-9 place-items-center rounded-lg bg-accent text-primary">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 text-sm">
                  <p className="truncate font-semibold text-foreground">
                    {service.name_en} · <span dir="rtl">{service.name_ar}</span>
                  </p>
                  <p className="truncate text-muted-foreground">{service.description_en}</p>
                </div>
                <div className="flex gap-1">
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Edit ${service.name_en}`}
                    onClick={() =>
                      setDraft({
                        id: service.id,
                        name_en: service.name_en,
                        name_ar: service.name_ar,
                        description_en: service.description_en,
                        description_ar: service.description_ar,
                        icon: service.icon,
                        sort_order: service.sort_order,
                      })
                    }
                  >
                    <Pencil />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Remove ${service.name_en}`}
                    onClick={() => remove.mutate(service.id)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {draft && (
        <Dialog open onOpenChange={(open) => !open && setDraft(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{draft.id ? tr("Edit service") : tr("Add service")}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={tr("Name (English)")} htmlFor="service-name-en">
                <Input id="service-name-en" value={draft.name_en} onChange={(event) => setDraft({ ...draft, name_en: event.target.value })} />
              </Field>
              <Field label={tr("Name (Arabic)")} htmlFor="service-name-ar">
                <Input id="service-name-ar" dir="rtl" value={draft.name_ar} onChange={(event) => setDraft({ ...draft, name_ar: event.target.value })} />
              </Field>
              <Field label={tr("Description (English)")} htmlFor="service-description-en">
                <Textarea id="service-description-en" value={draft.description_en} onChange={(event) => setDraft({ ...draft, description_en: event.target.value })} />
              </Field>
              <Field label={tr("Description (Arabic)")} htmlFor="service-description-ar">
                <Textarea id="service-description-ar" dir="rtl" value={draft.description_ar} onChange={(event) => setDraft({ ...draft, description_ar: event.target.value })} />
              </Field>
              <div>
                <Label>{tr("Icon")}</Label>
                <Select value={draft.icon} onValueChange={(value) => setDraft({ ...draft, icon: value })}>
                  <SelectTrigger className="mt-1.5 w-full" aria-label={tr("Icon")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SERVICE_ICON_NAMES.map((name) => {
                      const Icon = serviceIcon(name);
                      return (
                        <SelectItem key={name} value={name}>
                          <span className="flex items-center gap-2 capitalize">
                            <Icon className="size-4" />
                            {name.replace("-", " ")}
                          </span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <Field label={tr("Position in the list")} htmlFor="service-order">
                <Input
                  id="service-order"
                  type="number"
                  value={draft.sort_order}
                  onChange={(event) => setDraft({ ...draft, sort_order: Number(event.target.value) || 0 })}
                />
              </Field>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDraft(null)}>{tr("Cancel")}{" "}</Button>
              <Button
                disabled={save.isPending || !draft.name_en.trim() || !draft.name_ar.trim()}
                onClick={() => save.mutate(draft)}
              >
                {save.isPending ? tr("Saving…") : tr("Save service")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function BranchForm({ branch }: { branch: Branch }) {
  const saved = useSaved();
  const [form, setForm] = useState({
    name_en: branch.name_en,
    name_ar: branch.name_ar,
    address_en: branch.address_en,
    address_ar: branch.address_ar,
    maps_url: branch.maps_url,
    image_url: branch.image_url ?? "",
    phone: branch.phone,
  });
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
  const idFor = (name: string) => `${branch.slug}-${name}`;

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("branches")
        .update({ ...form, image_url: form.image_url.trim() || null })
        .eq("id", branch.id);
      if (error) throw error;
    },
    onSuccess: () => saved(tr("Branch saved. The website is updated.")),
    onError: (error) => toast.error(friendlyError(errorMessage(error))),
  });

  return (
    <form
      className="rounded-2xl border border-border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <h2 className="text-base font-semibold text-foreground">{adminLang() === "ar" ? branch.name_ar : branch.name_en}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label={tr("Branch name (English)")} htmlFor={idFor("name-en")}>
          <Input id={idFor("name-en")} required value={form.name_en} onChange={set("name_en")} />
        </Field>
        <Field label={tr("Branch name (Arabic)")} htmlFor={idFor("name-ar")}>
          <Input id={idFor("name-ar")} required dir="rtl" value={form.name_ar} onChange={set("name_ar")} />
        </Field>
        <Field label={tr("Full address (English)")} htmlFor={idFor("address-en")}>
          <Textarea id={idFor("address-en")} value={form.address_en} onChange={set("address_en")} />
        </Field>
        <Field label={tr("Full address (Arabic)")} htmlFor={idFor("address-ar")}>
          <Textarea id={idFor("address-ar")} dir="rtl" value={form.address_ar} onChange={set("address_ar")} />
        </Field>
        <Field label={tr("Google Maps link")} htmlFor={idFor("maps")}>
          <Input id={idFor("maps")} type="url" value={form.maps_url} onChange={set("maps_url")} />
        </Field>
        <Field label={tr("Branch phone (optional)")} htmlFor={idFor("phone")}>
          <Input id={idFor("phone")} type="tel" value={form.phone} onChange={set("phone")} />
        </Field>
        <Field label={tr("Branch photo (max 5 MB)")} htmlFor={idFor("image")} wide>
          <Input id={idFor("image")} type="file" accept="image/jpeg,image/png,image/webp"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const path = `${branch.id}-${Date.now()}.${file.name.split(".").pop()}`;
              const { error } = await supabase.storage.from("branch-images").upload(path, file);
              if (error) return void toast.error(error.message);
              const url = supabase.storage.from("branch-images").getPublicUrl(path).data.publicUrl;
              setForm((prev) => ({ ...prev, image_url: url }));
              toast.success(tr("Photo uploaded. Press Save branch."));
            }} />
          {form.image_url && <img src={form.image_url} alt="" className="mt-2 h-24 rounded-lg object-cover" />}
        </Field>
      </div>
      <Button type="submit" className="mt-5" disabled={save.isPending}>
        {save.isPending ? tr("Saving…") : tr("Save branch")}
      </Button>
    </form>
  );
}
