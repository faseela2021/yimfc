import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Sun,
  Trophy,
  Users,
  Wallet,
} from "lucide-react";
import { ClubGate } from "@/components/club/club-gate";
import { DataTable } from "@/components/club/fields";
import { MemberLink } from "@/components/club/member-link";
import { SectionTitle, StatCard, StatusBadge, Workspace } from "@/components/club/workspace";
import { Button } from "@/components/ui/button";
import { useClub } from "@/hooks/use-club";
import {
  ATTENDANCE_DAYS,
  confirmedPlayers,
  dayName,
  eligibleMembers,
  findMember,
  memberBalance,
  rateLabel,
  shortDate,
  type ClubFixture,
  type ClubMember,
} from "@/lib/club-data";
import { meta, sar, timeLabel, totalOutstanding } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () =>
    meta(
      "Club overview",
      "Your club members, morning sessions, matchdays and finances at a glance.",
    ),
  component: () => (
    <ClubGate title="Club overview">
      <Dashboard />
    </ClubGate>
  ),
});

function Dashboard() {
  const club = useClub();
  const { isAdmin, memberId } = club.viewer;
  const viewer = findMember(club, memberId);
  // Sessions come newest first, so the last one that hasn't passed is the next to be played.
  const session = club.sessions.filter(
    (row) => row.status === "scheduled" && row.date >= club.today,
  );
  const nextSession = session.at(-1);
  const nextMatch = club.fixtures.find(
    (fixture) => fixture.status === "upcoming" && fixture.date >= club.today,
  );
  return (
    <Workspace
      title="Club overview"
      subtitle="A little organization. A lot more football."
      action={
        <div className="flex items-center gap-2 rounded-lg border bg-card px-4 py-2.5 text-[11px] text-muted-foreground">
          <CalendarDays className="h-4 w-4 text-primary" /> {dayName(club.today)},{" "}
          {shortDate(club.today)}
          {club.mode === "sample" && (
            <span className="rounded bg-secondary px-1.5 py-0.5 text-[9px] text-primary">
              Sample
            </span>
          )}
        </div>
      }
    >
      {isAdmin ? <ClubStats nextMatch={nextMatch} /> : viewer && <MemberStats member={viewer} />}
      <div className={cn("grid gap-6", isAdmin && "xl:grid-cols-[1.3fr_1fr]")}>
        <div className="panel overflow-hidden">
          <div className="flex justify-between border-b px-6 py-5">
            <h2 className="text-sm font-bold">Coming up on the pitch</h2>
            <Link to="/sessions" className="text-[10px] font-semibold text-primary">
              View calendar
            </Link>
          </div>
          <div className="grid gap-5 p-6 sm:grid-cols-2">
            <div className="flex flex-col rounded-xl border bg-club-light p-5">
              <div className="flex items-center justify-between text-primary">
                <Sun className="h-5 w-5" />
                <span className="label-kicker">
                  {nextSession?.date === club.today ? "TODAY" : "NEXT SESSION"}
                </span>
              </div>
              <h3 className="mt-6 text-lg font-bold">Morning football</h3>
              {nextSession ? (
                <>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {dayName(nextSession.date)}, {shortDate(nextSession.date)}
                  </p>
                  <Detail icon={<Clock3 />}>
                    {timeLabel(nextSession.start)} – {timeLabel(nextSession.end)}
                  </Detail>
                  <Detail icon={<MapPin />}>{nextSession.ground}</Detail>
                </>
              ) : (
                <p className="mt-2 text-xs leading-5 text-muted-foreground">
                  The next session isn’t on the schedule yet.
                </p>
              )}
              <div className="mt-auto pt-6">
                <Button asChild variant="outline" className="w-full rounded-lg text-xs shadow-none">
                  <Link to="/sessions">
                    Session details <ArrowRight />
                  </Link>
                </Button>
              </div>
            </div>
            <div className="flex flex-col rounded-xl bg-club-dark p-5 text-primary-foreground">
              <div className="flex items-center justify-between text-club-lime">
                <Trophy className="h-5 w-5" />
                <span className="label-kicker">MATCHDAY</span>
              </div>
              <h3 className="mt-6 text-lg font-bold">
                {nextMatch ? matchName(nextMatch) : "No match yet"}
              </h3>
              {nextMatch ? (
                <>
                  <p className="mt-2 text-xs text-primary-foreground/60">
                    {dayName(nextMatch.date)}, {shortDate(nextMatch.date)}
                  </p>
                  <Detail icon={<Clock3 />} dark>
                    {timeLabel(nextMatch.time)} kickoff
                  </Detail>
                  <Detail icon={<MapPin />} dark>
                    {nextMatch.ground}
                  </Detail>
                </>
              ) : (
                <p className="mt-2 text-xs leading-5 text-primary-foreground/60">
                  Upcoming fixtures appear here once they are posted.
                </p>
              )}
              <div className="mt-auto pt-6">
                <Button
                  asChild
                  className="w-full rounded-lg bg-club-lime text-xs text-club-dark hover:bg-club-lime/90"
                >
                  <Link to="/matches">
                    {isAdmin ? "Manage squad" : "See matches"} <ArrowRight />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
        {isAdmin && <Approvals />}
      </div>
      {isAdmin && (
        <div className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_1fr]">
          <RecentPayments />
          <TopAttendance />
        </div>
      )}
    </Workspace>
  );
}

function matchName(fixture: ClubFixture) {
  return fixture.kind === "friday" ? `vs ${fixture.opponent}` : fixture.opponent;
}

