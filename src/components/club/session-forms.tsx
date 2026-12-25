import { useState } from "react";
import { ClubAction, FormOutcome } from "./club-action";
import { CheckField, TextField } from "./fields";
import { useClub } from "@/hooks/use-club";
import {
  addSession,
  cancelSession,
  editSession,
  saveAttendance,
  turnOffDate,
} from "@/lib/club-actions";
import {
  addDays,
  ATTENDANCE_DAYS,
  dayName,
  eligibleMembers,
  percentage,
  rateLabel,
  shortDate,
  type ClubMember,
  type ClubSession,
} from "@/lib/club-data";
import { sessionTimeError, timeLabel } from "@/lib/club-rules";

export type SessionDefaults = { start: string; end: string; ground: string };

export function AddSession({ defaults }: { defaults: SessionDefaults }) {
  return (
    <ClubAction
      label="Add session"
      title="Add a morning session"
      description="A session you add by hand replaces the automatic one for that date."
      saveLabel="Add session"
      savedMessage="Session added."
      onSave={addSession}
    >
      <SessionForm defaults={defaults} />
    </ClubAction>
  );
}

export function EditSession({ session }: { session: ClubSession }) {
  return (
    <ClubAction
      label="Edit"
      ariaLabel={`Edit session on ${shortDate(session.date)}`}
      title={`Edit ${dayName(session.date)}, ${shortDate(session.date)}`}
      description={
        session.status === "cancelled"
          ? "Saving puts this session back on the schedule."
          : undefined
      }
      saveLabel="Save session"
      savedMessage="Session saved."
      onSave={(form) => editSession(session, form)}
      size="sm"
      variant="outline"
    >
      <SessionForm defaults={session} session={session} />
    </ClubAction>
  );
}

export function SessionForm({
  defaults,
  session,
}: {
  defaults: SessionDefaults;
  session?: ClubSession;
}) {
  const { today, sessions } = useClub();
  const [date, setDate] = useState(session?.date ?? "");
  const [start, setStart] = useState(defaults.start);
  const [end, setEnd] = useState(defaults.end);
  const [replace, setReplace] = useState(false);
  const existing = sessions.find((other) => other.date === date && other.id !== session?.id);
  const error =
    sessionTimeError(start, end) ??
    (existing && !replace ? "A session already exists on this date. Confirm to replace it." : null);
  return (
    <div className="space-y-4">
      <TextField
        label="Date"
        name="date"
        type="date"
        required
        min={addDays(today, -ATTENDANCE_DAYS)}
        disabled={session !== undefined}
        value={date}
        onChange={(event) => {
          setDate(event.target.value);
          setReplace(false);
        }}
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField
          label="Starts"
          name="start"
          type="time"
          value={start}
          onChange={(event) => setStart(event.target.value)}
        />
        <TextField
          label="Ends"
          name="end"
          type="time"
          value={end}
          onChange={(event) => setEnd(event.target.value)}
        />
      </div>
      <TextField label="Ground" name="ground" required defaultValue={defaults.ground} />
      {existing && (
        <CheckField
          label="Replace the existing session"
          name="replace"
          detail={`${timeLabel(existing.start)} – ${timeLabel(existing.end)}, ${existing.source}, ${existing.status}`}
          checked={replace}
          onCheckedChange={setReplace}
        />
      )}
      <FormOutcome error={error} />
    </div>
  );
}

export function CancelSession({ session }: { session: ClubSession }) {
  return (
    <ClubAction
      label="Cancel"
      ariaLabel={`Cancel session on ${shortDate(session.date)}`}
      title={`Cancel ${dayName(session.date)}, ${shortDate(session.date)}?`}
      description="The session stays on the schedule as cancelled and does not count towards attendance."
      saveLabel="Cancel session"
      savedMessage="Session cancelled."
      onSave={() => cancelSession(session.id)}
      size="sm"
      variant="outline"
    />
  );
}

export function TakeAttendance({ session }: { session: ClubSession }) {
  const members = eligibleMembers(useClub());
  return (
    <ClubAction
      label="Attendance"
      ariaLabel={`Attendance on ${shortDate(session.date)}`}
      title={`Attendance, ${dayName(session.date)}, ${shortDate(session.date)}`}
      saveLabel="Save attendance"
      savedMessage="Attendance saved."
      onSave={(form) => saveAttendance(session.id, members, form)}
      size="sm"
      variant="outline"
    >
      <AttendanceForm session={session} members={members} />
    </ClubAction>
  );
}

function AttendanceForm({ session, members }: { session: ClubSession; members: ClubMember[] }) {
  const [attended, setAttended] = useState(
    session.attended.filter((id) => members.some((member) => member.id === id)),
  );
  return (
    <div className="space-y-2">
      {members.map((member) => (
        <CheckField
          key={member.id}
          label={member.name}
          name="attended"
          value={member.id}
          checked={attended.includes(member.id)}
          onCheckedChange={(checked) =>
            setAttended(
              checked ? [...attended, member.id] : attended.filter((id) => id !== member.id),
            )
          }
        />
      ))}
      <FormOutcome>
        {members.length === 0
          ? "No members can attend yet. Approve them and confirm their registration payment first."
          : `${attended.length} of ${members.length} members attended (${rateLabel(percentage(attended.length, members.length))}).`}
      </FormOutcome>
    </div>
  );
}

export function DisableAutomaticSession() {
  return (
    <ClubAction
      label="Turn off a date"
      title="Turn off the automatic session"
      description="No session is created automatically on the date you choose. You can still add one by hand."
      saveLabel="Turn off this date"
      savedMessage="Automatic session turned off."
      onSave={turnOffDate}
      variant="outline"
    >
      <DisableDateForm />
    </ClubAction>
  );
}

function DisableDateForm() {
  const { today, sessions, disabledDates } = useClub();
  const [date, setDate] = useState("");
  const existing = sessions.find(
    (session) => session.date === date && session.status !== "cancelled",
  );
  const error = disabledDates.includes(date)
    ? "Automatic sessions are already off for this date."
    : existing
      ? "A session already exists on this date. Cancel it from the schedule instead."
      : null;
  return (
    <div className="space-y-4">
      <TextField
        label="Date"
        name="date"
        type="date"
        required
        min={today}
        value={date}
        onChange={(event) => setDate(event.target.value)}
      />
      <FormOutcome error={error} />
    </div>
  );
}
