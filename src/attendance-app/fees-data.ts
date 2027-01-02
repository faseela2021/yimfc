import { queryOptions } from "@tanstack/react-query";
import { supabase as db } from "@/integrations/supabase/client";
import { chargeMonthlyFee, recordPayment } from "@/lib/club-actions";
import { addDays } from "@/lib/club-data";
import { readAll } from "@/lib/club-live";
import { roundMoney } from "@/lib/club-rules";
import { RECENT_DAYS } from "./attendance-data";

export type AppFee = "Monthly Fee" | "Friday Match Fee";

/** What one member still has to pay of one fee type. */
export type Due = {
  memberId: string;
  name: string;
  outstanding: number;
  /** The unpaid charges, oldest first, which is the order a payment clears them in. */
  unpaid: string[];
  /** This month's fee when the member hasn't been charged it yet, or 0. */
  uncharged: number;
  /** Payments an admin recorded on the website but hasn't marked as paid. */
  pending: number;
};
export type Received = { id: string; name: string; amount: number; date: string; method: string };

const counted = { count: "exact" } as const;
const total = (amounts: number[]) => roundMoney(amounts.reduce((sum, amount) => sum + amount, 0));

export const firstOfMonth = (date: string) => `${date.slice(0, 7)}-01`;

export const feesQuery = (type: AppFee, today: string) =>
  queryOptions({
    queryKey: ["fees", type, today],
    queryFn: async () => {
      const month = firstOfMonth(today);
      const [members, unpaid, charged, payments, settings] = await Promise.all([
        readAll((from, to) =>
          db
            .from("members")
            .select("id,full_name", counted)
            .neq("status", "rejected")
            .order("full_name")
            .order("id")
            .range(from, to),
        ),
        readAll((from, to) =>
          db
            .from("charge_balances")
            .select("member_id,description,outstanding", counted)
            .eq("fee_type", type)
            .eq("voided", false)
            .gt("outstanding", 0)
            .order("due_date")
            .order("id")
            .range(from, to),
        ),
        readAll((from, to) =>
          db
            .from("charges")
            .select("member_id", counted)
            .eq("fee_type", "Monthly Fee")
            .eq("due_date", month)
            .order("id")
            .range(from, to),
        ),
        readAll((from, to) =>
          db
            .from("payments")
            .select("id,member_id,amount,payment_date,method,status", counted)
            .eq("fee_type", type)
            .or(`status.neq.paid,payment_date.gte.${addDays(today, -RECENT_DAYS)}`)
            .order("payment_date", { ascending: false })
            .order("created_at", { ascending: false })
            .order("id")
            .range(from, to),
        ),
        db.from("club_settings").select("monthly_fee").eq("id", 1).single(),
      ]);
      if (settings.error) throw settings.error;

      const chargedIds = new Set(charged.map((row) => row.member_id));
      const dues = members.map((member): Due => {
        const owed = unpaid.filter((row) => row.member_id === member.id);
        return {
          memberId: member.id,
          name: member.full_name,
          outstanding: total(owed.map((row) => row.outstanding ?? 0)),
          unpaid: owed.map((row) => row.description ?? ""),
          uncharged:
            type === "Monthly Fee" && !chargedIds.has(member.id) ? settings.data.monthly_fee : 0,
          pending: total(
            payments
              .filter((row) => row.member_id === member.id && row.status !== "paid")
              .map((row) => row.amount),
          ),
        };
      });
      const names = new Map(members.map((member) => [member.id, member.full_name]));
      const received = payments
        .filter((row) => row.status === "paid")
        .map((row): Received => ({
          id: row.id,
          name: names.get(row.member_id) ?? "Former member",
          amount: row.amount,
          date: row.payment_date,
          method: row.method,
        }));
      return { dues, received };
    },
  });

/**
 * Records money a member handed over. The database only accepts a payment for a fee that has been
 * charged, so this month's fee is charged first when the payment needs it.
 */
export async function receiveFee(due: Due, today: string, form: FormData) {
  if (due.uncharged > 0 && Number(form.get("amount")) > due.outstanding) {
    const charge = new FormData();
    charge.set("member_id", due.memberId);
    charge.set("month", firstOfMonth(today));
    await chargeMonthlyFee(charge);
  }
  await recordPayment(form);
}
