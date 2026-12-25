import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  DataTable,
  FormOutcome,
  memberOptions,
  PanelHeader,
  SelectField,
  TextField,
} from "@/components/club/fields";
import { MemberLink } from "@/components/club/member-link";
import { PreviewAction, Workspace } from "@/components/club/workspace";
import {
  PREVIEW_TODAY,
  previewContributions,
  previewMember,
  previewMembers,
  shortDate,
  type PreviewContribution,
} from "@/lib/club-preview";
import { CONTRIBUTION_ITEMS, contributionError, meta, sar } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export const Route = createFileRoute("/equipment")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("Club contributions", "Footballs, bibs, cones, first-aid and jerseys given."),
  component: ContributionsPage,
});

function ContributionsPage() {
  const [item, setItem] = useState("");
  const [memberId, setMemberId] = useState("");
  const shown = previewContributions.filter(
    (row) => (!item || row.item === item) && (!memberId || row.memberId === memberId),
  );
  const totalValue = previewContributions.reduce((sum, row) => sum + row.value, 0);
  return (
    <Workspace
      title="Club contributions"
      subtitle={`Kit that members have given to the club, worth ${sar(totalValue)} so far.`}
      action={
        <PreviewAction
          label="Add contribution"
          title="Add a contribution"
          saveLabel="Add contribution"
        >
          <ContributionForm />
        </PreviewAction>
      }
    >
      <dl className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {CONTRIBUTION_ITEMS.map((name) => {
          const rows = previewContributions.filter((row) => row.item === name);
          return (
            <div key={name} className="panel p-5">
              <dt className="text-xs font-medium text-muted-foreground">{name}</dt>
              <dd className="mt-2 font-display text-2xl font-extrabold">
                {rows.reduce((sum, row) => sum + row.quantity, 0)}
              </dd>
              <dd className="mt-1 text-[11px] text-muted-foreground">
                Worth {sar(rows.reduce((sum, row) => sum + row.value, 0))}
              </dd>
            </div>
          );
        })}
      </dl>
      <div className="panel overflow-hidden">
        <PanelHeader
          title="All contributions"
          action={
            <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
              <SelectField
                label="Item"
                options={[{ value: "", label: "All items" }, ...CONTRIBUTION_ITEMS]}
                value={item}
                onValueChange={setItem}
              />
              <SelectField
                label="Member"
                options={[{ value: "", label: "All members" }, ...memberOptions()]}
                value={memberId}
                onValueChange={setMemberId}
              />
            </div>
          }
        />
        <DataTable
          empty={shown.length === 0 && "No contributions match these filters."}
          columns={[
            { label: "Member" },
            { label: "Item" },
            { label: "Value" },
            { label: "Date", className: "hidden sm:table-cell" },
            { label: "Actions" },
          ]}
        >
          {shown.map((row) => (
            <tr key={row.id}>
              <td>
                <MemberLink memberId={row.memberId} showAvatar={false} />
              </td>
              <td>
                {row.quantity} × {row.item}
              </td>
              <td className="whitespace-nowrap font-semibold">{sar(row.value)}</td>
              <td className="hidden sm:table-cell">{shortDate(row.date)}</td>
              <td>
                <ContributionActions contribution={row} />
              </td>
            </tr>
          ))}
        </DataTable>
      </div>
    </Workspace>
  );
}

function ContributionActions({ contribution }: { contribution: PreviewContribution }) {
  const name = `${contribution.quantity} × ${contribution.item} from ${previewMember(contribution.memberId)?.name}`;
  return (
    <div className="flex flex-wrap gap-2">
      <PreviewAction
        label="Edit"
        ariaLabel={`Edit ${name}`}
        title="Edit contribution"
        saveLabel="Save contribution"
        size="sm"
        variant="outline"
      >
        <ContributionForm contribution={contribution} />
      </PreviewAction>
      <PreviewAction
        label="Delete"
        ariaLabel={`Delete ${name}`}
        title="Delete this contribution?"
        description={`${name} will be removed from the club's records.`}
        saveLabel="Delete contribution"
        size="sm"
        variant="outline"
      />
    </div>
  );
}

function ContributionForm({ contribution }: { contribution?: PreviewContribution }) {
  const [quantity, setQuantity] = useState(String(contribution?.quantity ?? 1));
  const [value, setValue] = useState(String(contribution?.value ?? 0));
  return (
    <div className="space-y-4">
      <SelectField
        label="Member"
        options={memberOptions(previewMembers.filter((member) => member.status !== "rejected"))}
        defaultValue={contribution?.memberId}
      />
      <div className="grid grid-cols-2 gap-4">
        <SelectField label="Item" options={CONTRIBUTION_ITEMS} defaultValue={contribution?.item} />
        <TextField label="Date" type="date" defaultValue={contribution?.date ?? PREVIEW_TODAY} />
        <TextField
          label="Quantity"
          type="number"
          min="1"
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
        />
        <TextField
          label="Total value (SAR)"
          type="number"
          min="0"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </div>
      <FormOutcome error={contributionError(Number(quantity), Number(value))} />
    </div>
  );
}
