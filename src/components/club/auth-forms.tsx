import { useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useForm,
  type Control,
  type DefaultValues,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { BLOOD_GROUP_OPTIONS } from "@/lib/emergency-details";
import {
  authErrorMessage,
  forgotSchema,
  registerSchema,
  resetSchema,
  signInSchema,
  type AuthMode,
  type ForgotValues,
  type RegisterValues,
  type ResetValues,
  type SignInValues,
} from "@/lib/member-registration";

type AuthResult = { error: { code?: string | undefined; status?: number | undefined } | null };

function AuthForm<T extends FieldValues>({
  schema,
  defaultValues,
  submitLabel,
  onSubmit,
  children,
}: {
  schema: z.ZodType<T, T>;
  defaultValues: DefaultValues<T>;
  submitLabel: string;
  onSubmit: (values: T) => Promise<AuthResult>;
  children: (control: Control<T>) => ReactNode;
}) {
  const [failure, setFailure] = useState<string>();
  const form = useForm<T>({ resolver: zodResolver(schema), defaultValues });
  const submit = form.handleSubmit(async (values) => {
    setFailure(undefined);
    try {
      const { error } = await onSubmit(values);
      if (error) setFailure(authErrorMessage(error));
    } catch {
      setFailure(authErrorMessage({}));
    }
  });
  return (
    <Form {...form}>
      <form method="post" noValidate onSubmit={submit} className="space-y-5">
        {children(form.control)}
        {failure && (
          <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-xs text-destructive">
            {failure}
          </p>
        )}
        <Button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="h-12 w-full rounded-lg"
        >
          {form.formState.isSubmitting ? "Please wait…" : submitLabel}
        </Button>
      </form>
    </Form>
  );
}

function TextField<T extends FieldValues>({
  control,
  name,
  label,
  type = "text",
  autoComplete,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  type?: "text" | "tel" | "date" | "email" | "password";
  autoComplete: string;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input type={type} autoComplete={autoComplete} className="h-11 bg-card" {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function SignInForm() {
  return (
    <AuthForm<SignInValues>
      schema={signInSchema}
      defaultValues={{ email: "", password: "" }}
      submitLabel="Sign in"
      onSubmit={(values) => supabase.auth.signInWithPassword(values)}
    >
      {(control) => (
        <>
          <TextField
            control={control}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
          />
          <TextField
            control={control}
            name="password"
            label="Password"
            type="password"
            autoComplete="current-password"
          />
        </>
      )}
    </AuthForm>
  );
}

export function RegisterForm({ onEmailSent }: { onEmailSent: (email: string) => void }) {
  return (
    <AuthForm<RegisterValues>
      schema={registerSchema}
      defaultValues={{
        full_name: "",
        phone: "",
        date_of_birth: "",
        profession: "",
        native_place: "",
        local_address: "",
        blood_group: "",
        emergency_contact_phone: "",
        emergency_contact_relation: "",
        email: "",
        password: "",
      }}
      submitLabel="Create my account"
      onSubmit={async ({ email, password, ...profile }) => {
        // The database copies these details into a pending member record. It never reads a
        // status or role from here, because anyone can send whatever they like.
        const result = await supabase.auth.signUp({
          email,
          password,
          options: { data: profile, emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (!result.error && !result.data.session) onEmailSent(email);
        return result;
      }}
    >
      {(control) => (
        <>
          <TextField control={control} name="full_name" label="Full name" autoComplete="name" />
          <TextField control={control} name="phone" label="Phone" type="tel" autoComplete="tel" />
          <TextField
            control={control}
            name="date_of_birth"
            label="Date of birth"
            type="date"
            autoComplete="bday"
          />
          <TextField
            control={control}
            name="profession"
            label="Profession"
            autoComplete="organization-title"
          />
          <TextField
            control={control}
            name="native_place"
            label="Native place (hometown)"
            autoComplete="off"
          />
          <TextField
            control={control}
            name="local_address"
            label="Local address (where you live now)"
            autoComplete="street-address"
          />
          <FormField
            control={control}
            name="blood_group"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Blood group (optional)</FormLabel>
                <FormControl>
                  <select
                    className="h-11 w-full rounded-md border border-input bg-card px-2.5 text-base shadow-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring md:text-sm"
                    {...field}
                  >
                    {BLOOD_GROUP_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <TextField
            control={control}
            name="emergency_contact_phone"
            label="Emergency contact number (optional)"
            type="tel"
            autoComplete="off"
          />
          <TextField
            control={control}
            name="emergency_contact_relation"
            label="Relation with contact (for example, wife or brother)"
            autoComplete="off"
          />
          <p className="text-xs leading-5 text-muted-foreground">
            Only you and the club admins can see your details.
          </p>
          <TextField
            control={control}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
          />
          <TextField
            control={control}
            name="password"
            label="Password (8 or more characters)"
            type="password"
            autoComplete="new-password"
          />
        </>
      )}
    </AuthForm>
  );
}

export function ForgotForm({ onEmailSent }: { onEmailSent: (email: string) => void }) {
  const mode: AuthMode = "reset";
  return (
    <AuthForm<ForgotValues>
      schema={forgotSchema}
      defaultValues={{ email: "" }}
      submitLabel="Send reset link"
      onSubmit={async ({ email }) => {
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth?mode=${mode}`,
        });
        if (!result.error) onEmailSent(email);
        return result;
      }}
    >
      {(control) => (
        <TextField control={control} name="email" label="Email" type="email" autoComplete="email" />
      )}
    </AuthForm>
  );
}

export function ResetForm({ onDone }: { onDone: () => void }) {
  return (
    <AuthForm<ResetValues>
      schema={resetSchema}
      defaultValues={{ password: "" }}
      submitLabel="Save new password"
      onSubmit={async (values) => {
        const result = await supabase.auth.updateUser(values);
        if (!result.error) onDone();
        return result;
      }}
    >
      {(control) => (
        <TextField
          control={control}
          name="password"
          label="New password (8 or more characters)"
          type="password"
          autoComplete="new-password"
        />
      )}
    </AuthForm>
  );
}
