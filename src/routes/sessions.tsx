import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ClubAction } from "@/components/club/club-action";
import { ClubGate } from "@/components/club/club-gate";
import { DataTable, PanelHeader } from "@/components/club/fields";
import { MemberLink } from "@/components/club/member-link";
import {
  AddSession,
  CancelSession,
  DisableAutomaticSession,
  EditSession,
  TakeAttendance,
} from "@/components/club/session-forms";
import { StatusBadge, Workspace } from "@/components/club/workspace";
import { Button } from "@/components/ui/button";
import { useClub } from "@/hooks/use-club";
import { turnOnDate } from "@/lib/club-actions";
import {
  ATTENDANCE_DAYS,
  dayName,
  eligibleMembers,
  rateLabel,
  shortDate,
  type ClubSession,
} from "@/lib/club-data";
import { meta, timeLabel } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export const Route = createFileRoute("/sessions")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("Morning sessions", "Daily morning football, attendance and reliability."),
  component: () => (
    <ClubGate title="Morning sessions">
      <SessionsPage />
    </ClubGate>
  ),
});

/** How many sessions the schedule shows before asking for more. */
const RECENT_SESSIONS = 14;

function SessionsPage() {
  const { data: settings } = useSuspenseQuery(clubSettingsQuery());
  const club = useClub();
  const { isAdmin, memberId } = club.viewer;
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? club.sessions : club.sessions.slice(0, RECENT_SESSIONS);
  const defaults = {
    start: settings.session_start.slice(0, 5),
    end: settings.session_end.slice(0, 5),
    ground: settings.home_ground,
  };
  const reliability = eligibleMembers(club).sort(
    (a, b) => (b.attendance ?? -1) - (a.attendance ?? -1),
  );
  const attendanceDetail = (session: ClubSession) => {
    if (session.status === "scheduled")
      return isAdmin && session.date < club.today ? " · Attendance not taken yet" : "";
    if (session.status !== "completed") return "";
    if (isAdmin) return ` · ${session.attended.length} of ${session.recorded.length} attended`;
    if (!memberId || !session.recorded.includes(memberId)) return "";
    return session.attended.includes(memberId) ? " · You came" : " · You missed it";
  };
  return (
    <Workspace
      title="Morning sessions"
      subtitle={
        settings.auto_sessions
          ? `A session is created every day, ${timeLabel(defaults.start)} to ${timeLabel(defaults.end)}, unless you change it.`
          : "Automatic daily sessions are off. Admins add each session by hand."
      }
      action={
        isAdmin && (
          <div className="flex flex-wrap gap-2">
            <DisableAutomaticSession />
            <AddSession defaults={defaults} />
          </div>
        )
      }
    >
      <div className="grid items-start gap-6 xl:grid-cols-[1.7fr_1fr]">
        <div className="panel overflow-hidden">
          <PanelHeader title="Schedule" />
          {shown.length === 0 && (
            <p className="px-5 py-8 text-center text-xs text-muted-foreground">No sessions yet.</p>
          )}
          <ul className="divide-y">
            {shown.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold">
                      {dayName(session.date)}, {shortDate(session.date)}
                    </h3>
                    <StatusBadge status={session.status} />
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {timeLabel(session.start)} – {timeLabel(session.end)} · {session.ground}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {session.source === "automatic" ? "Automatic" : "Set by an admin"}
                    {attendanceDetail(session)}
                  </p>
                </div>
                {isAdmin && (
                  <div className="flex flex-wrap gap-2">
                    {session.status !== "cancelled" && session.date <= club.today && (
                      <TakeAttendance session={session} />
                    )}
                    <EditSession session={session} />
                    {session.status === "scheduled" && <CancelSession session={session} />}
                  </div>
                )}
              </li>
            ))}
          </ul>
          {shown.length < club.sessions.length && (
            <div className="border-t p-4 text-center">
              <Button variant="link" className="text-xs" onClick={() => setShowAll(true)}>
                Show older sessions
              </Button>
            </div>
          )}
        </div>
        {isAdmin && (
          <div className="space-y-6">
            <div className="panel overflow-hidden">
              <PanelHeader
                title="Attendance rate"
                detail={`Share of sessions attended, last ${ATTENDANCE_DAYS} days`}
              />
              <DataTable
                empty={reliability.length === 0 && "No members can play yet."}
                columns={[{ label: "Member" }, { label: "Rate" }]}
              >
                {reliability.map((member) => (
                  <tr key={member.id}>
                    <td>
                      <MemberLink memberId={member.id} />
                    </td>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${member.attendance ?? 0}%` }}
                          />
                        </div>
                        <span className="w-9 text-right font-semibold">
                          {rateLabel(member.attendance)}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </DataTable>
            </div>
            <div className="panel overflow-hidden">
              <PanelHeader title="Dates with no automatic session" />
              {club.disabledDates.length === 0 && (
                <p className="px-5 py-6 text-xs text-muted-foreground">None turned off.</p>
              )}
              <ul className="divide-y">
                {club.disabledDates.map((date) => (
                  <li key={date} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <span className="text-xs font-medium">
                      {dayName(date)}, {shortDate(date)}
                    </span>
                    <ClubAction
                      label="Turn back on"
                      ariaLabel={`Turn automatic session back on for ${shortDate(date)}`}
                      title={`Turn the automatic session back on for ${shortDate(date)}?`}
                      saveLabel="Turn back on"
                      savedMessage="Automatic session turned back on."
                      onSave={() => turnOnDate(date)}
                      size="sm"
                      variant="outline"
                    />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </Workspace>
  );
}
