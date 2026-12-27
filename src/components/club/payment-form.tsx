import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ClubAction, FormOutcome } from "./club-action";
import { memberOptions, SelectField, TextField } from "./fields";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useClub } from "@/hooks/use-club";
import { chargeMonthlyFee, markPaymentPaid, recordPayment } from "@/lib/club-actions";
import {
  findMember,
  memberCharges,
  monthLabel,
  recentMonths,
  type ClubData,
} from "@/lib/club-data";
import {
  chargeBalances,
  FEE_TYPES,
  howToCharge,
  PAYMENT_METHODS,
  paymentError,
  sar,
  totalOutstanding,
  type FeeType,
  type Payment,
  type PaymentStatus,
} from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export function RecordPayment({
  memberId,
  feeType,
  label = "Record payment",
  variant,
  size,
}: {
  memberId?: string;
  feeType?: FeeType;
  label?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
}) {
  return (
    <ClubAction
      label={label}
      title="Record a payment"
      description="Payments clear the oldest unpaid charge of the same fee type first."
      saveLabel="Record payment"
      savedMessage="Payment recorded."
      onSave={recordPayment}
      variant={variant}
      size={size}
    >
      <PaymentForm initialMemberId={memberId} initialType={feeType} />
    </ClubAction>
  );
}

/** For members who joined after the 1st, and for months from before the club used the app. */
export function ChargeMonthlyFee({
  memberId,
  size,
}: {
  memberId?: string;
  size?: ButtonProps["size"];
}) {
  const club = useClub();
  const { data: settings } = useSuspenseQuery(clubSettingsQuery());
  const members = club.members.filter((member) => member.status !== "rejected");
  return (
    <ClubAction
      label="Charge monthly fee"
      title="Charge a monthly fee"
      description="Fees are charged automatically on the 1st to members who have joined by then. Use this for anyone who joined later in a month, or for earlier months."
      saveLabel="Charge fee"
      savedMessage="Monthly fee charged."
      onSave={chargeMonthlyFee}
      variant="outline"
      size={size}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Member"
          name="member_id"
          defaultValue={memberId ?? ""}
          options={[
            { value: "", label: "Everyone who had joined by then" },
            ...memberOptions(members),
          ]}
        />
        <SelectField
          label="Month"
          name="month"
          options={recentMonths(club.today, 24).map((month) => ({
            value: month,
            label: monthLabel(month),
          }))}
        />
      </div>
      <FormOutcome
        error={
          settings.monthly_fee > 0
            ? null
            : "The monthly fee is SAR 0. Set it in Club settings first."
        }
      >
        Charges {sar(settings.monthly_fee)} each. Anyone already charged for that month is skipped.
      </FormOutcome>
    </ClubAction>
  );
}

export function MarkPaid({ payment }: { payment: Payment }) {
  const club = useClub();
  const name = findMember(club, payment.memberId)?.name ?? "This member";
  const owed = totalOutstanding(
    memberCharges(club, payment.memberId).filter((charge) => charge.type === payment.type),
  );
  return (
    <ClubAction
      label="Mark paid"
      title="Mark this payment as paid?"
      description={`${sar(payment.amount)} from ${name} clears their oldest unpaid ${payment.type}.`}
      saveLabel="Mark paid"
      savedMessage="Payment marked as paid."
      onSave={() => markPaymentPaid(payment.id)}
      size="sm"
      variant="outline"
    >
      <FormOutcome
        error={
          payment.amount > owed
            ? `${name} owes ${sar(owed)} in ${payment.type}s, less than this payment. ${howToCharge(payment.type)}`
            : null
        }
      />
    </ClubAction>
  );
}

export function PaymentForm({
  initialMemberId,
  initialType,
}: {
  initialMemberId?: string | undefined;
  initialType?: FeeType | undefined;
}) {
  const club = useClub();
  const payers = club.members.filter((member) => member.status !== "rejected");
  const [memberId, setMemberId] = useState(initialMemberId ?? payers[0]?.id ?? "");
  const [type, setType] = useState<FeeType>(initialType ?? firstTypeOwed(club, memberId));
  const [status, setStatus] = useState<PaymentStatus>("paid");
  const [amount, setAmount] = useState("");

  const owed = memberCharges(club, memberId).filter((charge) => charge.type === type);
  const outstanding = totalOutstanding(owed);
  const value = Number(amount);
  const problem = amount === "" ? null : paymentError(value, status, outstanding);
  const error =
    problem && value > 0 && outstanding === 0 ? `${problem} ${howToCharge(type)}` : problem;
  // Applies only this payment, to what is still owed on each charge.
  const after = chargeBalances(
    owed.map((charge) => ({ ...charge, amount: charge.outstanding })),
    [{ id: "new", memberId, type, amount: value, date: club.today, method: "Cash", status }],
    club.today,
  );
  const cleared = after.filter(
    (charge) =>
      charge.outstanding < (owed.find((before) => before.id === charge.id)?.outstanding ?? 0),
  );

  return (
    <div className="space-y-4">
      <SelectField
        label="Member"
        name="member_id"
        options={memberOptions(payers)}
        value={memberId}
        onValueChange={(id) => {
          setMemberId(id);
          setType(firstTypeOwed(club, id));
          setAmount("");
        }}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Fee type"
          name="fee_type"
          options={FEE_TYPES}
          value={type}
          onValueChange={(next) => {
            setType(next as FeeType);
            setAmount("");
          }}
        />
        <SelectField
          label="Payment status"
          name="status"
          options={[
            { value: "paid", label: "Paid" },
            { value: "pending", label: "Pending" },
            { value: "overdue", label: "Overdue" },
          ]}
          value={status}
          onValueChange={(next) => setStatus(next as PaymentStatus)}
        />
        <TextField
          label="Payment date"
          name="date"
          type="date"
          required
          defaultValue={club.today}
        />
        <SelectField label="Method" name="method" options={PAYMENT_METHODS} />
      </div>
      <div className="grid grid-cols-[1fr_auto] items-end gap-3">
        <TextField
          label="Amount (SAR)"
          name="amount"
          required
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          placeholder="0"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
        <Button
          type="button"
          variant="outline"
          className="text-xs shadow-none"
          disabled={outstanding === 0}
          onClick={() => setAmount(String(outstanding))}
        >
          Full balance
        </Button>
      </div>
      <FormOutcome error={error}>
        {amount === "" ? (
          `${sar(outstanding)} outstanding for this fee type.${outstanding === 0 ? ` ${howToCharge(type)}` : ""}`
        ) : status !== "paid" ? (
          `The balance stays the same until this payment is marked paid.${value > outstanding ? ` That needs a fee to clear. ${howToCharge(type)}` : ""}`
        ) : (
          <>
            {cleared.map((charge) => (
              <span key={charge.id} className="block">
                {charge.description}:{" "}
                {charge.outstanding === 0 ? "cleared" : `${sar(charge.outstanding)} left`}
              </span>
            ))}
            <strong className="block">{sar(totalOutstanding(after))} left to pay</strong>
          </>
        )}
      </FormOutcome>
    </div>
  );
}

function firstTypeOwed(club: ClubData, memberId: string): FeeType {
  return (
    memberCharges(club, memberId).find((charge) => charge.outstanding > 0)?.type ?? "Monthly Fee"
  );
}
