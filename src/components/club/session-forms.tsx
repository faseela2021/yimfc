import { useState } from "react";
import { CheckField, FormOutcome, TextField } from "./fields";
import { PreviewAction } from "./workspace";
import {
  dayName,
  eligibleMembers,
  previewDisabledDates,
  previewSessions,
  shortDate,
  type PreviewSession,
} from "@/lib/club-preview";
import { availabilityRate, sessionTimeError, timeLabel } from "@/lib/club-rules";

export type SessionDefaults = { start: string; end: string; ground: string };

export function AddSession({ defaults }: { defaults: SessionDefaults }) {
  return (
    <PreviewAction
      label="Add session"
      title="Add a morning session"
      description="A session you add by hand replaces the automatic one for that date."
      saveLabel="Add session"
    >
      <SessionForm defaults={defaults} />
    </PreviewAction>
  );
}

export function EditSession({ session }: { session: PreviewSession }) {
  return (
    <PreviewAction
      label="Edit"
      ariaLabel={`Edit session on ${shortDate(session.date)}`}
      title={`Edit ${dayName(session.date)}, ${shortDate(session.date)}`}
      saveLabel="Save session"
      size="sm"
      variant="outline"
    >
      <SessionForm defaults={session} session={session} />
    </PreviewAction>
  );
}

export function SessionForm({
  defaults,
  session,
}: {
  defaults: SessionDefaults;
  session?: PreviewSession;
}) {
  const [date, setDate] = useState(session?.date ?? "");
  const [start, setStart] = useState(defaults.start);
  const [end, setEnd] = useState(defaults.end);
  const [replace, setReplace] = useState(false);
  const existing = previewSessions.find((other) => other.date === date && other.id !== session?.id);
  const error =
    sessionTimeError(start, end) ??
    (existing && !replace ? "A session already exists on this date. Confirm to replace it." : null);
  return (
    <div className="space-y-4">
      <TextField
        label="Date"
        type="date"
        value={date}
        onChange={(event) => {
          setDate(event.target.value);
          setReplace(false);
        }}
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField
          label="Starts"
          type="time"
          value={start}
          onChange={(event) => setStart(event.target.value)}
        />
        <TextField
          label="Ends"
          type="time"
          value={end}
          onChange={(event) => setEnd(event.target.value)}
        />
      </div>
      <TextField label="Ground" defaultValue={defaults.ground} />
      {existing && (
        <CheckField
          label="Replace the existing session"
          detail={`${timeLabel(existing.start)} – ${timeLabel(existing.end)}, ${existing.source}, ${existing.status}`}
          checked={replace}
          onCheckedChange={setReplace}
        />
      )}
      <FormOutcome error={error} />
    </div>
  );
}

export function CancelSession({ session }: { session: PreviewSession }) {
  return (
    <PreviewAction
      label="Cancel"
      ariaLabel={`Cancel session on ${shortDate(session.date)}`}
      title={`Cancel ${dayName(session.date)}, ${shortDate(session.date)}?`}
      description="The session stays on the schedule as cancelled and does not count towards attendance."
      saveLabel="Cancel session"
      size="sm"
      variant="outline"
    />
  );
}

export function TakeAttendance({ session }: { session: PreviewSession }) {
  return (
    <PreviewAction
      label="Attendance"
      ariaLabel={`Attendance on ${shortDate(session.date)}`}
      title={`Attendance, ${dayName(session.date)}, ${shortDate(session.date)}`}
      saveLabel="Save attendance"
      size="sm"
      variant="outline"
    >
      <AttendanceForm session={session} />
    </PreviewAction>
  );
}

function AttendanceForm({ session }: { session: PreviewSession }) {
  const [attended, setAttended] = useState(session.attended);
  return (
    <div className="space-y-2">
      {eligibleMembers.map((member) => (
        <CheckField
          key={member.id}
          label={member.name}
          checked={attended.includes(member.id)}
          onCheckedChange={(checked) =>
            setAttended(
              checked ? [...attended, member.id] : attended.filter((id) => id !== member.id),
            )
          }
        />
      ))}
      <FormOutcome>
        {attended.length} of {eligibleMembers.length} members attended (
        {availabilityRate(attended.length, eligibleMembers.length)}%).
      </FormOutcome>
    </div>
  );
}

export function DisableAutomaticSession() {
  return (
    <PreviewAction
      label="Turn off a date"
      title="Turn off the automatic session"
      description="No session is created automatically on the date you choose. You can still add one by hand."
      saveLabel="Turn off this date"
      variant="outline"
    >
      <DisableDateForm />
    </PreviewAction>
  );
}

function DisableDateForm() {
  const [date, setDate] = useState("");
  const existing = previewSessions.find(
    (session) => session.date === date && session.status !== "cancelled",
  );
  const error = previewDisabledDates.includes(date)
    ? "Automatic sessions are already off for this date."
    : existing
      ? "A session already exists on this date. Cancel it from the schedule instead."
      : null;
  return (
    <div className="space-y-4">
      <TextField
        label="Date"
        type="date"
        value={date}
        onChange={(event) => setDate(event.target.value)}
      />
      <FormOutcome error={error} />
    </div>
  );
}
