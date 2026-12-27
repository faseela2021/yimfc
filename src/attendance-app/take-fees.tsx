import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SelectField, TextField } from "@/components/club/fields";
import { Button } from "@/components/ui/button";
import { saveErrorMessage } from "@/lib/club-actions";
import { monthLabel, shortDate } from "@/lib/club-data";
import { PAYMENT_METHODS, paymentError, roundMoney, sar } from "@/lib/club-rules";
import { feesQuery, receiveFee, type AppFee, type Due, type Received } from "./fees-data";
import { Choice, Loading, Problem } from "./screen-parts";

export function TakeFees({ today }: { today: string }) {
  const [type, setType] = useState<AppFee>("Monthly Fee");
  return (
    <>
      <Choice
        label="Fee"
        value={type}
        onChange={setType}
        options={[
          { value: "Monthly Fee", label: "Monthly fee" },
          { value: "Friday Match Fee", label: "Friday match fee" },
        ]}
      />
      <FeeList key={type} type={type} today={today} />
    </>
  );
}

function FeeList({ type, today }: { type: AppFee; today: string }) {
  const fees = useQuery(feesQuery(type, today));
  const [openId, setOpenId] = useState<string>();
  const [saved, setSaved] = useState<string>();
  if (!fees.data) return <Loading query={fees} />;

  const owing = fees.data.dues.filter((due) => due.outstanding > 0);
  const notCharged = fees.data.dues.filter((due) => due.outstanding === 0 && due.uncharged > 0);
  const rows = (dues: Due[]) => (
    <ul className="mt-3 space-y-2">
      {dues.map((due) => (
        <li key={due.memberId} className="rounded-xl border bg-card px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-base font-medium break-words">{due.name}</p>
              <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                {due.outstanding > 0
                  ? `Owes ${sar(due.outstanding)} · ${due.unpaid.join(", ")}`
                  : `${sar(due.uncharged)} for ${monthLabel(today)}`}
              </p>
            </div>
            {openId !== due.memberId && (
              <Button
                variant="outline"
                className="h-11 shrink-0"
                aria-label={`Received from ${due.name}`}
                onClick={() => {
                  setOpenId(due.memberId);
                  setSaved(undefined);
                }}
              >
                Received
              </Button>
            )}
          </div>
          {openId === due.memberId && (
            <ReceiveForm
              due={due}
              type={type}
              today={today}
              onCancel={() => setOpenId(undefined)}
              onSaved={(amount) => {
                setOpenId(undefined);
                setSaved(`${sar(amount)} received from ${due.name}.`);
              }}
            />
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <main className="space-y-7 px-4 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
      {saved && (
        <p role="status" className="rounded-lg bg-secondary px-4 py-3 text-sm text-primary">
          {saved}
        </p>
      )}
      <section>
        <h2 className="text-lg font-bold">To collect</h2>
        <p className="text-sm text-muted-foreground">
          {owing.length === 0
            ? "Nobody owes this fee."
            : `${sar(roundMoney(owing.reduce((sum, due) => sum + due.outstanding, 0)))} from ${owing.length} ${owing.length === 1 ? "member" : "members"}`}
        </p>
        {type === "Friday Match Fee" && (
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Players owe this once you confirm them in the squad on the club website.
          </p>
        )}
        {rows(owing)}
      </section>
      {notCharged.length > 0 && (
        <section>
          <h2 className="text-lg font-bold">Not charged for {monthLabel(today)}</h2>
          <p className="text-sm text-muted-foreground">
            Usually people who joined this month. They are charged only if you mark it received.
          </p>
          {rows(notCharged)}
        </section>
      )}
      <ReceivedList received={fees.data.received} />
    </main>
  );
}

function ReceivedList({ received }: { received: Received[] }) {
  return (
    <section>
      <h2 className="text-lg font-bold">Received in the last 30 days</h2>
      {received.length === 0 && <p className="text-sm text-muted-foreground">Nothing yet.</p>}
      <ul className="mt-3 divide-y rounded-xl border bg-card empty:hidden">
        {received.map((payment) => (
          <li key={payment.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium break-words">{payment.name}</p>
              <p className="text-xs text-muted-foreground">
                {shortDate(payment.date)} · {payment.method}
              </p>
            </div>
            <span className="shrink-0 text-sm font-semibold text-primary">
              {sar(payment.amount)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ReceiveForm({
  due,
  type,
  today,
  onCancel,
  onSaved,
}: {
  due: Due;
  type: AppFee;
  today: string;
  onCancel: () => void;
  onSaved: (amount: number) => void;
}) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState(String(due.outstanding || due.uncharged));
  const value = Number(amount);
  const problem = paymentError(value, "paid", roundMoney(due.outstanding + due.uncharged));
  const receive = useMutation({
    mutationFn: (form: FormData) => receiveFee(due, today, form),
    onSuccess: () => onSaved(value),
    // Also after a failure: the payment may have been saved although the answer was lost.
    // Not waited for, because without a connection that would hold back the error message.
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ["fees"] }),
  });
  return (
    <form
      className="mt-4 space-y-4 border-t pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (problem || receive.isPending) return;
        receive.mutate(new FormData(event.currentTarget));
      }}
    >
      <input type="hidden" name="member_id" value={due.memberId} />
      <input type="hidden" name="fee_type" value={type} />
      <input type="hidden" name="status" value="paid" />
      {due.pending > 0 && (
        <Problem>
          {sar(due.pending)} from {due.name} is already recorded in Finance but not marked as paid.
          If this is that money, mark it paid on the club website instead.
        </Problem>
      )}
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Amount (SAR)"
          name="amount"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          required
          className="h-11"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
        <TextField
          label="Date received"
          name="date"
          type="date"
          required
          max={today}
          className="h-11"
          defaultValue={today}
        />
      </div>
      <SelectField label="Method" name="method" options={PAYMENT_METHODS} />
      {problem && <Problem>{problem}</Problem>}
      {receive.isError && <Problem>{saveErrorMessage(receive.error)}</Problem>}
      <p className="text-xs leading-5 text-muted-foreground">
        A payment can’t be changed or removed after you save it.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="outline"
          className="h-12"
          disabled={receive.isPending}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button type="submit" className="h-12" disabled={problem !== null || receive.isPending}>
          {receive.isPending ? "Saving…" : "Save payment"}
        </Button>
      </div>
    </form>
  );
}
