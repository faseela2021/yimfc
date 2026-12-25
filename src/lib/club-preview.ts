import {
  canPlay,
  chargeBalances,
  MONTHLY_FEE,
  totalOutstanding,
  type Charge,
  type ChargeBalance,
  type FeeType,
  type MemberStatus,
  type Payment,
} from "./club-rules";
/** The sample season is fixed in time, so the preview looks the same on every visit. */
export const PREVIEW_TODAY = "2026-12-25";
/** The sample administrator, whose own records My Profile shows. */
export const PREVIEW_VIEWER_ID = "adel";
export type PreviewMember = { id: string; name: string; initials: string; phone: string; dateOfBirth: string; profession: string; nativePlace: string; localAddress: string; status: MemberStatus; registrationPaid: boolean; attendance: number; availability: number; joined: string; isAdmin: boolean };
export type PreviewSession = { id: string; date: string; start: string; end: string; ground: string; status: "scheduled" | "completed" | "cancelled"; source: "automatic" | "manual"; attended: string[] };
export type PreviewFixture = { id: string; opponent: string; date: string; time: string; ground: string; cap: number; fee: number; penalty: number; kind: "friday" | "tournament"; status: "upcoming" | "completed" | "cancelled"; players: { memberId: string; confirmed: boolean; noShow: boolean }[] };
export type PreviewContribution = { id: string; memberId: string; item: string; quantity: number; value: number; date: string };
export const previewMembers: PreviewMember[] = [
  { id: 'adel', name: 'Adel Ibrahim', initials: 'AI', phone: '+966 50 000 0001', dateOfBirth: '1990-04-12', profession: 'Accountant', nativePlace: 'Kozhikode, Kerala', localAddress: 'Al Malaz, Riyadh', status: 'approved', registrationPaid: true, attendance: 94, availability: 90, joined: '01 Sep 2026', isAdmin: true },
  { id: 'arjun', name: 'Arjun Nair', initials: 'AN', phone: '+966 50 000 0002', dateOfBirth: '1996-08-03', profession: 'Software engineer', nativePlace: 'Kochi, Kerala', localAddress: 'Al Olaya, Riyadh', status: 'approved', registrationPaid: true, attendance: 88, availability: 85, joined: '01 Sep 2026', isAdmin: false },
  { id: 'faisal', name: 'Faisal Ahmed', initials: 'FA', phone: '+966 50 000 0003', dateOfBirth: '1988-11-21', profession: 'Site supervisor', nativePlace: 'Hyderabad, Telangana', localAddress: 'Al Malaz, Riyadh', status: 'approved', registrationPaid: true, attendance: 96, availability: 100, joined: '01 Sep 2026', isAdmin: true },
  { id: 'rahul', name: 'Rahul Menon', initials: 'RM', phone: '+966 50 000 0004', dateOfBirth: '1993-02-17', profession: 'Sales executive', nativePlace: 'Thrissur, Kerala', localAddress: 'Al Batha, Riyadh', status: 'approved', registrationPaid: true, attendance: 82, availability: 80, joined: '01 Oct 2026', isAdmin: false },
  { id: 'shahid', name: 'Shahid Ali', initials: 'SA', phone: '+966 50 000 0005', dateOfBirth: '1995-06-30', profession: 'Electrician', nativePlace: 'Lucknow, Uttar Pradesh', localAddress: 'Al Murabba, Riyadh', status: 'approved', registrationPaid: true, attendance: 91, availability: 90, joined: '01 Oct 2026', isAdmin: false },
  { id: 'vivek', name: 'Vivek Kumar', initials: 'VK', phone: '+966 50 000 0006', dateOfBirth: '1998-09-09', profession: 'Nurse', nativePlace: 'Chennai, Tamil Nadu', localAddress: 'Al Sulimaniyah, Riyadh', status: 'pending', registrationPaid: false, attendance: 0, availability: 0, joined: '22 Dec 2026', isAdmin: false },
  { id: 'nabeel', name: 'Nabeel Hassan', initials: 'NH', phone: '+966 50 000 0007', dateOfBirth: '1992-12-05', profession: 'Driver', nativePlace: 'Malappuram, Kerala', localAddress: 'Al Malaz, Riyadh', status: 'pending', registrationPaid: true, attendance: 0, availability: 0, joined: '24 Dec 2026', isAdmin: false },
  { id: 'rohan', name: 'Rohan Das', initials: 'RD', phone: '+966 50 000 0008', dateOfBirth: '1997-03-26', profession: 'Technician', nativePlace: 'Mumbai, Maharashtra', localAddress: 'Al Naseem, Riyadh', status: 'rejected', registrationPaid: false, attendance: 0, availability: 0, joined: '20 Dec 2026', isAdmin: false },
];
export const previewSessions: PreviewSession[] = [
  { id: "s1", date: "2026-12-26", start: "05:15", end: "06:45", ground: "Home ground, Malaz", status: "scheduled", source: "automatic", attended: [] },
  { id: "s2", date: "2026-12-25", start: "05:15", end: "06:45", ground: "Home ground, Malaz", status: "completed", source: "automatic", attended: ["adel", "arjun", "faisal", "rahul", "shahid"] },
  { id: "s3", date: "2026-12-24", start: "05:15", end: "06:45", ground: "Home ground, Malaz", status: "completed", source: "automatic", attended: ["adel", "arjun", "faisal", "shahid"] },
  { id: "s4", date: "2026-12-23", start: "05:30", end: "07:00", ground: "Home ground, Malaz", status: "completed", source: "manual", attended: ["adel", "arjun", "faisal", "rahul", "shahid"] },
  { id: "s5", date: "2026-12-22", start: "05:15", end: "06:45", ground: "Home ground, Malaz", status: "cancelled", source: "manual", attended: [] },
];
/** Dates on which an admin switched the automatic session off. */
export const previewDisabledDates = ["2026-12-31"];
export const previewFixtures: PreviewFixture[] = [
  { id: "m1", opponent: "Riyadh United", date: "2026-12-25", time: "06:00", ground: "Big ground, Riyadh", cap: 16, fee: 5, penalty: 10, kind: "friday", status: "upcoming", players: squad(["adel", "arjun", "faisal", "rahul", "shahid"], { confirmed: true }) },
  { id: "m2", opponent: "Malaz Strikers", date: "2027-01-01", time: "06:00", ground: "Big ground, Riyadh", cap: 14, fee: 5, penalty: 10, kind: "friday", status: "upcoming", players: squad(["arjun", "faisal", "shahid"]) },
  { id: "m4", opponent: "Four-a-side Cup", date: "2027-01-08", time: "07:00", ground: "Tournament ground", cap: 4, fee: 10, penalty: 10, kind: "tournament", status: "upcoming", players: squad(["adel", "arjun", "faisal", "rahul", "shahid"]) },
  { id: "m3", opponent: "Winter Cup", date: "2026-12-18", time: "07:00", ground: "Tournament ground", cap: 16, fee: 15, penalty: 10, kind: "tournament", status: "completed", players: squad(["adel", "arjun", "faisal", "rahul", "shahid"], { confirmed: true, noShow: ["rahul"] }) },
];
function squad(ids: string[], options: { confirmed?: boolean; noShow?: string[] } = {}) {
  return ids.map((memberId) => ({
    memberId,
    confirmed: options.confirmed ?? false,
    noShow: options.noShow?.includes(memberId) ?? false,
  }));
}
function monthlyFees(memberId: string, months: string[]): Charge[] {
  return months.map((month) => ({
    id: `monthly-${memberId}-${month}`,
    memberId,
    type: "Monthly Fee",
    description: `${monthLabel(`${month}-01`)} membership`,
    amount: MONTHLY_FEE,
    date: `${month}-01`,
  }));
}
function registrationFee(memberId: string, date: string): Charge {
  return { id: `registration-${memberId}`, memberId, type: "Membership Fee", description: "Registration payment", amount: 20, date };
}
/** Confirmed players owe the match fee, and no-shows owe the penalty on top. */
function fixtureFees(fixture: PreviewFixture): Charge[] {
  const type: FeeType = fixture.kind === "tournament" ? "Tournament Fee" : "Friday Match Fee";
  const name = fixture.kind === "tournament" ? fixture.opponent : `Match vs ${fixture.opponent}`;
  return fixture.players.flatMap(({ memberId, confirmed, noShow }) => {
    const charges: Charge[] = [];
    if (confirmed) charges.push({ id: `fixture-${fixture.id}-${memberId}`, memberId, type, description: name, amount: fixture.fee, date: fixture.date });
    if (noShow) charges.push({ id: `penalty-${fixture.id}-${memberId}`, memberId, type, description: `No-show penalty, ${fixture.opponent}`, amount: fixture.penalty, date: fixture.date });
    return charges;
  });
}
const charges: Charge[] = [
  registrationFee("adel", "2026-09-01"),
  registrationFee("arjun", "2026-09-01"),
  registrationFee("faisal", "2026-09-01"),
  registrationFee("rahul", "2026-10-01"),
  registrationFee("shahid", "2026-10-01"),
  registrationFee("vivek", "2026-12-22"),
  registrationFee("nabeel", "2026-12-24"),
  ...monthlyFees("adel", ["2026-09", "2026-10", "2026-11", "2026-12"]),
  ...monthlyFees("arjun", ["2026-09", "2026-10", "2026-11", "2026-12"]),
  ...monthlyFees("faisal", ["2026-09", "2026-10", "2026-11", "2026-12"]),
  ...monthlyFees("rahul", ["2026-10", "2026-11", "2026-12"]),
  ...monthlyFees("shahid", ["2026-10", "2026-11", "2026-12"]),
  ...previewFixtures.flatMap(fixtureFees),
];
export const previewPayments: Payment[] = [
  { id: "p1", memberId: "rahul", type: "Friday Match Fee", amount: 5, date: "2026-12-25", method: "Cash", status: "pending" },
  { id: "p2", memberId: "shahid", type: "Friday Match Fee", amount: 2, date: "2026-12-25", method: "Cash", status: "paid" },
  { id: "p3", memberId: "faisal", type: "Friday Match Fee", amount: 5, date: "2026-12-25", method: "Bank transfer", status: "paid" },
  { id: "p4", memberId: "adel", type: "Friday Match Fee", amount: 5, date: "2026-12-24", method: "Cash", status: "paid" },
  { id: "p5", memberId: "arjun", type: "Friday Match Fee", amount: 5, date: "2026-12-24", method: "Cash", status: "paid" },
  { id: "p6", memberId: "nabeel", type: "Membership Fee", amount: 20, date: "2026-12-24", method: "Bank transfer", status: "paid" },
  { id: "p7", memberId: "rahul", type: "Tournament Fee", amount: 25, date: "2026-12-20", method: "Cash", status: "paid" },
  { id: "p8", memberId: "adel", type: "Tournament Fee", amount: 15, date: "2026-12-18", method: "Bank transfer", status: "paid" },
  { id: "p9", memberId: "arjun", type: "Tournament Fee", amount: 15, date: "2026-12-18", method: "Cash", status: "paid" },
  { id: "p10", memberId: "faisal", type: "Tournament Fee", amount: 15, date: "2026-12-18", method: "Bank transfer", status: "paid" },
  { id: "p11", memberId: "shahid", type: "Tournament Fee", amount: 15, date: "2026-12-18", method: "Cash", status: "paid" },
  { id: "p12", memberId: "shahid", type: "Monthly Fee", amount: 15, date: "2026-12-02", method: "Cash", status: "paid" },
  { id: "p13", memberId: "faisal", type: "Monthly Fee", amount: 20, date: "2026-12-01", method: "Bank transfer", status: "paid" },
  { id: "p14", memberId: "rahul", type: "Monthly Fee", amount: 10, date: "2026-11-03", method: "Cash", status: "paid" },
  { id: "p15", memberId: "adel", type: "Monthly Fee", amount: 15, date: "2026-11-02", method: "Cash", status: "paid" },
  { id: "p16", memberId: "rahul", type: "Membership Fee", amount: 20, date: "2026-10-01", method: "Cash", status: "paid" },
  { id: "p17", memberId: "shahid", type: "Membership Fee", amount: 20, date: "2026-10-01", method: "Cash", status: "paid" },
  { id: "p18", memberId: "arjun", type: "Monthly Fee", amount: 5, date: "2026-09-03", method: "Cash", status: "paid" },
  { id: "p19", memberId: "adel", type: "Membership Fee", amount: 20, date: "2026-09-01", method: "Cash", status: "paid" },
  { id: "p20", memberId: "arjun", type: "Membership Fee", amount: 20, date: "2026-09-01", method: "Cash", status: "paid" },
  { id: "p21", memberId: "faisal", type: "Membership Fee", amount: 20, date: "2026-09-01", method: "Cash", status: "paid" },
];
export const previewCharges: ChargeBalance[] = chargeBalances(charges, previewPayments, PREVIEW_TODAY);
export const previewNotes: Record<string, string> = {
  arjun: "Three months of fees outstanding. Agreed to settle them at the next Friday match.",
  rahul: "Missed the Winter Cup without notice. Penalty paid.",
};
export const previewContributions: PreviewContribution[] = [
  { id: 'e1', memberId: 'adel', item: 'Footballs', quantity: 2, value: 120, date: '2026-12-15' },
  { id: 'e2', memberId: 'faisal', item: 'Bibs', quantity: 12, value: 90, date: '2026-12-10' },
  { id: 'e3', memberId: 'rahul', item: 'Cones', quantity: 20, value: 40, date: '2026-12-08' },
  { id: 'e4', memberId: 'shahid', item: 'First-aid', quantity: 1, value: 65, date: '2026-12-05' },
  { id: 'e5', memberId: 'arjun', item: 'Jerseys', quantity: 5, value: 150, date: '2026-12-01' },
];
export function previewMember(id: string) { return previewMembers.find(m => m.id === id); }
export function shortDate(date: string) { return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); }
export function dayName(date: string) { return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" }); }
export function monthLabel(date: string) { return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }); }
export function memberCharges(memberId: string) { return previewCharges.filter((charge) => charge.memberId === memberId); }
export function memberBalance(memberId: string) { return totalOutstanding(memberCharges(memberId)); }
/** Members who may attend sessions and play: approved, with registration payment confirmed. */
export const eligibleMembers = previewMembers.filter((member) => canPlay({ status: member.status, registration_paid: member.registrationPaid }));
