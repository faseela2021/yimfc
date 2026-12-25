import { useState } from "react";
import { CheckField, FormOutcome, SelectField, TextField } from "./fields";
import { PreviewAction } from "./workspace";
import { previewMember, PREVIEW_VIEWER_ID, type PreviewFixture } from "@/lib/club-preview";
import { fixtureCapError, sar, squadError } from "@/lib/club-rules";

export function confirmedPlayers(fixture: PreviewFixture) {
  return fixture.players.filter((player) => player.confirmed);
}

export function AddFixture({ bigGround }: { bigGround: string }) {
  return (
    <PreviewAction
      label="Add fixture"
      title="Add a match or tournament"
      description="Members can mark their availability once the fixture is posted."
      saveLabel="Post fixture"
    >
      <FixtureForm bigGround={bigGround} />
    </PreviewAction>
  );
}

export function EditFixture({ fixture }: { fixture: PreviewFixture }) {
  return (
    <PreviewAction
      label="Edit"
      ariaLabel={`Edit ${fixture.opponent}`}
      title={`Edit ${fixture.opponent}`}
      saveLabel="Save fixture"
      size="sm"
      variant="outline"
    >
      <FixtureForm bigGround={fixture.ground} fixture={fixture} />
    </PreviewAction>
  );
}

export function FixtureForm({
  bigGround,
  fixture,
}: {
  bigGround: string;
  fixture?: PreviewFixture;
}) {
  const confirmed = fixture ? confirmedPlayers(fixture).length : 0;
  const [kind, setKind] = useState<string>(fixture?.kind ?? "friday");
  const [cap, setCap] = useState(String(fixture?.cap ?? 16));
  const feesLocked = confirmed > 0;
  return (
    <div className="space-y-4">
      <SelectField
        label="Type"
        options={[
          { value: "friday", label: "Friday match" },
          { value: "tournament", label: "Tournament" },
        ]}
        value={kind}
        onValueChange={setKind}
        disabled={feesLocked}
      />
      <TextField
        label={kind === "tournament" ? "Tournament name" : "Opponent"}
        defaultValue={fixture?.opponent}
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Date" type="date" defaultValue={fixture?.date} />
        <TextField label="Kickoff" type="time" defaultValue={fixture?.time ?? "06:00"} />
      </div>
      <TextField label="Ground" defaultValue={bigGround} />
      <div className="grid grid-cols-3 gap-4">
        <TextField
          label="Squad cap"
          type="number"
          min="1"
          value={cap}
          onChange={(event) => setCap(event.target.value)}
        />
        <TextField
          label="Fee (SAR)"
          type="number"
          min="0"
          defaultValue={fixture?.fee ?? 5}
          disabled={feesLocked}
        />
        <TextField
          label="No-show (SAR)"
          type="number"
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

export function CancelFixture({ fixture }: { fixture: PreviewFixture }) {
  return (
    <PreviewAction
      label="Cancel"
      ariaLabel={`Cancel ${fixture.opponent}`}
      title={`Cancel ${fixture.opponent}?`}
      description="Match fees and penalties charged for this fixture are removed."
      saveLabel="Cancel fixture"
      size="sm"
      variant="outline"
    />
  );
}

export function MarkAvailability({ fixture }: { fixture: PreviewFixture }) {
  const available = fixture.players.some((player) => player.memberId === PREVIEW_VIEWER_ID);
  return (
    <PreviewAction
      label={available ? "You're available" : "Mark availability"}
      ariaLabel={`Your availability for ${fixture.opponent}`}
      title={`Can you play ${fixture.opponent}?`}
      description={`Players confirmed in the squad pay ${sar(fixture.fee)}. Confirmed players who don't show up are charged ${sar(fixture.penalty)} more.`}
      saveLabel="Save availability"
      size="sm"
      variant={available ? "secondary" : "default"}
    >
      <SelectField
        label="Your availability"
        options={[
          { value: "yes", label: "I can play" },
          { value: "no", label: "I can't play" },
        ]}
        defaultValue={available ? "yes" : "no"}
      />
    </PreviewAction>
  );
}

export function ConfirmSquad({ fixture }: { fixture: PreviewFixture }) {
  return (
    <PreviewAction
      label="Confirm squad"
      ariaLabel={`Confirm squad for ${fixture.opponent}`}
      title={`Squad for ${fixture.opponent}`}
      description={`Choose up to ${fixture.cap} of the available players.`}
      saveLabel="Confirm squad"
      size="sm"
      variant="outline"
    >
      <SquadForm fixture={fixture} />
    </PreviewAction>
  );
}

export function SquadForm({ fixture }: { fixture: PreviewFixture }) {
  const before = confirmedPlayers(fixture).map((player) => player.memberId);
  const [squad, setSquad] = useState(before);
  const added = squad.filter((id) => !before.includes(id)).length;
  const removed = before.filter((id) => !squad.includes(id)).length;
  return (
    <div className="space-y-2">
      {fixture.players.map(({ memberId }) => (
        <CheckField
          key={memberId}
          label={previewMember(memberId)?.name}
          detail={previewMember(memberId)?.position}
          checked={squad.includes(memberId)}
          onCheckedChange={(checked) =>
            setSquad(checked ? [...squad, memberId] : squad.filter((id) => id !== memberId))
          }
        />
      ))}
      <FormOutcome error={squadError(squad.length, fixture.cap)}>
        {squad.length} of {fixture.cap} places filled.
        {added > 0 && ` ${sar(fixture.fee)} is charged to each of ${added} new.`}
        {removed > 0 && ` The fee is removed for ${removed} dropped.`}
      </FormOutcome>
    </div>
  );
}

export function RecordNoShows({ fixture }: { fixture: PreviewFixture }) {
  return (
    <PreviewAction
      label="No-shows"
      ariaLabel={`No-shows for ${fixture.opponent}`}
      title={`No-shows for ${fixture.opponent}`}
      description="Only confirmed players can receive a no-show penalty."
      saveLabel="Save no-shows"
      size="sm"
      variant="outline"
    >
      <NoShowForm fixture={fixture} />
    </PreviewAction>
  );
}

function NoShowForm({ fixture }: { fixture: PreviewFixture }) {
  const confirmed = confirmedPlayers(fixture);
  const [noShows, setNoShows] = useState(
    confirmed.filter((player) => player.noShow).map((player) => player.memberId),
  );
  return (
    <div className="space-y-2">
      {confirmed.map(({ memberId }) => (
        <CheckField
          key={memberId}
          label={`${previewMember(memberId)?.name} did not show up`}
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
