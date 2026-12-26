import { tr } from "@/lib/admin-i18n";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { ReportsList } from "@/components/admin/appointment-dialogs";
import { AppointmentsTable } from "@/components/admin/AppointmentsTable";
import { PatientActions } from "@/components/admin/tools";
import { PageHeader } from "@/components/admin/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { ADMIN_REFRESH_MS } from "@/lib/admin-data";
import { formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/patients/$id")({
  component: PatientProfilePage,
});

function PatientProfilePage() {
  const { id } = Route.useParams();
  const navigate = Route.useNavigate();

  const patient = useQuery({
    queryKey: ["admin", "patients", "profile", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("patients").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const appointments = useQuery({
    queryKey: ["admin", "appointments", "patient", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("*")
        .eq("patient_id", id)
        .order("appt_date", { ascending: false })
        .order("appt_time", { ascending: false });
      if (error) throw error;
      return data;
    },
    refetchInterval: ADMIN_REFRESH_MS,
  });

  const back = (
    <Link to="/admin/patients" className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-primary">
      <ArrowLeft className="size-4" />{tr("All patients")}{" "}</Link>
  );

  if (patient.isPending) return <p className="text-sm text-muted-foreground">{tr("Loading…")}</p>;
  if (patient.isError || !patient.data)
    return (
      <div>
        {back}
        <p className="rounded-xl bg-card p-6 text-sm text-muted-foreground">{tr("This patient could not be found.")}</p>
      </div>
    );

  const p = patient.data;

  return (
    <div>
      {back}
      <PageHeader title={p.name} description={tr("Patient profile: details, booking history and medical reports.")}>
        <PatientActions patient={p} onDeleted={() => void navigate({ to: "/admin/patients" })} />
      </PageHeader>

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-base font-semibold text-foreground">{tr("Latest recorded information")}</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-5">
          {[
            [tr("Name"), p.name],
            [tr("Phone"), p.phone],
            [tr("Age"), p.age != null ? String(p.age) : "–"],
            [tr("Gender"), p.gender ? tr(p.gender === "male" ? "Male" : "Female") : "–"],
            [tr("First booked"), formatDateTime(p.created_at)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="mt-0.5 font-semibold text-foreground capitalize">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">{tr("Each appointment below keeps the details the patient entered at the time of that booking.")}{" "}</p>
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-base font-semibold text-foreground">{tr("Booking history")}</h2>
        {appointments.isPending ? (
          <p className="text-sm text-muted-foreground">{tr("Loading…")}</p>
        ) : appointments.isError ? (
          <p className="text-sm text-destructive">{tr("Could not load the appointments.")}</p>
        ) : (
          <AppointmentsTable appointments={appointments.data} emptyText={tr("No appointments yet.")} />
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 text-base font-semibold text-foreground">{tr("Medical reports")}</h2>
        <ReportsList patientId={id} />
      </section>
    </div>
  );
}