function Detail({
  icon,
  dark = false,
  children,
}: {
  icon: ReactNode;
  dark?: boolean;
  children: ReactNode;
}) {
  return (
    <p
      className={cn(
        "mt-2 flex gap-2 text-[11px] first-of-type:mt-5 [&_svg]:h-3.5 [&_svg]:w-3.5 [&_svg]:shrink-0",
        dark ? "[&_svg]:text-club-lime" : "[&_svg]:text-primary",
      )}
    >
      {icon}
      {children}
    </p>
  );
}

function ClubStats({ nextMatch }: { nextMatch: ClubFixture | undefined }) {
  const club = useClub();
  const count = (status: ClubMember["status"]) =>
    club.members.filter((member) => member.status === status).length;
  const rates = eligibleMembers(club).flatMap((member) => member.attendance ?? []);
  const average = rates.length
    ? Math.round(rates.reduce((sum, rate) => sum + rate, 0) / rates.length)
    : null;
  return (
    <div className="mb-7 grid grid-cols-2 gap-4 xl:grid-cols-4">
      <StatCard
        label="Club members"
        value={club.members.length}
        detail={`${count("approved")} approved · ${count("pending")} awaiting approval`}
        icon={Users}
      />
      <StatCard
        label="Morning attendance"
        value={rateLabel(average)}
        detail={`Member average, last ${ATTENDANCE_DAYS} days`}
        icon={Activity}
      />
      <StatCard
        label="Next match squad"
        value={nextMatch ? `${confirmedPlayers(nextMatch).length} / ${nextMatch.cap}` : "–"}
        detail={nextMatch ? matchName(nextMatch) : "No match posted"}
        icon={Trophy}
      />
      <StatCard
        label="Outstanding dues"
        value={sar(totalOutstanding(club.charges))}
        detail="All unpaid fees combined"
        icon={Wallet}
      />
    </div>
  );
}

function MemberStats({ member }: { member: ClubMember }) {
  const club = useClub();
  return (
    <div className="mb-7 grid grid-cols-2 gap-4 xl:grid-cols-3">
      <StatCard
        label="Your balance"
        value={sar(memberBalance(club, member.id))}
        detail="All your unpaid fees"
        icon={Wallet}
      />
      <StatCard
        label="Your attendance"
        value={rateLabel(member.attendance)}
        detail={`Morning sessions, last ${ATTENDANCE_DAYS} days`}
        icon={Activity}
      />
      <StatCard
        label="Your availability"
        value={rateLabel(member.availability)}
        detail="Matches played since joining"
        icon={CalendarCheck}
      />
    </div>
  );
}

function Approvals() {
  const pending = useClub().members.filter((member) => member.status === "pending");
  return (
    <div className="panel p-6">
      <SectionTitle link="/members">
        Awaiting your approval{" "}
        <span className="ml-2 rounded-full bg-warning-soft px-2 py-0.5 text-[10px] text-warning">
          {pending.length}
        </span>
      </SectionTitle>
      {pending.length === 0 && (
        <p className="text-[11px] leading-6 text-muted-foreground">Nobody is waiting right now.</p>
      )}
      {pending.map((member) => (
        <div
          key={member.id}
          className="flex items-center justify-between gap-3 border-b py-4 last-of-type:border-0"
        >
          <div>
            <MemberLink memberId={member.id} />
            <p className="ml-[42px] mt-1 text-[10px] text-muted-foreground">
              Payment {member.registrationPaid ? "confirmed" : "pending"}
            </p>
          </div>
          <Link
            to="/members/$memberId"
            params={{ memberId: member.id }}
            className="rounded-lg bg-secondary px-3 py-2 text-[10px] font-semibold text-primary"
          >
            Review
          </Link>
        </div>
      ))}
      <p className="mt-5 flex items-start gap-2 text-[10px] leading-5 text-muted-foreground">
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
        Members can play once approved and registration payment is confirmed.
      </p>
    </div>
  );
}

function RecentPayments() {
  const payments = useClub().payments.slice(0, 3);
  return (
    <div className="panel overflow-hidden">
      <div className="px-6 pt-6">
        <SectionTitle link="/finance">Recent payments</SectionTitle>
      </div>
      <DataTable
        empty={payments.length === 0 && "No payments yet."}
        columns={[
          { label: "Member" },
          { label: "Fee type" },
          { label: "Amount" },
          { label: "Status" },
        ]}
      >
        {payments.map((payment) => (
          <tr key={payment.id}>
            <td>
              <MemberLink memberId={payment.memberId} />
            </td>
            <td>{payment.type}</td>
            <td className="whitespace-nowrap font-semibold">{sar(payment.amount)}</td>
            <td>
              <StatusBadge status={payment.status} />
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );
}

function TopAttendance() {
  const top = eligibleMembers(useClub())
    .filter((member) => member.attendance !== null)
    .sort((a, b) => (b.attendance ?? 0) - (a.attendance ?? 0))
    .slice(0, 3);
  return (
    <div className="panel p-6">
      <SectionTitle link="/members">Showing up for the team</SectionTitle>
      {top.length === 0 && (
        <p className="text-[11px] leading-6 text-muted-foreground">
          Rates appear once attendance is taken.
        </p>
      )}
      {top.map((member) => (
        <div key={member.id} className="mb-5 last:mb-0">
          <div className="mb-2 flex items-center justify-between">
            <MemberLink memberId={member.id} />
            <span className="text-xs font-bold text-primary">{rateLabel(member.attendance)}</span>
          </div>
          <div className="ml-[42px] h-1.5 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${member.attendance}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
