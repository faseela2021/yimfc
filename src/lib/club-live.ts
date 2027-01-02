import type { ChargeBalance, Payment } from "./club-rules";
import {
  addDays,
  ATTENDANCE_DAYS,
  clubToday,
  percentage,
  sortFixtures,
  type ClubData,
  type ClubFixture,
  type ClubSession,
  type ThulliContribution,
} from "./club-data";
import { db } from "./club-db";
import { hometownOf } from "./hometown";

type Page<T> = { data: T[] | null; error: Error | null; count: number | null };

/** Reads every row. The database returns a limited number at a time and drops the rest silently. */
export async function readAll<T>(
  page: (from: number, to: number) => PromiseLike<Page<T>>,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error, count } = await page(rows.length, rows.length + 999);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data?.length || rows.length >= (count ?? 0)) return rows;
  }
}

const counted = { count: "exact" } as const;

/**
 * Loads the club's records for the signed-in person. The database's row-level rules decide what
 * comes back: everything for an admin, and only their own records for a member.
 */
export async function loadClub(userId: string): Promise<ClubData> {
  const today = clubToday();
  const since = addDays(today, -ATTENDANCE_DAYS);
  const [
    members,
    admins,
    sessions,
    attendance,
    overrides,
    fixtures,
    players,
    charges,
    payments,
    contributions,
    thulli,
    notes,
  ] = await Promise.all([
    readAll((from, to) =>
      db
        .from("members")
        .select(
          "id,user_id,full_name,phone,date_of_birth,profession,native_place,local_address,blood_group,emergency_contact_phone,emergency_contact_relation,hometown_district,hometown_taluk,hometown_local_body,hometown_post_office,hometown_pincode,hometown_contact_phone,hometown_contact_relation,status,joined_at",
          counted,
        )
        .order("full_name")
        .order("id")
        .range(from, to),
    ),
    readAll((from, to) =>
      db
        .from("user_roles")
        .select("user_id", counted)
        .eq("role", "admin")
        .order("id")
        .range(from, to),
    ),
    readAll((from, to) =>
      db
        .from("sessions")
        .select("*", counted)
        .gte("session_date", since)
        .order("session_date", { ascending: false })
        .range(from, to),
    ),
    readAll((from, to) =>
      db
        .from("attendance")
        .select("session_id,member_id,attended,sessions!inner(session_date)", counted)
        .gte("sessions.session_date", since)
        .order("session_id")
        .order("member_id")
        .range(from, to),
    ),
    readAll((from, to) =>
      db
        .from("session_overrides")
        .select("session_date", counted)
        .eq("disabled", true)
        .gte("session_date", today)
        .order("session_date")
        .range(from, to),
    ),
    readAll((from, to) =>
      db.from("fixtures").select("*", counted).order("match_date").order("id").range(from, to),
    ),
    readAll((from, to) =>
      db
        .from("match_players")
        .select("*", counted)
        .order("fixture_id")
        .order("member_id")
        .range(from, to),
    ),
    readAll((from, to) =>
      db
        .from("charge_balances")
        .select("*", counted)
        .eq("voided", false)
        .order("due_date")
        .order("id")
        .range(from, to),
    ),
    readAll((from, to) =>
      db
        .from("payments")
        .select("*", counted)
        .order("payment_date", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    ),
    readAll((from, to) =>
      db
        .from("contributions")
        .select("*", counted)
        .order("contribution_date", { ascending: false })
        .order("id")
        .range(from, to),
    ),
    readAll((from, to) =>
      db
        .from("thulli_contributions")
        .select("*", counted)
        .order("contribution_date", { ascending: false })
        .order("id")
        .range(from, to),
    ),
    readAll((from, to) =>
      db.from("member_notes").select("*", counted).order("member_id").range(from, to),
    ),
  ]);

  const adminIds = new Set(admins.map((row) => row.user_id));
  const clubSessions = sessions.map((row): ClubSession => {
    const taken = attendance.filter((mark) => mark.session_id === row.id);
    return {
      id: row.id,
      date: row.session_date,
      start: row.starts_at.slice(0, 5),
      end: row.ends_at.slice(0, 5),
      ground: row.ground,
      status: row.status as ClubSession["status"],
      source: row.source as ClubSession["source"],
      recorded: taken.map((mark) => mark.member_id),
      attended: taken.filter((mark) => mark.attended).map((mark) => mark.member_id),
    };
  });
  const clubFixtures = fixtures.map((row): ClubFixture => ({
    id: row.id,
    opponent: row.opponent,
    date: row.match_date,
    time: row.kickoff.slice(0, 5),
    ground: row.ground,
    cap: row.squad_cap,
    fee: row.player_fee,
    penalty: row.no_show_penalty,
    kind: row.kind as ClubFixture["kind"],
    status: row.status as ClubFixture["status"],
    players: players
      .filter((player) => player.fixture_id === row.id)
      .map((player) => ({
        memberId: player.member_id,
        available: player.available,
        confirmed: player.confirmed,
        noShow: player.no_show,
      })),
  }));

  return {
    mode: "live",
    today,
    viewer: {
      memberId: members.find((row) => row.user_id === userId)?.id ?? null,
      isAdmin: adminIds.has(userId),
    },
    members: members.map((row) => ({
      id: row.id,
      userId: row.user_id,
      name: row.full_name,
      phone: row.phone,
      dateOfBirth: row.date_of_birth,
      profession: row.profession,
      nativePlace: row.native_place,
      hometown: hometownOf(row),
      localAddress: row.local_address,
      bloodGroup: row.blood_group,
      emergencyPhone: row.emergency_contact_phone,
      emergencyRelation: row.emergency_contact_relation,
      status: row.status,
      joined: row.joined_at,
      isAdmin: row.user_id !== null && adminIds.has(row.user_id),
      attendance: attendanceRate(clubSessions, row.id),
      availability: availabilityOf(clubFixtures, row.id, row.joined_at, today),
    })),
    sessions: clubSessions,
    disabledDates: overrides.map((row) => row.session_date),
    fixtures: sortFixtures(clubFixtures),
    // A view's columns are typed as nullable, but these all come from required ones.
    charges: charges.map((row): ChargeBalance => ({
      id: row.id!,
      memberId: row.member_id!,
      type: row.fee_type!,
      description: row.description!,
      amount: row.amount!,
      date: row.due_date!,
      outstanding: row.outstanding!,
      status: row.status as ChargeBalance["status"],
    })),
    payments: payments.map((row): Payment => ({
      id: row.id,
      memberId: row.member_id,
      type: row.fee_type,
      amount: row.amount,
      date: row.payment_date,
      method: row.method,
      status: row.status as Payment["status"],
    })),
    contributions: contributions.map((row) => ({
      id: row.id,
      memberId: row.member_id,
      item: row.item,
      quantity: row.quantity,
      value: row.value,
      date: row.contribution_date,
    })),
    thulli: thulli.map((row): ThulliContribution => ({
      id: row.id,
      memberId: row.member_id,
      amount: row.amount,
      date: row.contribution_date,
      method: row.method,
      notes: row.notes,
      // Every record from before members could send their own in was added by an admin.
      status: row.status === "pending" ? "pending" : "confirmed",
    })),
    notes: Object.fromEntries(notes.map((row) => [row.member_id, row.notes])),
  };
}

/** Share of the completed sessions this member was marked for that they came to. */
export function attendanceRate(sessions: ClubSession[], memberId: string) {
  const taken = sessions.filter(
    (session) => session.status === "completed" && session.recorded.includes(memberId),
  );
  return percentage(
    taken.filter((session) => session.attended.includes(memberId)).length,
    taken.length,
  );
}

/** Share of the matches played since joining that the member said they could play. */
export function availabilityOf(
  fixtures: ClubFixture[],
  memberId: string,
  joined: string,
  today: string,
) {
  const played = fixtures.filter(
    (fixture) => fixture.status !== "cancelled" && fixture.date >= joined && fixture.date <= today,
  );
  const available = played.filter((fixture) =>
    fixture.players.some((player) => player.memberId === memberId && player.available),
  );
  return percentage(available.length, played.length);
}
