import { z } from "zod";
import type { MemberStatus } from "./club-rules";
import { BLOOD_GROUPS, emergencyContactError, PHONE_PATTERN } from "./emergency-details";

const email = z.string().trim().pipe(z.email("Enter a valid email address."));
const newPassword = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ password: newPassword });
const registerFields = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Enter your full name.")
    .max(80, "Use 80 characters or fewer."),
  phone: z.string().trim().regex(PHONE_PATTERN, "Enter a valid phone number."),
  date_of_birth: z.iso
    .date({ error: "Enter your date of birth.", abort: true })
    .refine(
      (date) => date >= "1900-01-01" && date < new Date().toISOString().slice(0, 10),
      "Enter a date of birth in the past.",
    ),
  profession: z
    .string()
    .trim()
    .min(2, "Enter your profession.")
    .max(80, "Use 80 characters or fewer."),
  native_place: z
    .string()
    .trim()
    .min(2, "Enter your native place.")
    .max(80, "Use 80 characters or fewer."),
  local_address: z
    .string()
    .trim()
    .min(5, "Enter your local address.")
    .max(200, "Use 200 characters or fewer."),
  blood_group: z.enum(["", ...BLOOD_GROUPS]),
  emergency_contact_phone: z.string().trim(),
  emergency_contact_relation: z.string().trim().max(40, "Use 40 characters or fewer."),
  email,
  password: newPassword,
});
export const registerSchema = registerFields.superRefine((values, context) => {
  const error = emergencyContactError(
    values.emergency_contact_phone,
    values.emergency_contact_relation,
  );
  if (error)
    context.addIssue({
      code: "custom",
      path: [`emergency_contact_${error.field}`],
      message: error.message,
    });
});

export type SignInValues = z.infer<typeof signInSchema>;
export type ForgotValues = z.infer<typeof forgotSchema>;
export type ResetValues = z.infer<typeof resetSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;

export const AUTH_MODES = ["sign-in", "register", "forgot", "reset"] as const;
export type AuthMode = (typeof AUTH_MODES)[number];
export function parseAuthMode(value: unknown): AuthMode | undefined {
  return AUTH_MODES.find((mode) => mode === value);
}

const AUTH_ERRORS: Record<string, string> = {
  invalid_credentials: "That email and password don’t match. Please try again.",
  email_not_confirmed: "Confirm your email first. Open the link we sent you, then sign in.",
  user_already_exists: "This email already has an account. Sign in instead.",
  email_exists: "This email already has an account. Sign in instead.",
  weak_password: "That password is too easy to guess. Please choose a stronger one.",
  same_password: "Choose a password you haven’t used here before.",
  signup_disabled: "Registration is closed right now. Please contact a club admin.",
  email_provider_disabled:
    "Registration and sign-in by email are switched off right now. Please contact a club admin.",
  email_address_invalid: "That email address can’t be used. Please check it or try another.",
  email_address_not_authorized:
    "We can’t send email to that address yet. Please contact a club admin.",
  over_email_send_rate_limit: "Too many emails were requested. Please wait a few minutes.",
  over_request_rate_limit: "Too many attempts. Please wait a few minutes.",
};
export function authErrorMessage(error: {
  code?: string | undefined;
  status?: number | undefined;
}) {
  const known = AUTH_ERRORS[error.code ?? ""];
  if (known) return known;
  // The reference lets a member report which failure they hit.
  const reference = error.code ?? error.status;
  return `Something went wrong. Please try again in a moment.${reference ? ` (Error: ${reference})` : ""}`;
}

export type MembershipState = "missing" | "pending" | "ready" | "rejected";
export function membershipState(member: { status: MemberStatus } | null): MembershipState {
  if (!member) return "missing";
  return member.status === "approved" ? "ready" : member.status;
}
