import type { Database } from "@/integrations/supabase/types";
import { confirmedPlayers, type ClubFixture, type ClubMember, type ClubSession } from "./club-data";
import { supabase as db } from "@/integrations/supabase/client";
import {
  contributionError,
  fixtureCapError,
  sessionTimeError,
  squadError,
  thulliError,
} from "./club-rules";
import { emergencyContactError } from "./emergency-details";

type Enums = Database["public"]["Enums"];
type Result = { data?: unknown; error: { message: string; code?: string } | null };

/** A problem whose message is written for the person using the app. */
export class ClubError extends Error {}

function refuse(problem: string | null) {
  if (problem) throw new ClubError(problem);
}

export async function run(request: PromiseLike<Result>) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}

/**
 * For updates and deletes that end in `.select()`. The database's access rules skip rows the
 * person may not change without reporting an error, so no rows back means nothing was saved.
 */
export async function change(request: PromiseLike<Result>) {
  const rows = await run(request);
  if (!Array.isArray(rows) || rows.length === 0)
    throw new ClubError("Nothing was changed. You may no longer have admin access.");
}

export function saveErrorMessage(error: unknown) {
  if (error instanceof ClubError) return error.message;
  const { code, message } = (error ?? {}) as { code?: string; message?: string };
  // P0001 is the code of the club's own database rules, whose messages are written for people.
  if (code === "P0001" && message) return message;
  if (code === "42501") return "Only a club admin can do this.";
  return "That wasn’t saved. Please check your connection and try again.";
}

function text(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}
function required(form: FormData, name: string, label: string) {
  const value = text(form, name);
  refuse(value ? null : `Enter ${label}.`);
  return value;
}
/** Money in SAR, zero or more. */
function money(form: FormData, name: string, label: string) {
  const value = Number(required(form, name, label));
  refuse(value >= 0 ? null : `Enter ${label} of zero or more.`);
  return value;
}
function ids(form: FormData, name: string) {
  return form.getAll(name).filter((value) => typeof value === "string");
}

// Members

function emergencyDetails(form: FormData) {
  const details = {
    blood_group: text(form, "blood_group"),
    emergency_contact_phone: text(form, "emergency_contact_phone"),
    emergency_contact_relation: text(form, "emergency_contact_relation"),
  };
  refuse(
    emergencyContactError(details.emergency_contact_phone, details.emergency_contact_relation)
      ?.message ?? null,
  );
  return details;
}
function memberDetails(form: FormData) {
  return {
    full_name: required(form, "full_name", "the member’s name"),
    phone: text(form, "phone"),
    date_of_birth: text(form, "date_of_birth") || null,
    profession: text(form, "profession"),
    native_place: text(form, "native_place"),
    local_address: text(form, "local_address"),
    ...emergencyDetails(form),
  };
}
export async function addMember(form: FormData) {
  await run(
    db.from("members").insert({
      ...memberDetails(form),
      joined_at: required(form, "joined_at", "a join date"),
      status: form.has("approved") ? "approved" : "pending",
    }),
  );
}
export async function editMember(memberId: string, form: FormData) {
  await change(db.from("members").update(memberDetails(form)).eq("id", memberId).select("id"));
}
/** Members can change only these details of their own record. */
export async function saveMyEmergencyDetails(form: FormData) {
  const details = emergencyDetails(form);
  await run(
    db.rpc("save_my_emergency_details", {
      _blood_group: details.blood_group,
      _contact_phone: details.emergency_contact_phone,
      _contact_relation: details.emergency_contact_relation,
    }),
  );
}
export async function setMemberStatus(memberId: string, status: Enums["member_status"]) {
  await change(db.from("members").update({ status }).eq("id", memberId).select("id"));
}
export async function linkAccount(registrationId: string, form: FormData) {
  await run(
    db.rpc("link_member_account", {
      _registration_id: registrationId,
      _member_id: required(form, "member_id", "the member to link"),
    }),
  );
}
export async function saveNotes(memberId: string, form: FormData) {
  await run(db.from("member_notes").upsert({ member_id: memberId, notes: text(form, "notes") }));
}
/** Removals go first, so that swapping an admin works when the club already has the maximum. */
export async function saveAdmins(form: FormData) {
  const removed = ids(form, "removed");
  const added = text(form, "added");
  refuse(removed.length || added ? null : "Choose who to make admin or remove first.");
  if (removed.length)
    await change(
      db.from("user_roles").delete().eq("role", "admin").in("user_id", removed).select("id"),
    );
  if (added) await run(db.from("user_roles").insert({ user_id: added, role: "admin" }));
}

