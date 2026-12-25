import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { useSuspenseQuery } from "@tanstack/react-query";
import { FormOutcome } from "@/components/club/club-action";
import { ClubGate } from "@/components/club/club-gate";
import { CheckField, PanelHeader, TextField } from "@/components/club/fields";
import { Workspace } from "@/components/club/workspace";
import { Button } from "@/components/ui/button";
import { useClub, useSave } from "@/hooks/use-club";
import { saveSettings } from "@/lib/club-actions";
import { meta, MONTHLY_FEE, sar, sessionTimeError } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export const Route = createFileRoute("/settings")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("Club settings", "Club name, grounds, registration fee and session times."),
  component: () => (
    <ClubGate title="Club settings" adminOnly>
      <SettingsPage />
    </ClubGate>
  ),
});

function SettingsPage() {
  const { data: settings } = useSuspenseQuery(clubSettingsQuery());
  const sample = useClub().mode === "sample";
  const { save, saving, error: saveError } = useSave();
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
      subtitle={
        sample
          ? "These are the club's current settings. You can try changes here, but they are not saved in the preview."
          : "Changes apply to the whole club as soon as you save."
      }
    >
      <form
        className="max-w-2xl space-y-6"
        onSubmit={async (event) => {
          event.preventDefault();
          if (sample || saving || error) return;
          const form = new FormData(event.currentTarget);
          if (await save(() => saveSettings(form))) toast.success("Settings saved.");
        }}
      >
        <div className="panel">
          <PanelHeader title="Club" />
          <div className="space-y-4 p-5">
            <TextField
              label="Club name"
              name="club_name"
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Home ground"
                name="home_ground"
                required
                defaultValue={settings.home_ground}
              />
              <TextField
                label="Big ground (Friday matches)"
                name="big_ground"
                required
                defaultValue={settings.big_ground}
              />
            </div>
          </div>
        </div>
        <div className="panel">
          <PanelHeader title="Fees" />
          <div className="space-y-4 p-5">
            <TextField
              label="Registration fee (SAR)"
              name="registration_fee"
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
                name="start"
                type="time"
                value={start}
                onChange={(event) => setStart(event.target.value)}
              />
              <TextField
                label="Default end"
                name="end"
                type="time"
                value={end}
                onChange={(event) => setEnd(event.target.value)}
              />
            </div>
            <CheckField
              label="Create a session automatically every day"
              name="auto_sessions"
              checked={auto}
              onCheckedChange={setAuto}
            />
          </div>
        </div>
        <FormOutcome error={error ?? saveError} />
        <Button
          type="submit"
          disabled={sample || saving || error !== null}
          className="h-auto min-h-9 whitespace-normal"
        >
          {sample ? "Save settings (unavailable in preview)" : saving ? "Saving…" : "Save settings"}
        </Button>
      </form>
    </Workspace>
  );
}
