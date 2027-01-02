import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, MailCheck, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { ForgotForm, RegisterForm, ResetForm, SignInForm } from "@/components/club/auth-forms";
import { Brand } from "@/components/club/brand";
import { MembershipStatus } from "@/components/club/membership-status";
import { useSession } from "@/hooks/use-account";
import { meta } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";
import { supabase } from "@/integrations/supabase/client";
import { parseAuthMode, type AuthMode, type SignInValues } from "@/lib/member-registration";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { mode?: AuthMode } => {
    const mode = parseAuthMode(search["mode"]);
    return mode ? { mode } : {};
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("Member access", "Sign in and register for your football club."),
  component: MemberAccess,
});

const COPY: Record<AuthMode, { title: string; text: string }> = {
  "sign-in": { title: "Welcome back.", text: "Sign in to open your club." },
  register: {
    title: "Join the squad.",
    text: "Create your account. A club admin then approves you before you play.",
  },
  forgot: {
    title: "Reset your password.",
    text: "Enter your email and we’ll send you a link to choose a new one.",
  },
  reset: { title: "Choose a new password.", text: "You’ll stay signed in once it’s saved." },
};

function MemberAccess() {
  const { data: settings } = useSuspenseQuery(clubSettingsQuery());
  return (
    <div className="min-h-screen">
      <div className="page-width flex items-center justify-between py-7">
        <Brand name={settings.club_name} />
        <Link to="/" className="flex gap-2 text-xs text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Club home
        </Link>
      </div>
      <main className="mx-auto max-w-[480px] px-6 py-10 sm:py-14">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <AccessPanel />
      </main>
    </div>
  );
}

function AccessPanel() {
  const { mode = "sign-in" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const session = useSession();
  const [signingIn, setSigningIn] = useState(false);
  const [sent, setSent] = useState<{ mode: AuthMode; email: string }>();

  const signIn = async (values: SignInValues) => {
    setSigningIn(true);
    try {
      const result = await supabase.auth.signInWithPassword(values);
      if (!result.error) await navigate({ to: "/dashboard", replace: true });
      return result;
    } finally {
      setSigningIn(false);
    }
  };

  // The server always renders this branch, so no form can be submitted before it is interactive.
  if (session === undefined) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Checking your account…
      </p>
    );
  }
  // The session arrives just before the dashboard opens, so the membership page would flash by.
  if (session && signingIn) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Opening the club…
      </p>
    );
  }
  if (session && mode !== "reset") {
    return <MembershipStatus userId={session.user.id} email={session.user.email ?? ""} />;
  }
  if (!session && mode === "reset") {
    return (
      <>
        <h1 className="text-4xl font-extrabold tracking-tight">This link has expired.</h1>
        <p className="mt-5 text-sm leading-7 text-muted-foreground">
          Reset links work once and for a short time.{" "}
          <ModeLink mode="forgot">Send a new link</ModeLink>
        </p>
      </>
    );
  }
  if (sent?.mode === mode) {
    return (
      <div role="status">
        <MailCheck className="h-6 w-6 text-primary" />
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight">Check your email.</h1>
        <p className="mt-5 text-sm leading-7 text-muted-foreground">
          {mode === "register"
            ? `We sent a confirmation link to ${sent.email}. Open it to finish registering. If you already have an account, sign in instead.`
            : `If ${sent.email} has an account, a reset link is on its way.`}
        </p>
        <p className="mt-6 text-sm">
          <ModeLink mode="sign-in">Back to sign in</ModeLink>
        </p>
      </div>
    );
  }

  const onEmailSent = (email: string) => setSent({ mode, email });
  return (
    <>
      <span className="label-kicker text-primary">YOUR CLUB. YOUR COMMUNITY.</span>
      <h1 className="mt-4 text-4xl font-extrabold tracking-tight">{COPY[mode].title}</h1>
      <p className="mt-5 text-sm leading-7 text-muted-foreground">{COPY[mode].text}</p>
      {(mode === "sign-in" || mode === "register") && (
        <nav aria-label="Member access" className="mt-7 grid grid-cols-2 rounded-lg bg-muted p-1">
          {(["sign-in", "register"] as const).map((tab) => (
            <Link
              key={tab}
              to="/auth"
              search={{ mode: tab }}
              aria-current={mode === tab ? "page" : undefined}
              className={cn(
                "rounded-md py-2.5 text-center text-xs font-semibold text-muted-foreground",
                mode === tab && "bg-card text-primary shadow-sm",
              )}
            >
              {tab === "sign-in" ? "Sign in" : "Register"}
            </Link>
          ))}
        </nav>
      )}
      <div className="mt-7">
        {mode === "sign-in" && <SignInForm signIn={signIn} />}
        {mode === "register" && <RegisterForm onEmailSent={onEmailSent} />}
        {mode === "forgot" && <ForgotForm onEmailSent={onEmailSent} />}
        {mode === "reset" && (
          <ResetForm
            onDone={() => {
              toast.success("Your new password is saved.");
              void navigate({ search: {}, replace: true });
            }}
          />
        )}
      </div>
      {mode === "sign-in" && (
        <p className="mt-5 text-center text-xs">
          <ModeLink mode="forgot">Forgot your password?</ModeLink>
        </p>
      )}
      {mode === "forgot" && (
        <p className="mt-5 text-center text-xs">
          <ModeLink mode="sign-in">Back to sign in</ModeLink>
        </p>
      )}
    </>
  );
}

function ModeLink({ mode, children }: { mode: AuthMode; children: string }) {
  return (
    <Link
      to="/auth"
      search={{ mode }}
      className="font-semibold text-primary underline-offset-4 hover:underline"
    >
      {children}
    </Link>
  );
}
