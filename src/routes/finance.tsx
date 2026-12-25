import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ClubAction } from "@/components/club/club-action";
import { ClubGate } from "@/components/club/club-gate";
import {
  DataTable,
  memberOptions,
  PanelHeader,
  SelectField,
  TextField,
} from "@/components/club/fields";
import { MemberLink } from "@/components/club/member-link";
import { RecordPayment } from "@/components/club/payment-form";
import { StatusBadge, Workspace } from "@/components/club/workspace";
import { Button } from "@/components/ui/button";
import { useClub } from "@/hooks/use-club";
import { markPaymentPaid } from "@/lib/club-actions";
import { findMember, memberCharges, monthLabel, shortDate } from "@/lib/club-data";
import { FEE_TYPES, feeSummary, meta, MONTHLY_FEE, monthlyCarryover, sar } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export const Route = createFileRoute("/finance")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("Finance", "Fees charged, payments collected and balances still owed."),
  component: () => (
    <ClubGate title="Finance" adminOnly>
      <FinancePage />
    </ClubGate>
  ),
});

const NO_FILTERS = { from: "", to: "", type: "", memberId: "", status: "" };

function FinancePage() {
  const club = useClub();
  const [filters, setFilters] = useState(NO_FILTERS);
  const set = (change: Partial<typeof NO_FILTERS>) => setFilters({ ...filters, ...change });
  const matches = (row: { date: string; type: string; memberId: string; status: string }) =>
    (!filters.from || row.date >= filters.from) &&
    (!filters.to || row.date <= filters.to) &&
    (!filters.type || row.type === filters.type) &&
    (!filters.memberId || row.memberId === filters.memberId) &&
    (!filters.status || row.status === filters.status);

  const charges = club.charges
    .filter(matches)
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  const payments = club.payments.filter(matches);
  const summary = feeSummary(charges);
  const total = summary.reduce(
    (sum, row) => ({
      charged: sum.charged + row.charged,
      collected: sum.collected + row.collected,
      outstanding: sum.outstanding + row.outstanding,
    }),
    { charged: 0, collected: 0, outstanding: 0 },
  );
  const carryovers = club.members
    .map((member) => ({ member, months: monthlyCarryover(memberCharges(club, member.id)) }))
    .filter(({ months }) => months.length > 0)
    .sort((a, b) => b.months.length - a.months.length);
  const filtered = Object.values(filters).some(Boolean);

  return (
    <Workspace
      title="Finance"
      subtitle="What the club has charged, what has been paid and what is still owed."
      action={<RecordPayment />}
    >
      <div className="panel mb-6 p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <TextField
            label="From"
            type="date"
            value={filters.from}
            onChange={(event) => set({ from: event.target.value })}
          />
          <TextField
            label="To"
            type="date"
            value={filters.to}
            onChange={(event) => set({ to: event.target.value })}
          />
          <SelectField
            label="Fee type"
            options={[{ value: "", label: "All fee types" }, ...FEE_TYPES]}
            value={filters.type}
            onValueChange={(type) => set({ type })}
          />
          <SelectField
            label="Member"
            options={[{ value: "", label: "All members" }, ...memberOptions(club.members)]}
            value={filters.memberId}
            onValueChange={(memberId) => set({ memberId })}
          />
          <SelectField
            label="Status"
            options={[
              { value: "", label: "Any status" },
              { value: "paid", label: "Paid" },
              { value: "pending", label: "Pending" },
              { value: "overdue", label: "Overdue" },
            ]}
            value={filters.status}
            onValueChange={(status) => set({ status })}
          />
        </div>
        {filtered && (
          <Button
            variant="link"
            className="mt-3 h-auto p-0 text-xs"
            onClick={() => setFilters(NO_FILTERS)}
          >
            Clear filters
          </Button>
        )}
      </div>

      <div className="panel mb-6 overflow-hidden">
        <PanelHeader
          title="Summary by fee type"
          detail={filtered ? "Only the fees that match your filters" : "All fees so far"}
        />
        <DataTable
          columns={[
            { label: "Fee type" },
            { label: "Charged" },
            { label: "Collected" },
            { label: "Outstanding" },
          ]}
        >
          {summary.map((row) => (
            <tr key={row.type}>
              <td className="font-medium">{row.type}</td>
              <td>{sar(row.charged)}</td>
              <td>{sar(row.collected)}</td>
              <td className="font-semibold">{sar(row.outstanding)}</td>
            </tr>
          ))}
          <tr className="bg-club-light font-bold">
            <td>Total</td>
            <td>{sar(total.charged)}</td>
            <td>{sar(total.collected)}</td>
            <td>{sar(total.outstanding)}</td>
          </tr>
        </DataTable>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="panel overflow-hidden">
          <PanelHeader title="Fees" detail={`${charges.length} shown`} />
          <DataTable
            empty={
              charges.length === 0 && (filtered ? "No fees match these filters." : "No fees yet.")
            }
            columns={[
              { label: "Member" },
              { label: "Fee" },
              { label: "Left" },
              { label: "Status" },
            ]}
          >
            {charges.map((charge) => (
              <tr key={charge.id}>
                <td>
                  <MemberLink memberId={charge.memberId} showAvatar={false} />
                </td>
                <td>
                  {charge.description}
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    {shortDate(charge.date)}
                  </span>
                </td>
                <td className="whitespace-nowrap">
                  <span className="font-semibold">{sar(charge.outstanding)}</span>
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    of {sar(charge.amount)}
                  </span>
                </td>
                <td>
                  <StatusBadge status={charge.status} />
                </td>
              </tr>
            ))}
          </DataTable>
        </div>
        <div className="space-y-6">
          <div className="panel overflow-hidden">
            <PanelHeader
              title="Monthly fees carried over"
              detail={`${sar(MONTHLY_FEE)} is added on the 1st of each month until it is paid. Not filtered.`}
            />
            {carryovers.length === 0 && (
              <p className="px-5 py-6 text-xs text-muted-foreground">No unpaid monthly fees.</p>
            )}
            <ul className="divide-y">
              {carryovers.map(({ member, months }) => (
                <li
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div>
                    <MemberLink memberId={member.id} />
                    <p className="ml-[42px] mt-1 text-[11px] text-muted-foreground">
                      {months
                        .map((month) => `${monthLabel(month.date)}: ${sar(month.balance)}`)
                        .join(", then ")}
                    </p>
                  </div>
                  <RecordPayment
                    memberId={member.id}
                    feeType="Monthly Fee"
                    label={`Settle ${sar(months.at(-1)?.balance ?? 0)}`}
                    size="sm"
                    variant="outline"
                  />
                </li>
              ))}
            </ul>
          </div>
          <div className="panel overflow-hidden">
            <PanelHeader title="Payments" detail={`${payments.length} shown`} />
            <DataTable
              empty={
                payments.length === 0 &&
                (filtered ? "No payments match these filters." : "No payments yet.")
              }
              columns={[{ label: "Member" }, { label: "Payment" }, { label: "Status" }]}
            >
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td>
                    <MemberLink memberId={payment.memberId} showAvatar={false} />
                  </td>
                  <td>
                    <span className="font-semibold">{sar(payment.amount)}</span> · {payment.type}
                    <span className="mt-1 block text-[11px] text-muted-foreground">
                      {shortDate(payment.date)} · {payment.method}
                    </span>
                  </td>
                  <td>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={payment.status} />
                      {payment.status !== "paid" && (
                        <ClubAction
                          label="Mark paid"
                          title="Mark this payment as paid?"
                          description={`${sar(payment.amount)} from ${findMember(club, payment.memberId)?.name ?? "Member"} clears their oldest unpaid ${payment.type}.`}
                          saveLabel="Mark paid"
                          savedMessage="Payment marked as paid."
                          onSave={() => markPaymentPaid(payment.id)}
                          size="sm"
                          variant="outline"
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </DataTable>
          </div>
        </div>
      </div>
    </Workspace>
  );
}
