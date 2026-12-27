import { Link } from "@tanstack/react-router";
import { MemberAvatar } from "./member-avatar";
import { useClub } from "@/hooks/use-club";
import { findMember } from "@/lib/club-data";

export function MemberLink({
  memberId,
  showAvatar = true,
}: {
  memberId: string;
  showAvatar?: boolean;
}) {
  const name = findMember(useClub(), memberId)?.name ?? "Member";
  return (
    <Link
      to="/members/$memberId"
      params={{ memberId }}
      className="inline-flex items-center gap-2.5 font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
    >
      {showAvatar && <MemberAvatar memberId={memberId} name={name} />}
      <span className="text-xs">{name}</span>
    </Link>
  );
}
