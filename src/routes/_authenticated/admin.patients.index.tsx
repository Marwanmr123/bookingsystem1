import { tr } from "@/lib/admin-i18n";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";

import { AddPatientButton } from "@/components/admin/add-dialogs";
import { PatientActions } from "@/components/admin/tools";
import { PageHeader } from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { ADMIN_REFRESH_MS, cleanSearch } from "@/lib/admin-data";
import { formatDateTime } from "@/lib/format";

interface PatientSearch {
  q?: string;
  show?: number;
}

const PAGE_SIZE = 50;

export const Route = createFileRoute("/_authenticated/admin/patients/")({
  validateSearch: (search: Record<string, unknown>): PatientSearch => {
    const out: PatientSearch = {};
    const q = search["q"];
    if (typeof q === "string" && q) out.q = q;
    else if (typeof q === "number") out.q = String(q);
    const show = Number(search["show"]);
    if (Number.isInteger(show) && show > PAGE_SIZE) out.show = show;
    return out;
  },
  component: PatientsPage,
});

function PatientsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [term, setTerm] = useState(search.q ?? "");
  const [oldestFirst, setOldestFirst] = useState(false);
  const q = cleanSearch(search.q ?? "");
  const show = Math.min(search.show ?? PAGE_SIZE, 1000);

  const patients = useQuery({
    queryKey: ["admin", "patients", "list", q, show, oldestFirst],
    queryFn: async () => {
      let query = supabase.from("patients").select("*", { count: "exact" });
      if (q) query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%`);
      const { data, error, count } = await query
        .order("created_at", { ascending: oldestFirst })
        .order("id")
        .range(0, show - 1);
      if (error) throw error;
      return { rows: data, total: count ?? data.length };
    },
    refetchInterval: ADMIN_REFRESH_MS,
  });

  return (
    <div>
      <PageHeader
        title={tr("Patients")}
        description={tr("Everyone who has booked. A patient is recognised by phone number, so repeat visits stay in one profile.")}
      >
        <AddPatientButton />
      </PageHeader>
      <Button variant="outline" size="sm" className="mb-3" onClick={() => setOldestFirst((value) => !value)}>
        {tr(oldestFirst ? "Oldest first" : "Newest first")} ⇅
      </Button>
      <div className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label={tr("Search patients")}
          className="bg-card ps-9"
          placeholder={tr("Search by name or phone")}
          value={term}
          onChange={(event) => {
            const value = event.target.value;
            setTerm(value);
            void navigate({ to: ".", replace: true, search: value.trim() ? { q: value.trim() } : {} });
          }}
        />
      </div>

      {patients.isPending ? (
        <p className="text-sm text-muted-foreground">{tr("Loading…")}</p>
      ) : patients.isError ? (
        <p className="rounded-xl bg-destructive-soft p-4 text-sm text-destructive">{tr("Could not load the patients.")}</p>
      ) : patients.data.rows.length === 0 ? (
        <p className="rounded-xl bg-card p-6 text-center text-sm text-muted-foreground">{tr("No patients found.")}</p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tr("Name")}</TableHead>
                  <TableHead>{tr("Phone")}</TableHead>
                  <TableHead>{tr("Age")}</TableHead>
                  <TableHead>{tr("Gender")}</TableHead>
                  <TableHead>{tr("Registered on")}</TableHead>
                  <TableHead>{tr("Actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patients.data.rows.map((patient) => (
                  <TableRow key={patient.id}>
                    <TableCell className="font-medium whitespace-nowrap">
                      <Link
                        to="/admin/patients/$id"
                        params={{ id: patient.id }}
                        className="text-primary underline-offset-4 hover:underline"
                      >
                        {patient.name}
                      </Link>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{patient.phone}</TableCell>
                    <TableCell>{patient.age ?? "–"}</TableCell>
                    <TableCell>{patient.gender ? tr(patient.gender === "male" ? "Male" : "Female") : "–"}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateTime(patient.created_at)}</TableCell>
                    <TableCell><PatientActions patient={patient} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span>{tr("Showing")}{" "}{patients.data.rows.length}{" "}{tr("of")}{" "}{patients.data.total}
            </span>
            {patients.data.rows.length < patients.data.total && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  void navigate({
                    to: ".",
                    replace: true,
                    search: (prev) => ({ ...prev, show: show + PAGE_SIZE }),
                  })
                }
              >{tr("Show more")}{" "}</Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
