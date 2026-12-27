import { useState } from "react";
import { ClubAction, FormOutcome } from "./club-action";
import { CheckField, SelectField, TextField } from "./fields";
import { useClub } from "@/hooks/use-club";
import {
  cancelFixture,
  saveAvailability,
  saveFixture,
  saveResult,
  saveSquad,
} from "@/lib/club-actions";
import {
  confirmedPlayers,
  findMember,
  isEligible,
  squadCandidates,
  type ClubFixture,
} from "@/lib/club-data";
import { fixtureCapError, sar, squadError } from "@/lib/club-rules";

type StandardFees = Record<ClubFixture["kind"], number>;

export function AddFixture({ bigGround, fees }: { bigGround: string; fees: StandardFees }) {
  return (
    <ClubAction
      label="Add fixture"
      title="Add a match or tournament"
      description="Members can mark their availability once the fixture is posted."
      saveLabel="Post fixture"
      savedMessage="Fixture posted."
      onSave={(form) => saveFixture(form)}
    >
      <FixtureForm bigGround={bigGround} fees={fees} />
    </ClubAction>
  );
}

export function EditFixture({ fixture }: { fixture: ClubFixture }) {
  return (
    <ClubAction
      label="Edit"
      ariaLabel={`Edit ${fixture.opponent}`}
      title={`Edit ${fixture.opponent}`}
      saveLabel="Save fixture"
      savedMessage="Fixture saved."
      onSave={(form) => saveFixture(form, fixture)}
      size="sm"
      variant="outline"
    >
      <FixtureForm bigGround={fixture.ground} fixture={fixture} />
    </ClubAction>
  );
}

export function FixtureForm({
  bigGround,
  fees,
  fixture,
}: {
  bigGround: string;
  /** The fees in Club settings, which a new fixture starts from. */
  fees?: StandardFees;
  fixture?: ClubFixture;
}) {
  const confirmed = fixture ? confirmedPlayers(fixture).length : 0;
  const [kind, setKind] = useState<ClubFixture["kind"]>(fixture?.kind ?? "friday");
  const [fee, setFee] = useState(String(fixture?.fee ?? fees?.friday ?? 0));
  const [cap, setCap] = useState(String(fixture?.cap ?? 16));
  const feesLocked = confirmed > 0;
  return (
    <div className="space-y-4">
      <SelectField
        label="Type"
        name="kind"
        options={[
          { value: "friday", label: "Friday match" },
          { value: "tournament", label: "Tournament" },
        ]}
        value={kind}
        onValueChange={(value) => {
          const next = value as ClubFixture["kind"];
          setKind(next);
          if (fees) setFee(String(fees[next]));
        }}
        disabled={feesLocked}
      />
      <TextField
        label={kind === "tournament" ? "Tournament name" : "Opponent"}
        name="opponent"
        required
        maxLength={80}
        defaultValue={fixture?.opponent}
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Date" name="date" type="date" required defaultValue={fixture?.date} />
        <TextField
          label="Kickoff"
          name="time"
          type="time"
          required
          defaultValue={fixture?.time ?? "06:00"}
        />
      </div>
      <TextField label="Ground" name="ground" required defaultValue={bigGround} />
      <div className="grid grid-cols-3 gap-4">
        <TextField
          label="Squad cap"
          name="cap"
          type="number"
          min="1"
          value={cap}
          onChange={(event) => setCap(event.target.value)}
        />
        <TextField
          label="Fee (SAR)"
          name="fee"
          type="number"
          step="0.01"
          required
          min="0"
          value={fee}
          onChange={(event) => setFee(event.target.value)}
          disabled={feesLocked}
        />
        <TextField
          label="No-show (SAR)"
          name="penalty"
          type="number"
          step="0.01"
          required
          min="0"
          defaultValue={fixture?.penalty ?? 10}
          disabled={feesLocked}
        />
      </div>
      <FormOutcome error={fixtureCapError(Number(cap), confirmed)}>
        {feesLocked && "The type and fees are fixed because players are already confirmed."}
      </FormOutcome>
    </div>
  );
}

export function CancelFixture({ fixture }: { fixture: ClubFixture }) {
  return (
    <ClubAction
      label="Cancel"
      ariaLabel={`Cancel ${fixture.opponent}`}
      title={`Cancel ${fixture.opponent}?`}
      description="Match fees and penalties charged for this fixture are removed."
      saveLabel="Cancel fixture"
      savedMessage="Fixture cancelled."
      onSave={() => cancelFixture(fixture.id)}
      size="sm"
      variant="outline"
    />
  );
}

