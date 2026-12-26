import { tr, adminLang } from "@/lib/admin-i18n";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { SlotPicker } from "@/components/SlotPicker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { friendlyError, useBranches } from "@/lib/admin-data";
import { validatePatient } from "@/lib/booking-validation";
import { errorMessage } from "@/lib/format";

const FIELD = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

function AddDialog({ booking }: { booking: boolean }) {
  const queryClient = useQueryClient();
  const { branches } = useBranches();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", age: "", gender: "male" });
  const [branchId, setBranchId] = useState("");
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const title = booking ? tr("Add booking") : tr("Add patient");

  const save = useMutation({
    mutationFn: async () => {
      const result = validatePatient(form);
      if (!result.ok) throw new Error(tr("Check the name, Egyptian mobile number (11 digits) and age."));
      const p = result.value;
      if (booking) {
        const { error } = await supabase.rpc("book_appointment", {
          p_branch: branchId, p_date: date!, p_time: time!,
          p_name: p.name, p_phone: p.phone, p_age: p.age, p_gender: p.gender,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.from("patients").insert(p);
        if (error?.code === "23505") throw new Error("A patient with this phone number already exists.");
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(booking ? tr("Booking added") : tr("Patient added"));
      setForm({ name: "", phone: "", age: "", gender: "male" });
      setDate(null);
      setTime(null);
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      void queryClient.invalidateQueries({ queryKey: ["availability"] });
    },
    onError: (error) => toast.error(friendlyError(errorMessage(error))),
  });

  const input = (key: "name" | "phone" | "age", label: string) => (
    <Input aria-label={label} placeholder={label} value={form[key]}
      onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))} />
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>{title}</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {input("name", tr("Full name"))}
        {input("phone", tr("Mobile (01xxxxxxxxx)"))}
        {input("age", tr("Age"))}
        <select aria-label={tr("Gender")} className={FIELD} value={form.gender}
          onChange={(e) => setForm((prev) => ({ ...prev, gender: e.target.value }))}>
          <option value="male">{tr("Male")}</option>
          <option value="female">{tr("Female")}</option>
        </select>
        {booking && (
          <>
            <select aria-label={tr("Branch")} className={FIELD} value={branchId}
              onChange={(e) => { setBranchId(e.target.value); setDate(null); setTime(null); }}>
              <option value="">{tr("Choose a branch")}</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{adminLang() === "ar" ? b.name_ar : b.name_en}</option>)}
            </select>
            {branchId && (
              <SlotPicker branchId={branchId} date={date} time={time} lang={adminLang()}
                onDateChange={(next) => { setDate(next); setTime(null); }} onTimeChange={setTime}
                labels={{ chooseDate: tr("Choose a day"), chooseTime: tr("Choose a time"), noDates: tr("No available days"),
                  noSlots: tr("No available times"), pickDateFirst: tr("Pick a day first"), loading: tr("Loading…") }} />
            )}
          </>
        )}
        <Button disabled={save.isPending || (booking && (!date || !time))} onClick={() => save.mutate()}>
          {save.isPending ? tr("Saving…") : title}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export const AddBookingButton = () => <AddDialog booking />;
export const AddPatientButton = () => <AddDialog booking={false} />;