// Payments

export async function recordPayment(form: FormData) {
  await run(
    db.rpc("record_payment", {
      _member_id: required(form, "member_id", "a member"),
      _fee_type: required(form, "fee_type", "a fee type") as Enums["fee_type"],
      _amount: money(form, "amount", "an amount"),
      _date: required(form, "date", "a payment date"),
      _method: required(form, "method", "a payment method"),
      _status: required(form, "status", "a payment status"),
    }),
  );
}
/** Charges one member, or everyone who had joined by then when no member is chosen. */
export async function chargeMonthlyFee(form: FormData) {
  const memberId = text(form, "member_id");
  await run(
    db.rpc("charge_monthly_fee", {
      _month: required(form, "month", "a month"),
      ...(memberId ? { _member_id: memberId } : {}),
    }),
  );
}
export async function markPaymentPaid(paymentId: string) {
  await run(db.rpc("mark_payment_paid", { _payment_id: paymentId }));
}

// Thulli

function thulliDetails(form: FormData) {
  const amount = money(form, "amount", "an amount");
  refuse(thulliError(amount));
  return {
    amount,
    contribution_date: required(form, "date", "a date"),
    method: required(form, "method", "a payment method"),
    notes: text(form, "notes"),
  };
}
/** For admins, who record money the club already has. */
export async function saveThulli(form: FormData, thulliId?: string) {
  const row = { ...thulliDetails(form), member_id: required(form, "member_id", "a member") };
  if (thulliId)
    await change(db.from("thulli_contributions").update(row).eq("id", thulliId).select("id"));
  else await run(db.from("thulli_contributions").insert(row));
}
/** For a member's own contribution, which waits for an admin to confirm it. */
export async function contributeThulli(memberId: string, form: FormData) {
  await run(
    db
      .from("thulli_contributions")
      .insert({ ...thulliDetails(form), member_id: memberId, status: "pending" }),
  );
}
export async function confirmThulli(thulliId: string) {
  await change(
    db.from("thulli_contributions").update({ status: "confirmed" }).eq("id", thulliId).select("id"),
  );
}
export async function deleteThulli(thulliId: string) {
  await change(db.from("thulli_contributions").delete().eq("id", thulliId).select("id"));
}

// Morning sessions

function sessionTimes(form: FormData) {
  const start = text(form, "start");
  const end = text(form, "end");
  refuse(sessionTimeError(start, end));
  return { start, end, ground: required(form, "ground", "a ground") };
}
export async function addSession(form: FormData) {
  const { start, end, ground } = sessionTimes(form);
  await run(
    db.rpc("save_session", {
      _date: required(form, "date", "a date"),
      _start: start,
      _end: end,
      _ground: ground,
      _confirmed: form.has("replace"),
    }),
  );
}
export async function editSession(session: ClubSession, form: FormData) {
  const { start, end, ground } = sessionTimes(form);
  await change(
    db
      .from("sessions")
      .update({
        starts_at: start,
        ends_at: end,
        ground,
        source: "manual",
        status: session.status === "cancelled" ? "scheduled" : session.status,
      })
      .eq("id", session.id)
      .select("id"),
  );
}
export async function cancelSession(sessionId: string) {
  await change(
    db.from("sessions").update({ status: "cancelled" }).eq("id", sessionId).select("id"),
  );
}
export async function turnOffDate(form: FormData) {
  await run(
    db
      .from("session_overrides")
      .upsert({ session_date: required(form, "date", "a date"), disabled: true }),
  );
}
export async function turnOnDate(date: string) {
  await change(
    db.from("session_overrides").delete().eq("session_date", date).select("session_date"),
  );
}
/** Marks everyone who could have come, so that a missed session counts against their rate. */
export async function saveAttendance(
  sessionId: string,
  members: Pick<ClubMember, "id">[],
  form: FormData,
) {
  const attended = ids(form, "attended");
  refuse(members.length ? null : "No members can attend sessions yet.");
  await run(
    db.from("attendance").upsert(
      members.map((member) => ({
        session_id: sessionId,
        member_id: member.id,
        attended: attended.includes(member.id),
      })),
    ),
  );
  await change(
    db.from("sessions").update({ status: "completed" }).eq("id", sessionId).select("id"),
  );
}

// Matches

