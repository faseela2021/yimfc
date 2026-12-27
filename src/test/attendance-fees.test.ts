import { beforeEach, describe, expect, it, vi } from "vitest";

import { receiveFee, type Due } from "@/attendance-app/fees-data";

const actions = vi.hoisted(() => ({ chargeMonthlyFee: vi.fn(), recordPayment: vi.fn() }));
vi.mock("@/lib/club-actions", () => actions);

const due = (outstanding: number, uncharged: number): Due => ({
  memberId: "anil",
  name: "Anil",
  outstanding,
  unpaid: [],
  uncharged,
  pending: 0,
});
const payment = (amount: string) => {
  const form = new FormData();
  form.set("amount", amount);
  return form;
};

describe("Receiving a fee in the phone app", () => {
  beforeEach(() => {
    actions.chargeMonthlyFee.mockReset();
    actions.recordPayment.mockReset();
  });

  it("charges this month first when the member hasn't been charged", async () => {
    await receiveFee(due(0, 5), "2026-12-27", payment("5"));
    const charge = actions.chargeMonthlyFee.mock.calls[0]?.[0] as FormData;
    expect(Object.fromEntries(charge)).toEqual({ member_id: "anil", month: "2026-12-01" });
    expect(actions.recordPayment).toHaveBeenCalledOnce();
  });
  it("charges nothing when the payment only clears what is already owed", async () => {
    await receiveFee(due(10, 5), "2026-12-27", payment("10"));
    expect(actions.chargeMonthlyFee).not.toHaveBeenCalled();
    expect(actions.recordPayment).toHaveBeenCalledOnce();
  });
  it("records no payment when the charge is refused", async () => {
    actions.chargeMonthlyFee.mockRejectedValue(new Error("refused"));
    await expect(receiveFee(due(0, 5), "2026-12-27", payment("5"))).rejects.toThrow("refused");
    expect(actions.recordPayment).not.toHaveBeenCalled();
  });
});
