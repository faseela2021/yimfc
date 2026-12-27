import { useState } from "react";
import { ClubAction, FormOutcome } from "./club-action";
import { DataTable, memberOptions, PanelHeader, SelectField, TextField } from "./fields";
import { MemberLink } from "./member-link";
import { useClub } from "@/hooks/use-club";
import { deleteThulli, saveThulli } from "@/lib/club-actions";
import { findMember, shortDate, type ThulliContribution } from "@/lib/club-data";
import { PAYMENT_METHODS, sar, thulliError } from "@/lib/club-rules";

export function ThulliHeading() {
  return (
    <>
      <span lang="ml" className="font-malayalam text-base leading-normal">
        തുള്ളി
      </span>{" "}
      · Thulli charity
    </>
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
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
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
          { label: "Notes", className: "hidden sm:table-cell" },
          { label: "Actions" },
        ]}
      >
        {rows.map((row) => (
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
  const { members, today } = useClub();
  const [amount, setAmount] = useState(String(row?.amount ?? ""));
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
    </div>
  );
}
