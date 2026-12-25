import { useState } from "react";
import { FormOutcome, memberOptions, SelectField, TextField } from "./fields";
import { PreviewAction } from "./workspace";
import { Button, type ButtonProps } from "@/components/ui/button";
import { memberCharges, PREVIEW_TODAY, previewMembers, previewPayments } from "@/lib/club-preview";
import {
  chargeBalances,
  FEE_TYPES,
  PAYMENT_METHODS,
  paymentError,
  sar,
  totalOutstanding,
  type FeeType,
  type PaymentStatus,
} from "@/lib/club-rules";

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
    <PreviewAction
      label={label}
      title="Record a payment"
      description="Payments clear the oldest unpaid charge of the same fee type first."
      saveLabel="Record payment"
      variant={variant}
      size={size}
    >
      <PaymentForm initialMemberId={memberId} initialType={feeType} />
    </PreviewAction>
  );
}

export function PaymentForm({
  initialMemberId,
  initialType,
}: {
  initialMemberId?: string | undefined;
  initialType?: FeeType | undefined;
}) {
  const payers = previewMembers.filter((member) => member.status !== "rejected");
  const [memberId, setMemberId] = useState(initialMemberId ?? payers[0]?.id ?? "");
  const [type, setType] = useState<FeeType>(initialType ?? firstTypeOwed(memberId));
  const [status, setStatus] = useState<PaymentStatus>("paid");
  const [amount, setAmount] = useState("");

  const owed = memberCharges(memberId).filter((charge) => charge.type === type);
  const outstanding = totalOutstanding(owed);
  const value = Number(amount);
  const error = amount === "" ? null : paymentError(value, status, outstanding);
  const after = chargeBalances(
    owed,
    [
      ...previewPayments,
      { id: "new", memberId, type, amount: value, date: PREVIEW_TODAY, method: "Cash", status },
    ],
    PREVIEW_TODAY,
  );
  const cleared = after.filter(
    (charge) =>
      charge.outstanding < (owed.find((before) => before.id === charge.id)?.outstanding ?? 0),
  );

  return (
    <div className="space-y-4">
      <SelectField
        label="Member"
        options={memberOptions(payers)}
        value={memberId}
        onValueChange={(id) => {
          setMemberId(id);
          setType(firstTypeOwed(id));
          setAmount("");
        }}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Fee type"
          options={FEE_TYPES}
          value={type}
          onValueChange={(next) => {
            setType(next as FeeType);
            setAmount("");
          }}
        />
        <SelectField
          label="Payment status"
          options={[
            { value: "paid", label: "Paid" },
            { value: "pending", label: "Pending" },
            { value: "overdue", label: "Overdue" },
          ]}
          value={status}
          onValueChange={(next) => setStatus(next as PaymentStatus)}
        />
        <TextField label="Payment date" type="date" defaultValue={PREVIEW_TODAY} />
        <SelectField label="Method" options={PAYMENT_METHODS} />
      </div>
      <div className="grid grid-cols-[1fr_auto] items-end gap-3">
        <TextField
          label="Amount (SAR)"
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
          `${sar(outstanding)} outstanding for this fee type.`
        ) : status !== "paid" ? (
          "The balance stays the same until this payment is marked paid."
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

function firstTypeOwed(memberId: string): FeeType {
  return memberCharges(memberId).find((charge) => charge.outstanding > 0)?.type ?? "Monthly Fee";
}
