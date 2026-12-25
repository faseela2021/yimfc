import type { FeeType, MemberStatus } from './club-rules';
export type PreviewMember = { id: string; name: string; initials: string; position: string; status: MemberStatus; registrationPaid: boolean; attendance: number; availability: number; due: number; joined: string; isAdmin: boolean };
export const previewMembers: PreviewMember[] = [
  { id: 'adel', name: 'Adel Ibrahim', initials: 'AI', position: 'Midfielder', status: 'approved', registrationPaid: true, attendance: 94, availability: 90, due: 5, joined: '01 Sep 2026', isAdmin: true },
  { id: 'arjun', name: 'Arjun Nair', initials: 'AN', position: 'Forward', status: 'approved', registrationPaid: true, attendance: 88, availability: 85, due: 15, joined: '01 Sep 2026', isAdmin: false },
  { id: 'faisal', name: 'Faisal Ahmed', initials: 'FA', position: 'Goalkeeper', status: 'approved', registrationPaid: true, attendance: 96, availability: 100, due: 0, joined: '01 Sep 2026', isAdmin: true },
  { id: 'rahul', name: 'Rahul Menon', initials: 'RM', position: 'Defender', status: 'approved', registrationPaid: true, attendance: 82, availability: 80, due: 10, joined: '01 Oct 2026', isAdmin: false },
  { id: 'shahid', name: 'Shahid Ali', initials: 'SA', position: 'Forward', status: 'approved', registrationPaid: true, attendance: 91, availability: 90, due: 5, joined: '01 Oct 2026', isAdmin: false },
  { id: 'vivek', name: 'Vivek Kumar', initials: 'VK', position: 'Midfielder', status: 'pending', registrationPaid: false, attendance: 0, availability: 0, due: 5, joined: '22 Dec 2026', isAdmin: false },
  { id: 'nabeel', name: 'Nabeel Hassan', initials: 'NH', position: 'Defender', status: 'pending', registrationPaid: true, attendance: 0, availability: 0, due: 5, joined: '24 Dec 2026', isAdmin: false },
  { id: 'rohan', name: 'Rohan Das', initials: 'RD', position: 'Forward', status: 'rejected', registrationPaid: false, attendance: 0, availability: 0, due: 0, joined: '20 Dec 2026', isAdmin: false },
];
export const previewCharges: { id: string; memberId: string; type: FeeType; description: string; amount: number; outstanding: number; date: string; status: string }[] = [
  { id: 'c1', memberId: 'arjun', type: 'Monthly Fee', description: 'September membership', amount: 5, outstanding: 5, date: '2026-09-01', status: 'overdue' },
  { id: 'c2', memberId: 'arjun', type: 'Monthly Fee', description: 'October membership', amount: 5, outstanding: 5, date: '2026-10-01', status: 'overdue' },
  { id: 'c3', memberId: 'arjun', type: 'Monthly Fee', description: 'November membership', amount: 5, outstanding: 5, date: '2026-11-01', status: 'overdue' },
  { id: 'c4', memberId: 'adel', type: 'Monthly Fee', description: 'December membership', amount: 5, outstanding: 5, date: '2026-12-01', status: 'overdue' },
  { id: 'c5', memberId: 'rahul', type: 'Monthly Fee', description: 'December membership', amount: 5, outstanding: 5, date: '2026-12-01', status: 'overdue' },
  { id: 'c6', memberId: 'rahul', type: 'Friday Match Fee', description: 'Match vs Riyadh United', amount: 5, outstanding: 5, date: '2026-12-25', status: 'pending' },
  { id: 'c7', memberId: 'shahid', type: 'Friday Match Fee', description: 'Match vs Riyadh United', amount: 5, outstanding: 5, date: '2026-12-25', status: 'pending' },
  { id: 'c8', memberId: 'faisal', type: 'Membership Fee', description: 'Registration payment', amount: 20, outstanding: 0, date: '2026-09-01', status: 'paid' },
  { id: 'c9', memberId: 'adel', type: 'Tournament Fee', description: 'Winter Cup', amount: 15, outstanding: 0, date: '2026-12-18', status: 'paid' },
  { id: 'c10', memberId: 'vivek', type: 'Monthly Fee', description: 'December membership', amount: 5, outstanding: 5, date: '2026-12-01', status: 'overdue' },
  { id: 'c11', memberId: 'nabeel', type: 'Monthly Fee', description: 'December membership', amount: 5, outstanding: 5, date: '2026-12-01', status: 'overdue' },
];
export const previewPayments: { id: string; memberId: string; type: FeeType; amount: number; date: string; method: string; status: string }[] = [
  { id: 'p1', memberId: 'faisal', type: 'Membership Fee', amount: 20, date: '2026-09-01', method: 'Cash', status: 'paid' },
  { id: 'p2', memberId: 'adel', type: 'Tournament Fee', amount: 15, date: '2026-12-18', method: 'Bank transfer', status: 'paid' },
  { id: 'p3', memberId: 'rahul', type: 'Friday Match Fee', amount: 5, date: '2026-12-25', method: 'Cash', status: 'pending' },
];
export const previewSessions = [
  { id: 's1', date: '2026-12-26', day: 'Saturday', start: '5:15 AM', end: '6:45 AM', count: 0, status: 'scheduled', source: 'automatic' },
  { id: 's2', date: '2026-12-25', day: 'Friday', start: '5:15 AM', end: '6:45 AM', count: 5, status: 'completed', source: 'automatic' },
  { id: 's3', date: '2026-12-24', day: 'Thursday', start: '5:15 AM', end: '6:45 AM', count: 4, status: 'completed', source: 'automatic' },
  { id: 's4', date: '2026-12-23', day: 'Wednesday', start: '5:30 AM', end: '7:00 AM', count: 5, status: 'completed', source: 'manual' },
  { id: 's5', date: '2026-12-22', day: 'Tuesday', start: '5:15 AM', end: '6:45 AM', count: 0, status: 'cancelled', source: 'manual' },
];
export const previewFixtures = [
  { id: 'm1', opponent: 'Riyadh United', date: '2026-12-25', day: 'Friday', time: '6:00 AM', ground: 'Big ground, Riyadh', cap: 16, confirmed: 5, available: 5, fee: 5, penalty: 10, kind: 'friday', status: 'upcoming' },
  { id: 'm2', opponent: 'Malaz Strikers', date: '2027-01-01', day: 'Friday', time: '6:00 AM', ground: 'Big ground, Riyadh', cap: 14, confirmed: 0, available: 3, fee: 5, penalty: 10, kind: 'friday', status: 'upcoming' },
  { id: 'm3', opponent: 'Winter Cup', date: '2026-12-18', day: 'Friday', time: '7:00 AM', ground: 'Tournament ground', cap: 16, confirmed: 5, available: 5, fee: 15, penalty: 10, kind: 'tournament', status: 'completed' },
];
export const previewContributions = [
  { id: 'e1', memberId: 'adel', item: 'Footballs', quantity: 2, value: 120, date: '2026-12-15' },
  { id: 'e2', memberId: 'faisal', item: 'Bibs', quantity: 12, value: 90, date: '2026-12-10' },
  { id: 'e3', memberId: 'rahul', item: 'Cones', quantity: 20, value: 40, date: '2026-12-08' },
  { id: 'e4', memberId: 'shahid', item: 'First-aid', quantity: 1, value: 65, date: '2026-12-05' },
  { id: 'e5', memberId: 'arjun', item: 'Jerseys', quantity: 5, value: 150, date: '2026-12-01' },
];
export function previewMember(id: string) { return previewMembers.find(m => m.id === id); }
export function shortDate(date: string) { return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); }
