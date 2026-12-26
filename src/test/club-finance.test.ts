import { describe, expect, it } from "vitest";
import {
  chargeBalances,
  feeSummary,
  fixtureCapError,
  monthlyCarryover,
  paymentError,
  sessionTimeError,
  squadError,
  timeLabel,
  type Charge,
  type Payment,
} from "@/lib/club-rules";
import { previewCharges, previewContributions, previewFixtures } from "@/lib/club-preview";

const today = "2026-11-15";
const month = (date: string): Charge => ({
  id: date,
  memberId: "a",
  type: "Monthly Fee",
  description: date,
  amount: 5,
  date,
});
const charges = [month("2026-11-01"), month("2026-09-01"), month("2026-10-01")];
const pay = (amount: number, change: Partial<Payment> = {}): Payment => ({
  id: "p",
  memberId: "a",
  type: "Monthly Fee",
  amount,
  date: today,
  method: "Cash",
  status: "paid",
  ...change,
});

describe("Payments and balances", () => {
  it("clears the oldest charge first and leaves the rest of a partial payment owing", () => {
    const balances = chargeBalances(charges, [pay(7)], today);
    expect(balances.map((c) => [c.date, c.outstanding, c.status])).toEqual([
      ["2026-09-01", 0, "paid"],
      ["2026-10-01", 3, "overdue"],
      ["2026-11-01", 5, "overdue"],
    ]);
  });
  it("ignores pending payments, other fee types and other members", () => {
    const others = [
      pay(5, { status: "pending" }),
      pay(5, { type: "Tournament Fee" }),
      pay(5, { memberId: "b" }),
    ];
    const summary = feeSummary(chargeBalances(charges, others, today));
    expect(summary.find((row) => row.type === "Monthly Fee")).toMatchObject({
      charged: 15,
      collected: 0,
      outstanding: 15,
    });
  });
  it("carries unpaid months forward as SAR 5, 10, 15", () => {
    expect(monthlyCarryover(chargeBalances(charges, [], today)).map((m) => m.balance)).toEqual([
      5, 10, 15,
    ]);
  });
  it("shows the removed membership fee only while there are records of it", () => {
    const old: Charge = { ...month("2026-09-01"), type: "Membership Fee" };
    const types = (list: Charge[]) =>
      feeSummary(chargeBalances(list, [], today)).map((r) => r.type);
    expect(types(charges)).toEqual(["Monthly Fee", "Friday Match Fee", "Tournament Fee"]);
    expect(types([...charges, old])).toContain("Membership Fee");
  });
  it("refuses a paid amount above the balance", () => {
    expect(paymentError(6, "paid", 5)).toMatch(/exceeds/);
    expect(paymentError(6, "pending", 5)).toBeNull();
    expect(paymentError(5, "paid", 5)).toBeNull();
    expect(paymentError(0, "paid", 5)).toMatch(/greater than zero/);
    expect(paymentError(Number.NaN, "paid", 5)).toMatch(/greater than zero/);
  });
});

describe("Squads and sessions", () => {
  it("allows a full squad but not one player more", () => {
    expect(squadError(4, 4)).toBeNull();
    expect(squadError(5, 4)).toMatch(/Squad limit reached/);
    expect(fixtureCapError(4, 5)).toMatch(/cannot be below/);
  });
  it("requires a session to end after it starts", () => {
    expect(sessionTimeError("05:15", "05:15")).not.toBeNull();
    expect(sessionTimeError("05:15", "06:45")).toBeNull();
  });
  it("formats times on a 12-hour clock", () => {
    expect([timeLabel("05:15:00"), timeLabel("00:05"), timeLabel("12:00")]).toEqual([
      "5:15 AM",
      "12:05 AM",
      "12:00 PM",
    ]);
  });
});

describe("Sample data", () => {
  it("charges every confirmed player once and never charges a rejected member", () => {
    for (const fixture of previewFixtures)
      expect(previewCharges.filter((c) => c.id.startsWith(`fixture-${fixture.id}-`))).toHaveLength(
        fixture.players.filter((player) => player.confirmed).length,
      );
    expect(previewCharges.some((c) => c.memberId === "rohan")).toBe(false);
    expect(new Set(previewCharges.map((c) => c.id)).size).toBe(previewCharges.length);
    expect(previewContributions.length).toBeGreaterThan(0);
  });
});
