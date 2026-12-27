import { useEffect, useState, type ReactNode } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Check, LogOut, Search } from "lucide-react";
import { SignInForm } from "@/components/club/auth-forms";
import { Crest } from "@/components/club/brand";
import { SelectField } from "@/components/club/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMyMembership, useSession } from "@/hooks/use-account";
import { supabase } from "@/integrations/supabase/client";
import { addSession, saveAttendance, saveErrorMessage } from "@/lib/club-actions";
import { clubToday, dayName, initials, shortDate } from "@/lib/club-data";
import { timeLabel } from "@/lib/club-rules";
import { cn } from "@/lib/utils";
import {
  loadSessionDefaults,
  marksQuery,
  membersQuery,
  myMarksQuery,
  readDraft,
  sessionsQuery,
  writeDraft,
  type AppSession,
  type Marks,
} from "./attendance-data";

const WEBSITE = "https://yimfc.lovable.app";

/** The whole attendance app: the Android app and the website's /attendance page both show it. */
export function AttendanceApp() {
  // Its own client, because the website's waits silently while the phone reports no connection.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { networkMode: "always", retry: 1 },
          mutations: { networkMode: "always" },
        },
      }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <Screens />
    </QueryClientProvider>
  );
}

function Screens() {
  const session = useSession();
  if (session === undefined) return <Notice>Opening…</Notice>;
  if (session === null) return <SignIn />;
  return <SignedIn key={session.user.id} userId={session.user.id} />;
}

function SignIn() {
  return (
    <main className="mx-auto max-w-md px-6 py-12">
      <Crest />
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight">Attendance</h1>
      <p className="mt-3 mb-8 text-sm leading-6 text-muted-foreground">
        Sign in with the same email and password you use on the club website.
      </p>
      <SignInForm />
      <p className="mt-6 text-center text-sm leading-6 text-muted-foreground">
        New here, or forgot your password?{" "}
        <a href={`${WEBSITE}/auth`} className="font-semibold text-primary underline">
          Open the club website
        </a>
      </p>
    </main>
  );
}

function SignedIn({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const today = useToday();
  const membership = useMyMembership(userId);
  const signOut = async () => {
    // Only this phone. The person stays signed in on the website.
    await supabase.auth.signOut({ scope: "local" });
    queryClient.clear();
  };
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <header className="flex items-center justify-between gap-3 bg-club-dark px-4 py-3 text-primary-foreground">
        <h1 className="text-lg font-bold">Attendance</h1>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Sign out"
          className="h-11 w-11"
          onClick={() => void signOut()}
        >
          <LogOut className="h-5 w-5" />
        </Button>
      </header>
      {!membership.data ? (
        <Loading query={membership} />
      ) : membership.data.isAdmin ? (
        <TakeAttendance today={today} />
      ) : membership.data.member?.status === "approved" ? (
        <MyAttendance today={today} memberId={membership.data.member.id} />
      ) : (
        <Notice>
          A club admin has to approve your membership before you can see attendance here.
        </Notice>
      )}
    </div>
  );
}

