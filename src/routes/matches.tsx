import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ClubGate } from "@/components/club/club-gate";
import { DataTable, FilterChips } from "@/components/club/fields";
import {
  AddFixture,
  CancelFixture,
  ConfirmSquad,
  EditFixture,
  MarkAvailability,
  RecordResult,
} from "@/components/club/match-forms";
import { MemberLink } from "@/components/club/member-link";
import { StatusBadge, Workspace } from "@/components/club/workspace";
import { useClub } from "@/hooks/use-club";
import { confirmedPlayers, dayName, shortDate, type ClubFixture } from "@/lib/club-data";
import { meta, sar, timeLabel } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export const Route = createFileRoute("/matches")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("Matches & tournaments", "Fixtures, availability, squads and match fees."),
  component: () => (
    <ClubGate title="Matches & tournaments">
      <MatchesPage />
    </ClubGate>
  ),
});

function MatchesPage() {
  const { data: settings } = useSuspenseQuery(clubSettingsQuery());
  const { fixtures, viewer } = useClub();
  const [kind, setKind] = useState<"all" | ClubFixture["kind"]>("all");
  const shown = fixtures.filter((fixture) => kind === "all" || fixture.kind === kind);
  return (
    <Workspace
      title="Matches & tournaments"
      subtitle={
        viewer.isAdmin
          ? "Post fixtures, see who can play and confirm the squad."
          : "See what’s coming up and say whether you can play."
      }
      action={
        viewer.isAdmin && (
          <AddFixture
            bigGround={settings.big_ground}
            fees={{ friday: settings.friday_match_fee, tournament: settings.tournament_fee }}
          />
        )
      }
    >
      <FilterChips
        label="Filter by type"
        value={kind}
        onChange={setKind}
        options={[
          { value: "all", label: "All" },
          { value: "friday", label: "Friday matches" },
          { value: "tournament", label: "Tournaments" },
        ]}
      />
      {shown.length === 0 && (
        <p className="panel mt-5 p-6 text-xs text-muted-foreground">No fixtures yet.</p>
      )}
      <div className="mt-5 grid items-start gap-6 xl:grid-cols-2">
        {shown.map((fixture) => (
          <FixtureCard key={fixture.id} fixture={fixture} />
        ))}
      </div>
    </Workspace>
  );
}

function FixtureCard({ fixture }: { fixture: ClubFixture }) {
  const { today, viewer } = useClub();
  const isAdmin = viewer.isAdmin;
  const confirmed = confirmedPlayers(fixture).length;
  const available = fixture.players.filter((player) => player.available);
  // Members can read only their own answer, so squad and availability counts are for admins.
  const facts = [
    isAdmin ? ["Squad", `${confirmed} of ${fixture.cap}`] : ["Squad size", fixture.cap],
    ...(isAdmin ? [["Available", available.length]] : []),
    ["Player fee", sar(fixture.fee)],
    ["No-show penalty", sar(fixture.penalty)],
  ];
  const upcoming = fixture.status === "upcoming";
  return (
    <section className="panel overflow-hidden">
      <div className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">
            {fixture.kind === "friday" && "vs "}
            {fixture.opponent}
          </h2>
          <StatusBadge status={fixture.status} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {fixture.kind === "friday" ? "Friday match" : "Tournament"} · {dayName(fixture.date)},{" "}
          {shortDate(fixture.date)} · {timeLabel(fixture.time)}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{fixture.ground}</p>
        <dl className="mt-5 grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-[11px] text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-sm font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          {upcoming && <MarkAvailability fixture={fixture} />}
          {isAdmin && upcoming && <ConfirmSquad fixture={fixture} />}
          {isAdmin && fixture.status !== "cancelled" && confirmed > 0 && fixture.date <= today && (
            <RecordResult fixture={fixture} />
          )}
          {isAdmin && upcoming && <EditFixture fixture={fixture} />}
          {isAdmin && upcoming && <CancelFixture fixture={fixture} />}
        </div>
      </div>
      {isAdmin && (
        <div className="border-t">
          <DataTable
            empty={available.length === 0 && "Nobody has marked themselves available yet."}
            columns={[{ label: "Available players" }, { label: "Squad" }]}
          >
            {available.map((player) => (
              <tr key={player.memberId}>
                <td>
                  <MemberLink memberId={player.memberId} />
                </td>
                <td>
                  {player.noShow ? (
                    <StatusBadge status="no-show" />
                  ) : player.confirmed ? (
                    <StatusBadge status="confirmed" />
                  ) : (
                    <span className="text-muted-foreground">Not confirmed</span>
                  )}
                </td>
              </tr>
            ))}
          </DataTable>
        </div>
      )}
    </section>
  );
}
