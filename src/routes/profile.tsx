import { createFileRoute } from "@tanstack/react-router";
import { ClubGate } from "@/components/club/club-gate";
import { MemberProfile } from "@/components/club/member-profile";
import { Workspace } from "@/components/club/workspace";
import { useClub } from "@/hooks/use-club";
import { findMember } from "@/lib/club-data";
import { meta } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export const Route = createFileRoute("/profile")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("My Profile", "Your own fees, payments, attendance and contributions."),
  component: () => (
    <ClubGate title="My Profile">
      <ProfilePage />
    </ClubGate>
  ),
});

function ProfilePage() {
  const club = useClub();
  const member = findMember(club, club.viewer.memberId);
  return (
    <Workspace title="My Profile" subtitle="Your own fees, payments, attendance and contributions.">
      {member ? (
        <MemberProfile member={member} viewer="member" />
      ) : (
        <p className="panel p-6 text-sm">
          The club has no member record for this account yet. Please contact a club admin.
        </p>
      )}
    </Workspace>
  );
}
