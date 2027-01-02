import { queryOptions } from "@tanstack/react-query";
import { supabase as db } from "@/integrations/supabase/client";
import { addDays, type ClubSession } from "@/lib/club-data";
import { readAll } from "@/lib/club-live";

/** How far back the app lists sessions. Older ones are on the club website. */
export const RECENT_DAYS = 30;

export type AppSession = Pick<ClubSession, "id" | "date" | "start" | "end" | "ground" | "status">;
/** Member id to whether they came. Holds only the members it knows about. */
export type Marks = Record<string, boolean>;

const counted = { count: "exact" } as const;

/** Sessions up to today, newest first. */
export const sessionsQuery = (today: string) =>
  queryOptions({
    queryKey: ["sessions", today],
    queryFn: async () => {
      const rows = await readAll((from, to) =>
        db
          .from("sessions")
          .select("id,session_date,starts_at,ends_at,ground,status", counted)
          .gte("session_date", addDays(today, -RECENT_DAYS))
          .lte("session_date", today)
          .order("session_date", { ascending: false })
          .range(from, to),
      );
      return rows.map((row): AppSession => ({
        id: row.id,
        date: row.session_date,
        start: row.starts_at.slice(0, 5),
        end: row.ends_at.slice(0, 5),
        ground: row.ground,
        status: row.status as AppSession["status"],
      }));
    },
  });

/** Everyone who may attend sessions. */
export const membersQuery = () =>
  queryOptions({
    queryKey: ["members"],
    queryFn: () =>
      readAll((from, to) =>
        db
          .from("members")
          .select("id,full_name", counted)
          .eq("status", "approved")
          .order("full_name")
          .order("id")
          .range(from, to),
      ),
  });

export const marksQuery = (sessionId: string) =>
  queryOptions({
    queryKey: ["marks", sessionId],
    queryFn: async (): Promise<Marks> => {
      const rows = await readAll((from, to) =>
        db
          .from("attendance")
          .select("member_id,attended", counted)
          .eq("session_id", sessionId)
          .order("member_id")
          .range(from, to),
      );
      return Object.fromEntries(rows.map((row) => [row.member_id, row.attended]));
    },
  });

/** One member's own marks, by session id. */
export const myMarksQuery = (memberId: string) =>
  queryOptions({
    queryKey: ["my-marks", memberId],
    queryFn: async (): Promise<Marks> => {
      const rows = await readAll((from, to) =>
        db
          .from("attendance")
          .select("session_id,attended", counted)
          .eq("member_id", memberId)
          .order("session_id")
          .range(from, to),
      );
      return Object.fromEntries(rows.map((row) => [row.session_id, row.attended]));
    },
  });

/** The details a session gets when it is started from the app. */
export async function loadSessionDefaults() {
  const { data, error } = await db
    .from("club_settings")
    .select("home_ground,session_start,session_end")
    .eq("id", 1)
    .single();
  if (error) throw error;
  return data;
}

// Marks that aren't saved yet are kept on the phone, because Android may close the app when the
// person takes a call or switches to another app.
const draftKey = (sessionId: string) => `attendance-draft:${sessionId}`;

export function readDraft(sessionId: string): Marks {
  try {
    return JSON.parse(localStorage.getItem(draftKey(sessionId)) ?? "{}") as Marks;
  } catch {
    return {};
  }
}
export function writeDraft(sessionId: string, draft: Marks) {
  try {
    if (Object.keys(draft).length === 0) localStorage.removeItem(draftKey(sessionId));
    else localStorage.setItem(draftKey(sessionId), JSON.stringify(draft));
  } catch {
    // Storage is full or blocked: the marks still last while the app stays open.
  }
}
