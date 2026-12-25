import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CheckField, FormOutcome, PanelHeader, TextField } from "@/components/club/fields";
import { Workspace } from "@/components/club/workspace";
import { Button } from "@/components/ui/button";
import { meta, MONTHLY_FEE, sar, sessionTimeError } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export const Route = createFileRoute("/settings")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("Club settings", "Club name, grounds, registration fee and session times."),
  component: SettingsPage,
});

function SettingsPage() {
  const { data: settings } = useSuspenseQuery(clubSettingsQuery());
  const [name, setName] = useState(settings.club_name);
  const [fee, setFee] = useState(String(settings.registration_fee));
  const [start, setStart] = useState(settings.session_start.slice(0, 5));
  const [end, setEnd] = useState(settings.session_end.slice(0, 5));
  const [auto, setAuto] = useState(settings.auto_sessions);
  const error = !name.trim()
    ? "Enter a club name."
    : fee === "" || !(Number(fee) >= 0)
      ? "Registration fee must be zero or more."
      : sessionTimeError(start, end);
  return (
    <Workspace
      title="Club settings"
      subtitle="These are the club's current settings. You can try changes here, but they are not saved in the preview."
    >
      <form className="max-w-2xl space-y-6" onSubmit={(event) => event.preventDefault()}>
        <div className="panel">
          <PanelHeader title="Club" />
          <div className="space-y-4 p-5">
            <TextField
              label="Club name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Home ground" defaultValue={settings.home_ground} />
              <TextField label="Big ground (Friday matches)" defaultValue={settings.big_ground} />
            </div>
          </div>
        </div>
        <div className="panel">
          <PanelHeader title="Fees" />
          <div className="space-y-4 p-5">
            <TextField
              label="Registration fee (SAR)"
              type="number"
              min="0"
              step="0.01"
              value={fee}
              onChange={(event) => setFee(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              The monthly fee is fixed at {sar(MONTHLY_FEE)} per member. Match fees are set on each
              fixture.
            </p>
          </div>
        </div>
        <div className="panel">
          <PanelHeader title="Morning sessions" />
          <div className="space-y-4 p-5">
            <div className="grid grid-cols-2 gap-4">
              <TextField
                label="Default start"
                type="time"
                value={start}
                onChange={(event) => setStart(event.target.value)}
              />
              <TextField
                label="Default end"
                type="time"
                value={end}
                onChange={(event) => setEnd(event.target.value)}
              />
            </div>
            <CheckField
              label="Create a session automatically every day"
              checked={auto}
              onCheckedChange={setAuto}
            />
          </div>
        </div>
        <FormOutcome error={error} />
        <Button disabled className="h-auto min-h-9 whitespace-normal">
          Save settings (unavailable in preview)
        </Button>
      </form>
    </Workspace>
  );
}
