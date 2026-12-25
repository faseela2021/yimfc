import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { DataTable, PanelHeader } from "@/components/club/fields";
import { MemberLink } from "@/components/club/member-link";
import {
  AddSession,
  CancelSession,
  DisableAutomaticSession,
  EditSession,
  TakeAttendance,
} from "@/components/club/session-forms";
import { PreviewAction, StatusBadge, Workspace } from "@/components/club/workspace";
import {
  dayName,
  eligibleMembers,
  previewDisabledDates,
  previewSessions,
  shortDate,
} from "@/lib/club-preview";
import { meta, timeLabel } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export const Route = createFileRoute("/sessions")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("Morning sessions", "Daily morning football, attendance and reliability."),
  component: SessionsPage,
});

function SessionsPage() {
  const { data: settings } = useSuspenseQuery(clubSettingsQuery());
  const defaults = {
    start: settings.session_start.slice(0, 5),
    end: settings.session_end.slice(0, 5),
    ground: settings.home_ground,
  };
  const reliability = [...eligibleMembers].sort((a, b) => b.attendance - a.attendance);
  return (
    <Workspace
      title="Morning sessions"
      subtitle={
        settings.auto_sessions
          ? `A session is created every day, ${timeLabel(defaults.start)} to ${timeLabel(defaults.end)}, unless you change it.`
          : "Automatic daily sessions are off. Add each session by hand."
      }
      action={
        <div className="flex flex-wrap gap-2">
          <DisableAutomaticSession />
          <AddSession defaults={defaults} />
        </div>
      }
    >
      <div className="grid items-start gap-6 xl:grid-cols-[1.7fr_1fr]">
        <div className="panel overflow-hidden">
          <PanelHeader title="Schedule" />
          <ul className="divide-y">
            {previewSessions.map((session) => (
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
                    {session.status === "completed" &&
                      ` · ${session.attended.length} of ${eligibleMembers.length} attended`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {session.status !== "cancelled" && <TakeAttendance session={session} />}
                  <EditSession session={session} />
                  {session.status === "scheduled" && <CancelSession session={session} />}
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-6">
          <div className="panel overflow-hidden">
            <PanelHeader
              title="Attendance rate"
              detail="Share of this season's sessions attended"
            />
            <DataTable columns={[{ label: "Member" }, { label: "Rate" }]}>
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
                          style={{ width: `${member.attendance}%` }}
                        />
                      </div>
                      <span className="w-9 text-right font-semibold">{member.attendance}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </DataTable>
          </div>
          <div className="panel overflow-hidden">
            <PanelHeader title="Dates with no automatic session" />
            <ul className="divide-y">
              {previewDisabledDates.map((date) => (
                <li key={date} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <span className="text-xs font-medium">
                    {dayName(date)}, {shortDate(date)}
                  </span>
                  <PreviewAction
                    label="Turn back on"
                    ariaLabel={`Turn automatic session back on for ${shortDate(date)}`}
                    title={`Turn the automatic session back on for ${shortDate(date)}?`}
                    saveLabel="Turn back on"
                    size="sm"
                    variant="outline"
                  />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Workspace>
  );
}
