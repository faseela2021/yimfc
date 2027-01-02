import {
  canPlay,
  totalOutstanding,
  type ChargeBalance,
  type MemberStatus,
  type Payment,
} from "./club-rules";
import type { Hometown } from "./hometown";

export type ClubMember = {
  id: string;
  /** The member's sign-in account, or null when an admin added them and they haven't registered. */
  userId: string | null;
  name: string;
  phone: string;
  dateOfBirth: string | null;
  profession: string;
  /** The hometown in words: only for members outside Kerala, or who haven't chosen a district yet. */
  nativePlace: string;
  hometown: Hometown;
  localAddress: string;
  /** Emergency details are empty when not given. */
  bloodGroup: string;
  emergencyPhone: string;
  emergencyRelation: string;
  status: MemberStatus;
  joined: string;
  isAdmin: boolean;
  /** Percentages, or null when there is nothing to measure yet. */
  attendance: number | null;
  availability: number | null;
};
export type ClubSession = {
  id: string;
  date: string;
  start: string;
  end: string;
  ground: string;
  status: "scheduled" | "completed" | "cancelled";
  source: "automatic" | "manual";
  /** Members whose attendance was taken, whether or not they came. */
  recorded: string[];
  attended: string[];
};
export type FixturePlayer = {
  memberId: string;
  available: boolean;
  confirmed: boolean;
  noShow: boolean;
};
export type ClubFixture = {
  id: string;
  opponent: string;
  date: string;
  time: string;
  ground: string;
  cap: number;
  fee: number;
  penalty: number;
  kind: "friday" | "tournament";
  status: "upcoming" | "completed" | "cancelled";
  players: FixturePlayer[];
};
/** Money given to Thulli, the club's charity. Never part of what a member owes. */
export type ThulliContribution = {
  id: string;
  memberId: string;
  amount: number;
  date: string;
  method: string;
  notes: string;
  /** Pending when a member sent it in and no admin has confirmed the money arrived. */
  status: "pending" | "confirmed";
};
export type ClubContribution = {
  id: string;
  memberId: string;
  item: string;
  quantity: number;
  value: number;
  date: string;
};

/** Everything the club pages show. For a member, the live version holds only their own records. */
export type ClubData = {
  mode: "sample" | "live";
  today: string;
  viewer: { memberId: string | null; isAdmin: boolean };
  members: ClubMember[];
  sessions: ClubSession[];
  /** Dates on which an admin switched the automatic session off. */
  disabledDates: string[];
  fixtures: ClubFixture[];
  charges: ChargeBalance[];
  payments: Payment[];
  contributions: ClubContribution[];
  thulli: ThulliContribution[];
  notes: Record<string, string>;
};

/** How far back sessions are loaded, and so the period attendance rates cover. */
export const ATTENDANCE_DAYS = 90;

export function findMember(club: ClubData, id: string | null) {
  return club.members.find((member) => member.id === id);
}
export function memberCharges(club: ClubData, memberId: string) {
  return club.charges.filter((charge) => charge.memberId === memberId);
}
export function memberBalance(club: ClubData, memberId: string) {
  return totalOutstanding(memberCharges(club, memberId));
}
export function isEligible(member: ClubMember) {
  return canPlay(member);
}
/** Members who may attend sessions and play: everyone who is approved. */
export function eligibleMembers(club: ClubData) {
  return club.members.filter(isEligible);
}
export function confirmedPlayers(fixture: ClubFixture) {
  return fixture.players.filter((player) => player.confirmed);
}
/** Eligible members who haven't said they can't play, plus anyone already in the squad. */
export function squadCandidates(club: ClubData, fixture: ClubFixture) {
  return club.members.filter((member) => {
    const player = fixture.players.find((row) => row.memberId === member.id);
    return player?.confirmed || (isEligible(member) && player?.available !== false);
  });
}
/** Matches still to play, or waiting for their result, in date order; then the rest, newest first. */
export function sortFixtures(fixtures: ClubFixture[]) {
  return [...fixtures].sort((a, b) => {
    const open = Number(b.status === "upcoming") - Number(a.status === "upcoming");
    if (open !== 0) return open;
    return a.status === "upcoming" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date);
  });
}

export function percentage(part: number, whole: number) {
  return whole === 0 ? null : Math.round((part / whole) * 100);
}
export function rateLabel(rate: number | null) {
  return rate === null ? "–" : `${rate}%`;
}
export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const letters = [words[0], words.length > 1 ? words.at(-1) : undefined];
  return (
    letters
      .map((word) => word?.charAt(0) ?? "")
      .join("")
      .toUpperCase() || "?"
  );
}

function formatDate(date: string, options: Intl.DateTimeFormatOptions) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
}
export function shortDate(date: string) {
  return formatDate(date, { day: "numeric", month: "short", year: "numeric" });
}
export function dayName(date: string) {
  return formatDate(date, { weekday: "long" });
}
export function monthLabel(date: string) {
  return formatDate(date, { month: "long", year: "numeric" });
}
export function addDays(date: string, days: number) {
  const next = new Date(`${date}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}
/** The first day of this month and of the months before it, newest first. */
export function recentMonths(today: string, count: number) {
  const [year = 0, month = 1] = today.split("-").map(Number);
  return Array.from({ length: count }, (_, back) =>
    new Date(Date.UTC(year, month - 1 - back, 1)).toISOString().slice(0, 10),
  );
}
/** Today's date where the club plays, whatever the browser's own time zone. */
export function clubToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
