import { z } from "zod";
import type { MemberStatus } from "./club-rules";
import { memberDetailsFields, requireMemberDetails } from "./member-details";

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
/** Email and password, plus the details that members can edit later on My Profile. */
export const registerSchema = memberDetailsFields
  .extend({ email, password: newPassword })
  .superRefine(requireMemberDetails);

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
