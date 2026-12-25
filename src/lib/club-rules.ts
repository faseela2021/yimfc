export const DEFAULT_CLUB_NAME = 'Youth India FC-Malaz';
export const ADMIN_LIMIT_ERROR = 'Admin limit reached. Maximum 3 admins. Remove an existing admin first.';
export const FEE_TYPES = ['Membership Fee', 'Monthly Fee', 'Friday Match Fee', 'Tournament Fee'] as const;
export type FeeType = typeof FEE_TYPES[number];
export type MemberStatus = 'pending' | 'approved' | 'rejected';
export function canPlay(member: { status: MemberStatus; registration_paid: boolean }) {
  return member.status === 'approved' && member.registration_paid;
}
export function promotionError(status: MemberStatus, adminCount: number) {
  if (status === 'rejected') return 'Rejected members cannot be made admin.';
  if (adminCount >= 3) return ADMIN_LIMIT_ERROR;
  return null;
}
export function monthlyOutstanding(months: number, paid: number) {
  return Math.max(0, months * 5 - paid);
}
export function availabilityRate(available: number, total: number) {
  return total === 0 ? 0 : Math.round(available / total * 100);
}
export function sar(amount: number) {
  return `SAR ${amount.toLocaleString('en', { maximumFractionDigits: 2 })}`;
}
export function meta(title: string, description: string) {
  return { meta: [{ title: `${title} · Youth India FC-Malaz` }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] };
}
