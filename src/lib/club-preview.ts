import {
  chargeBalances,
  MONTHLY_FEE,
  type Charge,
  type FeeType,
  type Payment,
} from "./club-rules";
import {
  monthLabel,
  type ClubContribution,
  type ClubData,
  type ClubFixture,
  type ClubMember,
  type ClubSession,
} from "./club-data";
/** The sample season is fixed in time, so the preview looks the same on every visit. */
export const PREVIEW_TODAY = "2026-12-25";
/** The sample administrator, whose own records My Profile shows. */
export const PREVIEW_VIEWER_ID = "adel";
export const previewMembers: ClubMember[] = [
  { id: 'adel', userId: 'adel', name: 'Adel Ibrahim', phone: '+966 50 000 0001', dateOfBirth: '1990-04-12', profession: 'Accountant', nativePlace: 'Kozhikode, Kerala', localAddress: 'Al Malaz, Riyadh', status: 'approved', registrationPaid: true, attendance: 94, availability: 90, joined: '2026-09-01', isAdmin: true },
  { id: 'arjun', userId: 'arjun', name: 'Arjun Nair', phone: '+966 50 000 0002', dateOfBirth: '1996-08-03', profession: 'Software engineer', nativePlace: 'Kochi, Kerala', localAddress: 'Al Olaya, Riyadh', status: 'approved', registrationPaid: true, attendance: 88, availability: 85, joined: '2026-09-01', isAdmin: false },
  { id: 'faisal', userId: 'faisal', name: 'Faisal Ahmed', phone: '+966 50 000 0003', dateOfBirth: '1988-11-21', profession: 'Site supervisor', nativePlace: 'Hyderabad, Telangana', localAddress: 'Al Malaz, Riyadh', status: 'approved', registrationPaid: true, attendance: 96, availability: 100, joined: '2026-09-01', isAdmin: true },
  { id: 'rahul', userId: 'rahul', name: 'Rahul Menon', phone: '+966 50 000 0004', dateOfBirth: '1993-02-17', profession: 'Sales executive', nativePlace: 'Thrissur, Kerala', localAddress: 'Al Batha, Riyadh', status: 'approved', registrationPaid: true, attendance: 82, availability: 80, joined: '2026-10-01', isAdmin: false },
  { id: 'shahid', userId: 'shahid', name: 'Shahid Ali', phone: '+966 50 000 0005', dateOfBirth: '1995-06-30', profession: 'Electrician', nativePlace: 'Lucknow, Uttar Pradesh', localAddress: 'Al Murabba, Riyadh', status: 'approved', registrationPaid: true, attendance: 91, availability: 90, joined: '2026-10-01', isAdmin: false },
  { id: 'vivek', userId: 'vivek', name: 'Vivek Kumar', phone: '+966 50 000 0006', dateOfBirth: '1998-09-09', profession: 'Nurse', nativePlace: 'Chennai, Tamil Nadu', localAddress: 'Al Sulimaniyah, Riyadh', status: 'pending', registrationPaid: false, attendance: null, availability: null, joined: '2026-12-22', isAdmin: false },
  { id: 'nabeel', userId: 'nabeel', name: 'Nabeel Hassan', phone: '+966 50 000 0007', dateOfBirth: '1992-12-05', profession: 'Driver', nativePlace: 'Malappuram, Kerala', localAddress: 'Al Malaz, Riyadh', status: 'pending', registrationPaid: true, attendance: null, availability: null, joined: '2026-12-24', isAdmin: false },
  { id: 'rohan', userId: 'rohan', name: 'Rohan Das', phone: '+966 50 000 0008', dateOfBirth: '1997-03-26', profession: 'Technician', nativePlace: 'Mumbai, Maharashtra', localAddress: 'Al Naseem, Riyadh', status: 'rejected', registrationPaid: false, attendance: null, availability: null, joined: '2026-12-20', isAdmin: false },
];
const regulars = ["adel", "arjun", "faisal", "rahul", "shahid"];
export const previewSessions: ClubSession[] = [
  { id: "s1", date: "2026-12-26", start: "05:15", end: "06:45", ground: "Home ground, Malaz", status: "scheduled", source: "automatic", recorded: [], attended: [] },
  { id: "s2", date: "2026-12-25", start: "05:15", end: "06:45", ground: "Home ground, Malaz", status: "completed", source: "automatic", recorded: regulars, attended: ["adel", "arjun", "faisal", "rahul", "shahid"] },
  { id: "s3", date: "2026-12-24", start: "05:15", end: "06:45", ground: "Home ground, Malaz", status: "completed", source: "automatic", recorded: regulars, attended: ["adel", "arjun", "faisal", "shahid"] },
  { id: "s4", date: "2026-12-23", start: "05:30", end: "07:00", ground: "Home ground, Malaz", status: "completed", source: "manual", recorded: regulars, attended: ["adel", "arjun", "faisal", "rahul", "shahid"] },
  { id: "s5", date: "2026-12-22", start: "05:15", end: "06:45", ground: "Home ground, Malaz", status: "cancelled", source: "manual", recorded: [], attended: [] },
];
/** Dates on which an admin switched the automatic session off. */
export const previewDisabledDates = ["2026-12-31"];
export const previewFixtures: ClubFixture[] = [
  { id: "m1", opponent: "Riyadh United", date: "2026-12-25", time: "06:00", ground: "Big ground, Riyadh", cap: 16, fee: 5, penalty: 10, kind: "friday", status: "upcoming", players: squad(["adel", "arjun", "faisal", "rahul", "shahid"], { confirmed: true }) },
  { id: "m2", opponent: "Malaz Strikers", date: "2027-01-01", time: "06:00", ground: "Big ground, Riyadh", cap: 14, fee: 5, penalty: 10, kind: "friday", status: "upcoming", players: squad(["arjun", "faisal", "shahid"]) },
  { id: "m4", opponent: "Four-a-side Cup", date: "2027-01-08", time: "07:00", ground: "Tournament ground", cap: 4, fee: 10, penalty: 10, kind: "tournament", status: "upcoming", players: squad(["adel", "arjun", "faisal", "rahul", "shahid"]) },
  { id: "m3", opponent: "Winter Cup", date: "2026-12-18", time: "07:00", ground: "Tournament ground", cap: 16, fee: 15, penalty: 10, kind: "tournament", status: "completed", players: squad(["adel", "arjun", "faisal", "rahul", "shahid"], { confirmed: true, noShow: ["rahul"] }) },
];
function squad(ids: string[], options: { confirmed?: boolean; noShow?: string[] } = {}) {
  return ids.map((memberId) => ({
    memberId,
    available: true,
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
function fixtureFees(fixture: ClubFixture): Charge[] {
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
export const previewCharges = chargeBalances(charges, previewPayments, PREVIEW_TODAY);
export const previewNotes: Record<string, string> = {
  arjun: "Three months of fees outstanding. Agreed to settle them at the next Friday match.",
  rahul: "Missed the Winter Cup without notice. Penalty paid.",
};
export const previewContributions: ClubContribution[] = [
  { id: 'e1', memberId: 'adel', item: 'Footballs', quantity: 2, value: 120, date: '2026-12-15' },
  { id: 'e2', memberId: 'faisal', item: 'Bibs', quantity: 12, value: 90, date: '2026-12-10' },
  { id: 'e3', memberId: 'rahul', item: 'Cones', quantity: 20, value: 40, date: '2026-12-08' },
  { id: 'e4', memberId: 'shahid', item: 'First-aid', quantity: 1, value: 65, date: '2026-12-05' },
  { id: 'e5', memberId: 'arjun', item: 'Jerseys', quantity: 5, value: 150, date: '2026-12-01' },
];

export const previewClub: ClubData = {
  mode: "sample",
  today: PREVIEW_TODAY,
  viewer: { memberId: PREVIEW_VIEWER_ID, isAdmin: true },
  members: previewMembers,
  sessions: previewSessions,
  disabledDates: previewDisabledDates,
  fixtures: previewFixtures,
  charges: previewCharges,
  payments: previewPayments,
  contributions: previewContributions,
  notes: previewNotes,
};