/** The club's date, brought up to date when the app is opened again on a later day. */
function useToday() {
  const [today, setToday] = useState(() => clubToday());
  useEffect(() => {
    const update = () => setToday(clubToday());
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  return today;
}

function TakeAttendance({ today }: { today: string }) {
  const sessions = useQuery(sessionsQuery(today));
  const [chosenDate, setChosenDate] = useState<string>();
  if (!sessions.data) return <Loading query={sessions} />;

  const date = chosenDate ?? today;
  const session = sessions.data.find((row) => row.date === date);
  const past = sessions.data.filter((row) => row.date !== today && row.status !== "cancelled");
  return (
    <>
      <div className="border-b bg-card px-4 py-4">
        <SelectField
          label="Session"
          value={date}
          onValueChange={setChosenDate}
          options={[
            { value: today, label: `Today, ${shortDate(today)}` },
            ...past.map((row) => ({
              value: row.date,
              label: `${dayName(row.date)}, ${shortDate(row.date)}${row.status === "completed" ? "" : " (not taken)"}`,
            })),
          ]}
        />
        {session && (
          <p className="mt-2 text-xs text-muted-foreground">
            {timeLabel(session.start)} – {timeLabel(session.end)} · {session.ground}
          </p>
        )}
      </div>
      {session?.status === "cancelled" ? (
        <Notice>Today’s session is cancelled. To put it back, edit it on the club website.</Notice>
      ) : session ? (
        <MemberList key={session.id} session={session} />
      ) : (
        <StartSession today={today} />
      )}
    </>
  );
}

function StartSession({ today }: { today: string }) {
  const queryClient = useQueryClient();
  const start = useMutation({
    mutationFn: async () => {
      const defaults = await loadSessionDefaults();
      const form = new FormData();
      form.set("date", today);
      form.set("start", defaults.session_start.slice(0, 5));
      form.set("end", defaults.session_end.slice(0, 5));
      form.set("ground", defaults.home_ground);
      await addSession(form);
    },
    // Also after a failure, which may mean that someone else has just added the session.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["sessions"] }),
  });
  return (
    <Notice>
      There is no session today.
      <Button
        className="mt-5 h-12 w-full"
        disabled={start.isPending}
        onClick={() => start.mutate()}
      >
        {start.isPending ? "Adding…" : "Add today’s session"}
      </Button>
      {start.isError && <Problem>{saveErrorMessage(start.error)}</Problem>}
    </Notice>
  );
}

function MemberList({ session }: { session: AppSession }) {
  const queryClient = useQueryClient();
  const members = useQuery(membersQuery());
  const saved = useQuery(marksQuery(session.id));
  // Only what was changed here, so that marks loaded later from another admin still show.
  const [draft, setDraft] = useState(() => readDraft(session.id));
  const [search, setSearch] = useState("");

  const changeDraft = (next: Marks) => {
    setDraft(next);
    writeDraft(session.id, next);
  };
  const save = useMutation({
    mutationFn: async (attended: string[]) => {
      const form = new FormData();
      attended.forEach((id) => form.append("attended", id));
      await saveAttendance(session.id, members.data ?? [], form);
      return attended;
    },
    onSuccess: (attended) => {
      queryClient.setQueryData(
        marksQuery(session.id).queryKey,
        Object.fromEntries(
          (members.data ?? []).map((member) => [member.id, attended.includes(member.id)]),
        ),
      );
      changeDraft({});
      return queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
  });

  if (!members.data) return <Loading query={members} />;
  if (!saved.data) return <Loading query={saved} />;
  if (members.data.length === 0)
    return <Notice>No members can attend yet. Approve them on the club website first.</Notice>;

  const marks = { ...saved.data, ...draft };
  const attended = members.data.filter((member) => marks[member.id]).map((member) => member.id);
  const taken = session.status === "completed";
  const changed = Object.keys(draft).length > 0;
  const words = search.trim().toLowerCase();
  const shown = members.data.filter((member) => member.full_name.toLowerCase().includes(words));

  const mark = (memberId: string, came: boolean) => {
    save.reset();
    const { [memberId]: _previous, ...others } = draft;
    const asSaved = (saved.data[memberId] ?? false) === came;
    changeDraft(asSaved ? others : { ...others, [memberId]: came });
  };

  return (
    <>
      <div className="relative px-4 pt-4">
        <Search className="absolute top-7 left-7 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Find a member"
          placeholder="Find a member"
          className="h-11 bg-card pl-10"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <ul className="flex-1 space-y-2 px-4 py-4">
        {shown.map((member) => {
          const came = marks[member.id] ?? false;
          return (
            <li key={member.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={came}
                disabled={save.isPending}
                onClick={() => mark(member.id, !came)}
                className={cn(
                  "flex min-h-14 w-full items-center gap-3 rounded-xl border bg-card px-3 py-2 text-left",
                  came && "border-primary bg-secondary",
                )}
              >
                <span
                  aria-hidden
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-muted-foreground"
                >
                  {initials(member.full_name)}
                </span>
                <span className="min-w-0 flex-1 text-base font-medium break-words">
                  {member.full_name}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2",
                    came && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {came && <Check className="h-4 w-4" strokeWidth={3} />}
                </span>
              </button>
            </li>
          );
        })}
        {shown.length === 0 && (
          <li className="py-8 text-center text-sm text-muted-foreground">No member found.</li>
        )}
      </ul>
      <div className="sticky bottom-0 border-t bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        {save.isError && <Problem>{saveErrorMessage(save.error)}</Problem>}
        <div className="flex items-center justify-between gap-4">
          <div role="status">
            <p className="text-base font-bold">
              {attended.length} of {members.data.length} came
            </p>
            <p className="text-xs text-muted-foreground">
              {changed ? "Not saved yet" : taken ? "Saved" : "Not taken yet"}
            </p>
          </div>
          <Button
            className="h-12 px-6 text-base"
            disabled={save.isPending || (taken && !changed)}
            onClick={() => save.mutate(attended)}
          >
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>
    </>
  );
}

/** What a member sees: the database lets them read only their own marks, and change none. */
function MyAttendance({ today, memberId }: { today: string; memberId: string }) {
  const sessions = useQuery(sessionsQuery(today));
  const marks = useQuery(myMarksQuery(memberId));
  if (!sessions.data) return <Loading query={sessions} />;
  if (!marks.data) return <Loading query={marks} />;
  const mine = sessions.data.filter(
    (session) => session.status === "completed" && session.id in marks.data,
  );
  return (
    <main className="px-4 py-5">
      <h2 className="text-lg font-bold">Your recent sessions</h2>
      <p className="mt-1 text-sm text-muted-foreground">Only club admins can mark attendance.</p>
      <ul className="mt-4 space-y-2">
        {mine.map((session) => (
          <li
            key={session.id}
            className="flex min-h-14 items-center justify-between gap-3 rounded-xl border bg-card px-4"
          >
            <span className="text-sm font-medium">
              {dayName(session.date)}, {shortDate(session.date)}
            </span>
            <span
              className={cn(
                "text-sm font-semibold",
                marks.data[session.id] ? "text-primary" : "text-muted-foreground",
              )}
            >
              {marks.data[session.id] ? "You came" : "You missed it"}
            </span>
          </li>
        ))}
      </ul>
      {mine.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No attendance has been taken for you yet.
        </p>
      )}
    </main>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="px-6 py-14 text-center text-sm leading-6 text-muted-foreground">{children}</div>
  );
}

function Problem({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="my-3 rounded-lg bg-danger-soft px-4 py-3 text-left text-sm text-destructive"
    >
      {children}
    </p>
  );
}

function Loading({ query }: { query: { isError: boolean; refetch: () => unknown } }) {
  if (!query.isError) return <Notice>Loading…</Notice>;
  return (
    <Notice>
      The club’s records didn’t load. Check your internet connection.
      <Button className="mt-5 h-12 w-full" onClick={() => void query.refetch()}>
        Try again
      </Button>
    </Notice>
  );
}
