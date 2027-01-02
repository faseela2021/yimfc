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
  profession_other: "",
  hometown_district: "Kozhikode",
  hometown_taluk: "Vatakara",
  hometown_local_body: "Nadapuram Panchayat",
  hometown_post_office: "Nadapuram, 673504",
  native_place: "",
  hometown_contact_phone: "+91 98000 00000",
  hometown_contact_relation: "Father",
  local_address: "Building 12, Malaz, Riyadh",
  blood_group: "O+",
  emergency_contact_phone: "+966 50 000 0001",
  emergency_contact_relation: "Brother",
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
    ["hometown_district", ""],
    ["hometown_district", "Chennai"],
    ["hometown_taluk", ""],
    ["hometown_local_body", ""],
    ["hometown_post_office", ""],
    ["hometown_contact_phone", ""],
    ["hometown_contact_relation", ""],
    ["local_address", ""],
    ["blood_group", "C+"],
    ["emergency_contact_phone", ""],
    ["emergency_contact_phone", "my brother"],
    ["emergency_contact_relation", ""],
    ["email", "sam@"],
    ["password", "short"],
  ])("rejects an invalid %s", (field, value) => {
    const result = registerSchema.safeParse({ ...valid, [field]: value });
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([field]);
  });
  it("lets a member leave the emergency details empty", () => {
    const empty = { blood_group: "", emergency_contact_phone: "", emergency_contact_relation: "" };
    expect(registerSchema.safeParse({ ...valid, ...empty }).success).toBe(true);
  });
  it("drops any status or role sent with a registration", () => {
    const parsed = registerSchema.parse({ ...valid, status: "approved", role: "admin" });
    expect(parsed).not.toHaveProperty("status");
    expect(parsed).not.toHaveProperty("role");
  });
  it("only calls a member ready once approved", () => {
    expect(membershipState(null)).toBe("missing");
    expect(membershipState({ status: "pending" })).toBe("pending");
    expect(membershipState({ status: "rejected" })).toBe("rejected");
    expect(membershipState({ status: "approved" })).toBe("ready");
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
