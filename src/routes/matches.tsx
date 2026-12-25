import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { DataTable, FilterChips } from "@/components/club/fields";
import {
  AddFixture,
  CancelFixture,
  confirmedPlayers,
  ConfirmSquad,
  EditFixture,
  MarkAvailability,
  RecordNoShows,
} from "@/components/club/match-forms";
import { MemberLink } from "@/components/club/member-link";
import { StatusBadge, Workspace } from "@/components/club/workspace";
import { dayName, previewFixtures, shortDate, type PreviewFixture } from "@/lib/club-preview";
import { meta, sar, timeLabel } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export const Route = createFileRoute("/matches")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("Matches & tournaments", "Fixtures, availability, squads and match fees."),
  component: MatchesPage,
});

function MatchesPage() {
  const { data: settings } = useSuspenseQuery(clubSettingsQuery());
  const [kind, setKind] = useState<"all" | PreviewFixture["kind"]>("all");
  const shown = previewFixtures.filter((fixture) => kind === "all" || fixture.kind === kind);
  return (
    <Workspace
      title="Matches & tournaments"
      subtitle="Post fixtures, see who can play and confirm the squad."
      action={<AddFixture bigGround={settings.big_ground} />}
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
      <div className="mt-5 grid items-start gap-6 xl:grid-cols-2">
        {shown.map((fixture) => (
          <FixtureCard key={fixture.id} fixture={fixture} />
        ))}
      </div>
    </Workspace>
  );
}

function FixtureCard({ fixture }: { fixture: PreviewFixture }) {
  const confirmed = confirmedPlayers(fixture).length;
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
          {[
            ["Squad", `${confirmed} of ${fixture.cap}`],
            ["Available", fixture.players.length],
            ["Player fee", sar(fixture.fee)],
            ["No-show penalty", sar(fixture.penalty)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-[11px] text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-sm font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          {upcoming && <MarkAvailability fixture={fixture} />}
          {upcoming && <ConfirmSquad fixture={fixture} />}
          {confirmed > 0 && <RecordNoShows fixture={fixture} />}
          {upcoming && <EditFixture fixture={fixture} />}
          {upcoming && <CancelFixture fixture={fixture} />}
        </div>
      </div>
      <div className="border-t">
        <DataTable
          empty={fixture.players.length === 0 && "Nobody has marked themselves available yet."}
          columns={[{ label: "Available players" }, { label: "Squad" }]}
        >
          {fixture.players.map((player) => (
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
    </section>
  );
}
