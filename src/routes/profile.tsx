import { createFileRoute } from "@tanstack/react-router";
import { MemberProfile } from "@/components/club/member-profile";
import { Workspace } from "@/components/club/workspace";
import { PREVIEW_VIEWER_ID, previewMember } from "@/lib/club-preview";
import { meta } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export const Route = createFileRoute("/profile")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("My Profile", "Your own fees, payments, attendance and contributions."),
  component: ProfilePage,
});

function ProfilePage() {
  const member = previewMember(PREVIEW_VIEWER_ID);
  return (
    <Workspace
      title="My Profile"
      subtitle="Your own fees, payments, attendance and contributions, as a member sees them."
    >
      {member && <MemberProfile member={member} viewer="member" />}
    </Workspace>
  );
}
