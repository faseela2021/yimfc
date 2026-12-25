import { Link } from '@tanstack/react-router';
import { previewMember } from '@/lib/club-preview';
export function MemberLink({ memberId, showAvatar = true }: { memberId: string; showAvatar?: boolean }) {
  const member = previewMember(memberId);
  return <Link to="/members/$memberId" params={{ memberId }} className="inline-flex items-center gap-2.5 font-medium text-foreground hover:text-primary hover:underline underline-offset-4">{showAvatar && <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-bold text-primary">{member?.initials ?? '?'}</span>}<span className="text-xs">{member?.name ?? 'Member'}</span></Link>;
}
