import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useMyMembership } from "@/hooks/use-account";
import { supabase } from "@/integrations/supabase/client";
import { shortDate } from "@/lib/club-data";
import { hometownOf, hometownRows } from "@/lib/hometown";
import { membershipState, type MembershipState } from "@/lib/member-registration";
import { StatusBadge } from "./workspace";

const MESSAGES: Record<MembershipState, { title: string; text: string }> = {
  missing: {
    title: "Your member record isn’t ready.",
    text: "You’re signed in, but the club has no member record for this account yet. Please contact a club admin.",
  },
  pending: {
    title: "Registration received.",
    text: "A club admin will review your registration. You can play once you’re approved.",
  },
  ready: {
    title: "You’re ready to play.",
    text: "Your membership is approved.",
  },
  rejected: {
    title: "Registration not approved.",
    text: "Your registration wasn’t approved. Please contact a club admin if you think this is a mistake.",
  },
};

export function MembershipStatus({ userId, email }: { userId: string; email: string }) {
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch } = useMyMembership(userId);
  const signOut = async () => {
    // "local" signs out this browser only, and works even when the session has already expired.
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) {
      toast.error("We couldn’t sign you out. Please try again.");
      return;
    }
    queryClient.removeQueries({ queryKey: ["my-membership"] });
    queryClient.removeQueries({ queryKey: ["club"] });
    queryClient.removeQueries({ queryKey: ["member-photos"] });
  };

  let body;
  if (isPending) {
    body = <p className="mt-5 text-sm text-muted-foreground">Loading your membership…</p>;
  } else if (isError) {
    body = (
      <div role="alert" className="mt-5">
        <p className="text-sm leading-7 text-muted-foreground">
          We couldn’t load your membership. Your account is fine.
        </p>
        <Button variant="outline" className="mt-4 rounded-lg" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  } else {
    const { member, isAdmin } = data;
    const message = MESSAGES[membershipState(member)];
    body = (
      <>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight">{message.title}</h1>
        <p className="mt-5 text-sm leading-7 text-muted-foreground">{message.text}</p>
        {member && (
          <dl className="panel mt-7 space-y-4 p-5 text-xs">
            <Detail label="Name">{member.full_name}</Detail>
            <Detail label="Phone">{member.phone || "Not given"}</Detail>
            <Detail label="Date of birth">
              {member.date_of_birth ? shortDate(member.date_of_birth) : "Not given"}
            </Detail>
            <Detail label="Profession">{member.profession || "Not given"}</Detail>
            <Detail label="Local address">{member.local_address || "Not given"}</Detail>
            <Detail label="Blood group">{member.blood_group || "Not given"}</Detail>
            <Detail label="Emergency contact number">
              {member.emergency_contact_phone || "Not given"}
            </Detail>
            <Detail label="Relation with contact">
              {member.emergency_contact_relation || "Not given"}
            </Detail>
            {hometownRows(hometownOf(member), member.native_place).map(([label, value]) => (
              <Detail key={label} label={label}>
                {value || "Not given"}
              </Detail>
            ))}
            <Detail label="Membership">
              <StatusBadge status={member.status} />
            </Detail>
            {isAdmin && <Detail label="Role">Club admin</Detail>}
          </dl>
        )}
      </>
    );
  }

  return (
    <>
      <span className="label-kicker text-primary">YOUR MEMBERSHIP</span>
      {body}
      <Button asChild className="mt-7 h-12 w-full rounded-lg">
        <Link to="/dashboard">
          Open the club <ArrowRight />
        </Link>
      </Button>
      <div className="mt-5 flex items-center justify-between gap-4 text-xs text-muted-foreground">
        <span className="truncate">{email}</span>
        <Button variant="ghost" size="sm" onClick={signOut}>
          <LogOut /> Sign out
        </Button>
      </div>
    </>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-right font-semibold">{children}</dd>
    </div>
  );
}
