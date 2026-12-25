import { describe, expect, it } from "vitest";

import { normalizePhone, validatePatient } from "@/lib/booking-validation";

describe("patient matching by phone number", () => {
  it("treats the same number written in different ways as one patient", () => {
    expect(normalizePhone("010 1234 5678")).toBe("01012345678");
    expect(normalizePhone("+20 101 234 5678")).toBe("01012345678");
    expect(normalizePhone("0020-101-234-5678")).toBe("01012345678");
  });
});

describe("booking details", () => {
  const valid = { name: "Mohamed Ahmed", phone: "01012345678", age: "25", gender: "male" };

  it("accepts a complete form", () => {
    expect(validatePatient(valid)).toEqual({
      ok: true,
      value: { name: "Mohamed Ahmed", phone: "01012345678", age: 25, gender: "male" },
    });
  });

  it("requires name, phone, age and gender", () => {
    const result = validatePatient({ name: " ", phone: "", age: "", gender: "" });
    expect(result).toEqual({
      ok: false,
      errors: { name: "required", phone: "required", age: "required", gender: "required" },
    });
  });

  it("rejects a phone number that is too short and an impossible age", () => {
    const result = validatePatient({ ...valid, phone: "0101", age: "130" });
    expect(result).toEqual({ ok: false, errors: { phone: "invalid", age: "invalid" } });
  });
});
