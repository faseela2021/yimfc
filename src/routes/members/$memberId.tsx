import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { ClubGate } from "@/components/club/club-gate";
import { MemberProfile } from "@/components/club/member-profile";
import { Workspace } from "@/components/club/workspace";
import { Button } from "@/components/ui/button";
import { useClub } from "@/hooks/use-club";
import { findMember } from "@/lib/club-data";
import { meta } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export const Route = createFileRoute("/members/$memberId")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("Member profile", "Fees, payments, attendance and contributions for a member."),
  component: () => (
    <ClubGate title="Member profile" adminOnly>
      <MemberPage />
    </ClubGate>
  ),
});

function MemberPage() {
  const { memberId } = Route.useParams();
  const member = findMember(useClub(), memberId);
  const back = (
    <Button asChild variant="outline" className="rounded-lg text-xs shadow-none">
      <Link to="/members">
        <ArrowLeft /> All members
      </Link>
    </Button>
  );
  if (!member)
    return (
      <Workspace
        title="Member not found"
        subtitle="This member may have been removed, or the link is wrong."
        action={back}
      >
        {null}
      </Workspace>
    );
  return (
    <Workspace
      title="Member profile"
      subtitle="Everything the club holds on this member, in one place."
      action={back}
    >
      <MemberProfile key={member.id} member={member} viewer="admin" />
    </Workspace>
  );
}
