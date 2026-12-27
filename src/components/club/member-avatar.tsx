import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useMemberPhotos } from "@/hooks/use-member-photos";
import { initials } from "@/lib/club-data";
import { cn } from "@/lib/utils";

/** A member's photo, or their initials when there is none. The name is always written beside it. */
export function MemberAvatar({
  memberId,
  name,
  className,
}: {
  memberId: string | undefined;
  name: string;
  /** Sets the size of the circle and of the initials. */
  className?: string;
}) {
  const photo = useMemberPhotos()[memberId ?? ""];
  return (
    <Avatar className={cn("h-8 w-8 text-[10px] font-bold text-primary", className)}>
      {photo && <AvatarImage src={photo} alt="" className="object-cover" />}
      <AvatarFallback className="bg-secondary">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}