export function MarkAvailability({ fixture }: { fixture: ClubFixture }) {
  const club = useClub();
  const viewer = findMember(club, club.viewer.memberId);
  if (!viewer || !isEligible(viewer)) return null;
  const mine = fixture.players.find((player) => player.memberId === viewer.id);
  const available = mine?.available ?? false;
  if (mine?.confirmed)
    return (
      <span className="self-center text-xs font-medium text-primary">You’re in the squad</span>
    );
  return (
    <ClubAction
      label={available ? "You're available" : mine ? "You can't play" : "Mark availability"}
      ariaLabel={`Your availability for ${fixture.opponent}`}
      title={`Can you play ${fixture.opponent}?`}
      description={`Players confirmed in the squad pay ${sar(fixture.fee)}. Confirmed players who don't show up are charged ${sar(fixture.penalty)} more.`}
      saveLabel="Save availability"
      savedMessage="Availability saved."
      onSave={(form) => saveAvailability(fixture.id, viewer.id, form)}
      size="sm"
      variant={available ? "secondary" : "default"}
    >
      <SelectField
        label="Your availability"
        name="available"
        options={[
          { value: "yes", label: "I can play" },
          { value: "no", label: "I can't play" },
        ]}
        defaultValue={mine && !available ? "no" : "yes"}
      />
    </ClubAction>
  );
}

export function ConfirmSquad({ fixture }: { fixture: ClubFixture }) {
  return (
    <ClubAction
      label="Confirm squad"
      ariaLabel={`Confirm squad for ${fixture.opponent}`}
      title={`Squad for ${fixture.opponent}`}
      description={`Choose up to ${fixture.cap} players. Leave out anyone who isn't playing.`}
      saveLabel="Confirm squad"
      savedMessage="Squad saved."
      onSave={(form) => saveSquad(fixture, form)}
      size="sm"
      variant="outline"
    >
      <SquadForm fixture={fixture} />
    </ClubAction>
  );
}

export function SquadForm({ fixture }: { fixture: ClubFixture }) {
  const club = useClub();
  const candidates = squadCandidates(club, fixture);
  const before = confirmedPlayers(fixture).map((player) => player.memberId);
  const [squad, setSquad] = useState(before);
  const added = squad.filter((id) => !before.includes(id)).length;
  const removed = before.filter((id) => !squad.includes(id)).length;
  return (
    <div className="space-y-2">
      {candidates.map(({ id: memberId, name }) => (
        <CheckField
          key={memberId}
          label={name}
          detail={
            fixture.players.some((player) => player.memberId === memberId)
              ? "Marked available"
              : "Hasn't answered"
          }
          name="squad"
          value={memberId}
          checked={squad.includes(memberId)}
          onCheckedChange={(checked) =>
            setSquad(checked ? [...squad, memberId] : squad.filter((id) => id !== memberId))
          }
        />
      ))}
      <FormOutcome error={squadError(squad.length, fixture.cap)}>
        {candidates.length === 0 && "No members can play yet. "}
        {squad.length} of {fixture.cap} places filled.
        {added > 0 && ` ${sar(fixture.fee)} is charged to each of ${added} new.`}
        {removed > 0 && ` The fee is removed for ${removed} dropped.`}
      </FormOutcome>
    </div>
  );
}

export function RecordResult({ fixture }: { fixture: ClubFixture }) {
  return (
    <ClubAction
      label="Record no-shows"
      ariaLabel={`No-shows for ${fixture.opponent}`}
      title={`No-shows for ${fixture.opponent}`}
      description="Saving marks the match as played, even if everyone showed up."
      saveLabel="Save and mark as played"
      savedMessage="Match marked as played."
      onSave={(form) => saveResult(fixture, form)}
      size="sm"
      variant="outline"
    >
      <NoShowForm fixture={fixture} />
    </ClubAction>
  );
}

function NoShowForm({ fixture }: { fixture: ClubFixture }) {
  const club = useClub();
  const confirmed = confirmedPlayers(fixture);
  const [noShows, setNoShows] = useState(
    confirmed.filter((player) => player.noShow).map((player) => player.memberId),
  );
  return (
    <div className="space-y-2">
      {confirmed.map(({ memberId }) => (
        <CheckField
          key={memberId}
          label={`${findMember(club, memberId)?.name ?? "Member"} did not show up`}
          name="no_show"
          value={memberId}
          checked={noShows.includes(memberId)}
          onCheckedChange={(checked) =>
            setNoShows(checked ? [...noShows, memberId] : noShows.filter((id) => id !== memberId))
          }
        />
      ))}
      <FormOutcome>
        {noShows.length === 0
          ? "No penalties for this match."
          : `${sar(fixture.penalty)} penalty each, ${sar(fixture.penalty * noShows.length)} in total.`}
      </FormOutcome>
    </div>
  );
}