export async function saveFixture(form: FormData, fixture?: ClubFixture) {
  const confirmed = fixture ? confirmedPlayers(fixture).length : 0;
  const squad_cap = Number(text(form, "cap"));
  refuse(fixtureCapError(squad_cap, confirmed));
  const details = {
    opponent: required(form, "opponent", "a name"),
    match_date: required(form, "date", "a date"),
    kickoff: required(form, "time", "a kickoff time"),
    ground: required(form, "ground", "a ground"),
    squad_cap,
  };
  const terms = () => ({
    kind: required(form, "kind", "a type"),
    player_fee: money(form, "fee", "a fee"),
    no_show_penalty: money(form, "penalty", "a no-show penalty"),
  });
  if (!fixture) {
    await run(db.from("fixtures").insert({ ...details, ...terms() }));
    return;
  }
  // Once players are confirmed they have been charged, so the type and fees stay as they are.
  const row = confirmed ? details : { ...details, ...terms() };
  await change(db.from("fixtures").update(row).eq("id", fixture.id).select("id"));
}
export async function cancelFixture(fixtureId: string) {
  await change(
    db.from("fixtures").update({ status: "cancelled" }).eq("id", fixtureId).select("id"),
  );
}
export async function saveAvailability(fixtureId: string, memberId: string, form: FormData) {
  await run(
    db.from("match_players").upsert({
      fixture_id: fixtureId,
      member_id: memberId,
      available: text(form, "available") === "yes",
    }),
  );
}
/** Dropped players go first, to free their places. The database charges or removes the fees. */
export async function saveSquad(fixture: ClubFixture, form: FormData) {
  const squad = ids(form, "squad");
  refuse(squadError(squad.length, fixture.cap));
  const before = confirmedPlayers(fixture).map((player) => player.memberId);
  const dropped = before.filter((id) => !squad.includes(id));
  const added = squad.filter((id) => !before.includes(id));
  if (dropped.length)
    await change(
      db
        .from("match_players")
        .update({ confirmed: false, no_show: false })
        .eq("fixture_id", fixture.id)
        .in("member_id", dropped)
        .select("member_id"),
    );
  if (added.length)
    await run(
      db.from("match_players").upsert(
        added.map((member_id) => ({
          fixture_id: fixture.id,
          member_id,
          available: true,
          confirmed: true,
        })),
      ),
    );
}
export async function saveResult(fixture: ClubFixture, form: FormData) {
  const noShows = ids(form, "no_show");
  for (const no_show of [true, false]) {
    const changed = confirmedPlayers(fixture)
      .filter((player) => player.noShow !== no_show)
      .map((player) => player.memberId)
      .filter((id) => noShows.includes(id) === no_show);
    if (changed.length)
      await change(
        db
          .from("match_players")
          .update({ no_show })
          .eq("fixture_id", fixture.id)
          .in("member_id", changed)
          .select("member_id"),
      );
  }
  await change(
    db.from("fixtures").update({ status: "completed" }).eq("id", fixture.id).select("id"),
  );
}

// Contributions and settings

export async function saveContribution(form: FormData, contributionId?: string) {
  const quantity = Number(text(form, "quantity"));
  const value = money(form, "value", "a value");
  refuse(contributionError(quantity, value));
  const row = {
    member_id: required(form, "member_id", "a member"),
    item: required(form, "item", "an item"),
    contribution_date: required(form, "date", "a date"),
    quantity,
    value,
  };
  if (contributionId)
    await change(db.from("contributions").update(row).eq("id", contributionId).select("id"));
  else await run(db.from("contributions").insert(row));
}
export async function deleteContribution(contributionId: string) {
  await change(db.from("contributions").delete().eq("id", contributionId).select("id"));
}
export async function saveSettings(form: FormData) {
  const start = text(form, "start");
  const end = text(form, "end");
  refuse(sessionTimeError(start, end));
  await change(
    db
      .from("club_settings")
      .update({
        club_name: required(form, "club_name", "a club name"),
        home_ground: required(form, "home_ground", "a home ground"),
        big_ground: required(form, "big_ground", "a big ground"),
        monthly_fee: money(form, "monthly_fee", "a monthly fee"),
        friday_match_fee: money(form, "friday_match_fee", "a Friday match fee"),
        tournament_fee: money(form, "tournament_fee", "a tournament fee"),
        session_start: start,
        session_end: end,
        auto_sessions: form.has("auto_sessions"),
      })
      .eq("id", 1)
      .select("id"),
  );
}
