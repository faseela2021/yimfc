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
  position: "Forward",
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
    ["position", "Referee"],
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
  it("explains known sign-in errors and hides unknown ones", () => {
    expect(authErrorMessage({ code: "email_not_confirmed" })).toContain("Confirm your email");
    expect(authErrorMessage({ code: "unexpected_failure" })).toContain("Something went wrong");
  });
  it("ignores unknown modes in the address", () => {
    expect(parseAuthMode("register")).toBe("register");
    expect(parseAuthMode("admin")).toBeUndefined();
  });
});
