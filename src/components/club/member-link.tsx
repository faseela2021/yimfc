import { Link } from "@tanstack/react-router";
import { useClub } from "@/hooks/use-club";
import { findMember, initials } from "@/lib/club-data";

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
      {showAvatar && (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-bold text-primary">
          {initials(name)}
        </span>
      )}
      <span className="text-xs">{name}</span>
    </Link>
  );
}
