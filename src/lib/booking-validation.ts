export type PatientField = "name" | "phone" | "age" | "gender";
export type PatientErrors = Partial<Record<PatientField, "required" | "invalid">>;

export interface PatientInput {
  name: string;
  phone: string;
  age: string;
  gender: string;
}

export interface PatientDetails {
  name: string;
  phone: string;
  age: number;
  gender: "male" | "female";
}

/**
 * The phone number is what identifies a returning patient, so the same number
 * written in different ways must give the same result. Mirrors normalize_phone in the database.
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0020") && digits.length === 14) return `0${digits.slice(4)}`;
  if (digits.startsWith("20") && digits.length === 12) return `0${digits.slice(2)}`;
  return digits;
}

export function validatePatient(
  input: PatientInput,
): { ok: true; value: PatientDetails } | { ok: false; errors: PatientErrors } {
  const errors: PatientErrors = {};
  const name = input.name.trim();
  if (!name) errors.name = "required";
  else if (name.length < 2 || name.length > 100) errors.name = "invalid";

  const phone = normalizePhone(input.phone);
  if (!input.phone.trim()) errors.phone = "required";
  else if (phone.length < 8 || phone.length > 15) errors.phone = "invalid";

  const ageText = input.age.trim();
  const age = Number(ageText);
  if (!ageText) errors.age = "required";
  else if (!/^\d+$/.test(ageText) || age > 120) errors.age = "invalid";

  const gender = input.gender;
  if (gender !== "male" && gender !== "female") {
    errors.gender = "required";
    return { ok: false, errors };
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, phone, age, gender } };
}
