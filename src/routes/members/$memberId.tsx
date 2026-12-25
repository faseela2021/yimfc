import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { MemberProfile } from "@/components/club/member-profile";
import { Workspace } from "@/components/club/workspace";
import { Button } from "@/components/ui/button";
import { previewMember } from "@/lib/club-preview";
import { meta } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export const Route = createFileRoute("/members/$memberId")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("Member profile", "Fees, payments, attendance and contributions for a member."),
  component: MemberPage,
});

function MemberPage() {
  const { memberId } = Route.useParams();
  const member = previewMember(memberId);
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
