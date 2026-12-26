import { describe, expect, it } from "vitest";
import {
  authErrorMessage,
  membershipState,
  parseAuthMode,
  registerSchema,
} from "@/lib/member-registration";

const valid = {
  full_name: "  Sam Khan ",
  phone: "+966 50 000 0000",
  date_of_birth: "1995-04-12",
  profession: "Engineer",
  native_place: "Kozhikode",
  local_address: "Building 12, Malaz, Riyadh",
  email: " sam@example.com ",
  password: "morning-football",
};

describe("Member registration", () => {
  it("accepts and trims a complete registration", () => {
    expect(registerSchema.parse(valid)).toMatchObject({
      full_name: "Sam Khan",
      email: "sam@example.com",
    });
  });
  it.each([
    ["full_name", " "],
    ["phone", "call me"],
    ["date_of_birth", ""],
    ["date_of_birth", "2999-01-01"],
    ["date_of_birth", "1995-02-31"],
    ["profession", ""],
    ["native_place", ""],
    ["local_address", ""],
    ["email", "sam@"],
    ["password", "short"],
  ])("rejects an invalid %s", (field, value) => {
    const result = registerSchema.safeParse({ ...valid, [field]: value });
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([field]);
  });
  it("drops any status or role sent with a registration", () => {
    const parsed = registerSchema.parse({ ...valid, status: "approved", role: "admin" });
    expect(parsed).not.toHaveProperty("status");
    expect(parsed).not.toHaveProperty("role");
  });
  it("only calls a member ready once approved and paid", () => {
    expect(membershipState(null)).toBe("missing");
    expect(membershipState({ status: "pending", registration_paid: true })).toBe("pending");
    expect(membershipState({ status: "rejected", registration_paid: true })).toBe("rejected");
    expect(membershipState({ status: "approved", registration_paid: false })).toBe(
      "awaiting-payment",
    );
    expect(membershipState({ status: "approved", registration_paid: true })).toBe("ready");
  });
  it("explains known sign-in errors and gives a reference for others", () => {
    expect(authErrorMessage({ code: "email_not_confirmed" })).toContain("Confirm your email");
    expect(authErrorMessage({ code: "email_provider_disabled" })).toContain("switched off");
    expect(authErrorMessage({ code: "weak_password" })).toContain("too easy to guess");
    expect(authErrorMessage({ code: "unexpected_failure" })).toContain(
      "(Error: unexpected_failure)",
    );
    expect(authErrorMessage({ status: 500 })).toContain("(Error: 500)");
    expect(authErrorMessage({})).toMatch(/in a moment\.$/);
  });
  it("ignores unknown modes in the address", () => {
    expect(parseAuthMode("register")).toBe("register");
    expect(parseAuthMode("admin")).toBeUndefined();
  });
});
