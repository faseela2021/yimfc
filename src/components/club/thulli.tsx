import { useState } from "react";
import { HeartHandshake } from "lucide-react";
import { ClubAction, FormOutcome } from "./club-action";
import { DataTable, memberOptions, PanelHeader, SelectField, TextField } from "./fields";
import { MemberLink } from "./member-link";
import { StatusBadge } from "./status-badge";
import { useClub } from "@/hooks/use-club";
import { confirmThulli, contributeThulli, deleteThulli, saveThulli } from "@/lib/club-actions";
import { findMember, isEligible, shortDate, type ThulliContribution } from "@/lib/club-data";
import { PAYMENT_METHODS, sar, thulliError } from "@/lib/club-rules";
import { cn } from "@/lib/utils";

function ThulliName({ className }: { className: string }) {
  return (
    <span lang="ml" className={cn("font-malayalam leading-normal", className)}>
      തുള്ളി
    </span>
  );
}

export function ThulliHeading() {
  return (
    <>
      <ThulliName className="text-base" /> · Thulli charity
    </>
  );
}

/** The header button with which approved members send in their own contribution. */
export function ContributeThulli() {
  const club = useClub();
  const viewer = findMember(club, club.viewer.memberId);
  if (!viewer || !isEligible(viewer)) return null;
  return (
    <ClubAction
      label={
        <>
          <HeartHandshake /> <ThulliName className="text-sm" />
          <span className="hidden sm:inline">Contribute</span>
        </>
      }
      ariaLabel="Contribute to Thulli"
      title="Contribute to Thulli"
      description="Give the money to a club admin, then tell the club about it here. Only you and the club admins can see your contribution."
      saveLabel="Send contribution"
      savedMessage="Thank you! A club admin will confirm your contribution."
      onSave={(form) => contributeThulli(viewer.id, form)}
      variant="secondary"
    >
      <div className="space-y-4">
        <ThulliDetails latest={club.today} />
      </div>
    </ClubAction>
  );
}

export function RecordThulli() {
  return (
    <ClubAction
      label="Record Thulli"
      title="Record a Thulli contribution"
      description="Charity given by a member. It is kept apart from fees and never changes what they owe."
      saveLabel="Record contribution"
      savedMessage="Thulli contribution recorded."
      onSave={(form) => saveThulli(form)}
      variant="outline"
    >
      <ThulliForm />
    </ClubAction>
  );
}

export function ThulliPanel({ rows, filtered }: { rows: ThulliContribution[]; filtered: boolean }) {
  const pending = rows.filter((row) => row.status === "pending");
  const confirmed = rows.filter((row) => row.status === "confirmed");
  const total = confirmed.reduce((sum, row) => sum + row.amount, 0);
  return (
    <section className="panel mb-6 overflow-hidden">
      <PanelHeader
        title={<ThulliHeading />}
        detail={
          filtered
            ? "Only the contributions that match your dates and member"
            : "Charity given by members, kept apart from fees"
        }
        action={
          <p className="text-right text-[11px] text-muted-foreground">
            Total given
            <strong className="block font-display text-lg text-foreground">{sar(total)}</strong>
            {pending.length > 0 && `${pending.length} waiting for you to confirm`}
          </p>
        }
      />
      <DataTable
        empty={
          rows.length === 0 &&
          (filtered
            ? "No Thulli contributions match these filters."
            : "No Thulli contributions yet.")
        }
        columns={[
          { label: "Member" },
          { label: "Amount" },
          { label: "Status", className: "hidden sm:table-cell" },
          { label: "Notes", className: "hidden sm:table-cell" },
          { label: "Actions" },
        ]}
      >
        {[...pending, ...confirmed].map((row) => (
          <tr key={row.id}>
            <td>
              <MemberLink memberId={row.memberId} showAvatar={false} />
            </td>
            <td>
              <span className="font-semibold">{sar(row.amount)}</span>
              <span className="mt-1 block text-[11px] text-muted-foreground">
                {shortDate(row.date)} · {row.method}
              </span>
            </td>
            <td className="hidden sm:table-cell">
              <StatusBadge status={row.status} />
            </td>
            <td className="hidden break-words sm:table-cell">{row.notes || "–"}</td>
            <td>
              <ThulliActions row={row} />
            </td>
          </tr>
        ))}
      </DataTable>
    </section>
  );
}

function ThulliActions({ row }: { row: ThulliContribution }) {
  const club = useClub();
  const name = `${sar(row.amount)} from ${findMember(club, row.memberId)?.name ?? "Member"}`;
  return (
    <div className="flex flex-wrap gap-2">
      {row.status === "pending" && (
        <ClubAction
          label="Confirm"
          ariaLabel={`Confirm Thulli contribution, ${name}`}
          title="Has this Thulli contribution arrived?"
          description={`${name}, given on ${shortDate(row.date)} (${row.method}). It counts in the total once you confirm it.`}
          saveLabel="Confirm contribution"
          savedMessage="Thulli contribution confirmed."
          onSave={() => confirmThulli(row.id)}
          size="sm"
        />
      )}
      <ClubAction
        label="Edit"
        ariaLabel={`Edit Thulli contribution, ${name}`}
        title="Edit Thulli contribution"
        saveLabel="Save contribution"
        savedMessage="Thulli contribution saved."
        onSave={(form) => saveThulli(form, row.id)}
        size="sm"
        variant="outline"
      >
        <ThulliForm row={row} />
      </ClubAction>
      <ClubAction
        label="Delete"
        ariaLabel={`Delete Thulli contribution, ${name}`}
        title="Delete this Thulli contribution?"
        description={`${name} on ${shortDate(row.date)} will be removed from the club's records.`}
        saveLabel="Delete contribution"
        savedMessage="Thulli contribution deleted."
        onSave={() => deleteThulli(row.id)}
        size="sm"
        variant="outline"
      />
    </div>
  );
}

export function ThulliForm({ row }: { row?: ThulliContribution }) {
  const { members } = useClub();
  return (
    <div className="space-y-4">
      <SelectField
        label="Member"
        name="member_id"
        options={memberOptions(
          members.filter((member) => member.status !== "rejected" || member.id === row?.memberId),
        )}
        defaultValue={row?.memberId}
      />
      <ThulliDetails row={row} />
    </div>
  );
}

function ThulliDetails({ row, latest }: { row?: ThulliContribution | undefined; latest?: string }) {
  const { today } = useClub();
  const [amount, setAmount] = useState(String(row?.amount ?? ""));
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          label="Amount (SAR)"
          name="amount"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          required
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
        <TextField
          label="Date given"
          name="date"
          type="date"
          required
          max={latest}
          defaultValue={row?.date ?? today}
        />
        <SelectField
          label="Method"
          name="method"
          options={PAYMENT_METHODS}
          defaultValue={row?.method}
        />
      </div>
      <TextField
        label="Notes (optional)"
        name="notes"
        maxLength={200}
        autoComplete="off"
        defaultValue={row?.notes}
      />
      <FormOutcome error={amount === "" ? null : thulliError(Number(amount))} />
    </>
  );
}
