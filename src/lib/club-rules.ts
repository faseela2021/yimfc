export const DEFAULT_CLUB_NAME = 'Youth India FC-Malaz';
export const ADMIN_LIMIT_ERROR = 'Admin limit reached. Maximum 3 admins. Remove an existing admin first.';
export const FEE_TYPES = ['Monthly Fee', 'Friday Match Fee', 'Tournament Fee'] as const;
/** No longer charged. Records from before it was removed still show. */
export const REMOVED_FEE_TYPE = 'Membership Fee';
export type FeeType = typeof FEE_TYPES[number] | typeof REMOVED_FEE_TYPE;
export type MemberStatus = 'pending' | 'approved' | 'rejected';
export function canPlay(member: { status: MemberStatus }) {
  return member.status === 'approved';
}
export function promotionError(status: MemberStatus, adminCount: number) {
  if (status === 'rejected') return 'Rejected members cannot be made admin.';
  if (adminCount >= 3) return ADMIN_LIMIT_ERROR;
  return null;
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

export const ADMIN_LIMIT = 3;
export const PAYMENT_METHODS = ["Cash", "Bank transfer", "Other"] as const;
export const CONTRIBUTION_ITEMS = ["Footballs", "Bibs", "Cones", "First-aid", "Jerseys"] as const;

export type Charge = {
  id: string;
  memberId: string;
  type: FeeType;
  description: string;
  amount: number;
  date: string;
};
export type PaymentStatus = "paid" | "pending" | "overdue";
export type Payment = {
  id: string;
  memberId: string;
  type: FeeType;
  amount: number;
  date: string;
  method: string;
  status: PaymentStatus;
};
export type ChargeBalance = Charge & { outstanding: number; status: PaymentStatus };

export function roundMoney(amount: number) {
  return Math.round(amount * 100) / 100;
}

/**
 * Applies paid payments to each member's oldest charges of the same fee type first.
 * Mirrors the allocation in the database's record_payment function.
 */
export function chargeBalances(
  charges: Charge[],
  payments: Payment[],
  today: string,
): ChargeBalance[] {
  const pools = new Map<string, number>();
  for (const payment of payments) {
    if (payment.status !== "paid") continue;
    const key = `${payment.memberId}:${payment.type}`;
    pools.set(key, (pools.get(key) ?? 0) + payment.amount);
  }
  return [...charges]
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    .map((charge) => {
      const key = `${charge.memberId}:${charge.type}`;
      const pool = pools.get(key) ?? 0;
      const paid = Math.min(pool, charge.amount);
      pools.set(key, roundMoney(pool - paid));
      const outstanding = roundMoney(charge.amount - paid);
      const status = outstanding === 0 ? "paid" : charge.date < today ? "overdue" : "pending";
      return { ...charge, outstanding, status };
    });
}

/** The fees the club charges, plus the removed one when there are still records of it. */
export function feeTypesIn(records: { type: FeeType }[]): FeeType[] {
  const removed = records.some((record) => record.type === REMOVED_FEE_TYPE);
  return removed ? [...FEE_TYPES, REMOVED_FEE_TYPE] : [...FEE_TYPES];
}

export function totalOutstanding(charges: ChargeBalance[]) {
  return roundMoney(charges.reduce((sum, charge) => sum + charge.outstanding, 0));
}

export function feeSummary(charges: ChargeBalance[]) {
  return feeTypesIn(charges).map((type) => {
    const ofType = charges.filter((charge) => charge.type === type);
    const charged = roundMoney(ofType.reduce((sum, charge) => sum + charge.amount, 0));
    const outstanding = totalOutstanding(ofType);
    return { type, charged, collected: roundMoney(charged - outstanding), outstanding };
  });
}

/** One entry per unpaid month, with the balance the member had carried by that month. */
export function monthlyCarryover(charges: ChargeBalance[]) {
  let balance = 0;
  return charges
    .filter((charge) => charge.type === "Monthly Fee" && charge.outstanding > 0)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((charge) => {
      balance = roundMoney(balance + charge.outstanding);
      return { date: charge.date, balance };
    });
}

export function paymentError(amount: number, status: PaymentStatus, outstanding: number) {
  if (!(amount > 0)) return "Payment must be greater than zero.";
  if (status === "paid" && amount > outstanding)
    return `Payment exceeds the outstanding balance for this fee type (${sar(outstanding)}).`;
  return null;
}

/** What to do when a payment has no fee to clear: how a fee of this type gets charged. */
export function howToCharge(type: FeeType) {
  if (type === "Monthly Fee") return "Use “Charge monthly fee” first.";
  if (type === REMOVED_FEE_TYPE) return "The club no longer charges this fee.";
  return "It is charged when an admin confirms the member in the squad.";
}

export function thulliError(amount: number) {
  return amount > 0 ? null : "The amount must be greater than zero.";
}

export function squadError(confirmed: number, cap: number) {
  return confirmed > cap ? "Squad limit reached. Remove a confirmed player first." : null;
}

export function fixtureCapError(cap: number, confirmed: number) {
  if (!Number.isInteger(cap) || cap < 1) return "Squad cap must be a whole number above zero.";
  if (cap < confirmed) return "Squad cap cannot be below the confirmed player count.";
  return null;
}

export function sessionTimeError(start: string, end: string) {
  if (!start || !end) return "Enter a start and an end time.";
  return end <= start ? "The session must end after it starts." : null;
}

/** Formats a 24-hour "HH:MM" or "HH:MM:SS" time as "5:15 AM". */
export function timeLabel(time: string) {
  const hour = Number(time.slice(0, 2));
  return `${((hour + 11) % 12) + 1}:${time.slice(3, 5)} ${hour >= 12 ? "PM" : "AM"}`;
}

export function contributionError(quantity: number, value: number) {
  if (!Number.isInteger(quantity) || quantity < 1)
    return "Quantity must be a whole number above zero.";
  return value >= 0 ? null : "Value cannot be below zero.";
}
