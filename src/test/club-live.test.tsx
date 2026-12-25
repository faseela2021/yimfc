import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ClubAction, FormOutcome } from "@/components/club/club-action";
import { ClubGate } from "@/components/club/club-gate";
import { ClubContext, useClub } from "@/hooks/use-club";
import { ClubError, saveErrorMessage } from "@/lib/club-actions";
import {
  clubToday,
  initials,
  sortFixtures,
  squadCandidates,
  type ClubData,
  type ClubFixture,
} from "@/lib/club-data";
import { attendanceRate, availabilityOf, readAll } from "@/lib/club-live";
import { previewClub, previewFixtures } from "@/lib/club-preview";

const state = vi.hoisted(() => ({
  session: undefined as unknown,
  loadClub: vi.fn(),
}));
vi.mock("@/hooks/use-account", () => ({ useSession: () => state.session }));
vi.mock("@/lib/club-live", async (original) => ({
  ...(await original<typeof import("@/lib/club-live")>()),
  loadClub: state.loadClub,
}));
vi.mock("@/components/club/workspace", () => ({
  Workspace: ({ subtitle, children }: { subtitle: string; children: ReactNode }) => (
    <div>
      {subtitle}
      {children}
    </div>
  ),
}));
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
}));

const liveClub: ClubData = { ...previewClub, mode: "live" };
const withQueries = (ui: ReactNode) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {ui}
    </QueryClientProvider>,
  );
const Page = () => <p>Showing the {useClub().mode} club</p>;

describe("Choosing sample or real records", () => {
  beforeEach(() => {
    state.loadClub.mockReset();
  });
  const open = (adminOnly = false) =>
    withQueries(
      <ClubGate title="Page" adminOnly={adminOnly}>
        <Page />
      </ClubGate>,
    );

  it("shows visitors the sample and never asks for real records", () => {
    state.session = null;
    open(true);
    expect(screen.getByText("Showing the sample club")).toBeInTheDocument();
    expect(state.loadClub).not.toHaveBeenCalled();
  });
  it("shows neither while it is still checking who is there", () => {
    state.session = undefined;
    open();
    expect(screen.queryByText(/Showing the/)).toBeNull();
  });
  it("shows real records to someone signed in", async () => {
    state.session = { user: { id: "u1" } };
    state.loadClub.mockResolvedValue(liveClub);
    open(true);
    expect(await screen.findByText("Showing the live club")).toBeInTheDocument();
    expect(state.loadClub).toHaveBeenCalledWith("u1");
  });
  it("shows an error, not the sample, when real records fail to load", async () => {
    state.session = { user: { id: "u1" } };
    state.loadClub.mockRejectedValue(new Error("offline"));
    open();
    expect(await screen.findByRole("alert")).toHaveTextContent("Nothing is lost");
    expect(screen.queryByText(/Showing the/)).toBeNull();
  });
  it("keeps members out of admin pages", async () => {
    state.session = { user: { id: "u1" } };
    state.loadClub.mockResolvedValue({
      ...liveClub,
      viewer: { memberId: "arjun", isAdmin: false },
    });
    open(true);
    expect(await screen.findByText("Only club admins can open this page.")).toBeInTheDocument();
    expect(screen.queryByText(/Showing the/)).toBeNull();
  });
});

describe("Saving a form", () => {
  const openForm = (club: ClubData, onSave: () => Promise<void>, error: string | null = null) => {
    withQueries(
      <ClubContext value={club}>
        <ClubAction label="Open" title="Form" saveLabel="Save" onSave={onSave}>
          <FormOutcome error={error} />
        </ClubAction>
      </ClubContext>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    return screen.getByRole("button", { name: /^Save/ });
  };

  it("never saves from the sample club", () => {
    const onSave = vi.fn();
    const button = openForm(previewClub, onSave);
    expect(button).toBeDisabled();
    fireEvent.submit(button.closest("form")!);
    expect(onSave).not.toHaveBeenCalled();
  });
  it("can't be saved while the form shows a problem", () => {
    expect(openForm(liveClub, vi.fn(), "Too many players.")).toBeDisabled();
  });
  it("closes after saving", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    fireEvent.click(openForm(liveClub, onSave));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onSave).toHaveBeenCalledTimes(1);
  });
  it("stays open and says why when the database refuses", async () => {
    const refusal = { code: "P0001", message: "Squad limit reached." };
    fireEvent.click(openForm(liveClub, vi.fn().mockRejectedValue(refusal)));
    expect(await screen.findByRole("alert")).toHaveTextContent("Squad limit reached.");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
  it("shows only messages written for people", () => {
    expect(saveErrorMessage(new ClubError("Enter a name."))).toBe("Enter a name.");
    expect(saveErrorMessage({ code: "42501", message: "row-level security" })).toMatch(/admin/);
    expect(saveErrorMessage({ code: "23505", message: "duplicate key" })).not.toMatch(/duplicate/);
  });
});

describe("Reading real records", () => {
  it("keeps asking until it has every row", async () => {
    const rows = Array.from({ length: 2300 }, (_, i) => i);
    // Returns at most 900 rows, fewer than were asked for.
    const page = vi.fn(async (from: number, to: number) => ({
      data: rows.slice(from, Math.min(to + 1, from + 900)),
      error: null,
      count: rows.length,
    }));
    expect(await readAll(page)).toEqual(rows);
    expect(page).toHaveBeenCalledTimes(3);
  });
  it("counts attendance only where it was taken for the member", () => {
    expect(attendanceRate(previewClub.sessions, "rahul")).toBe(67);
    expect(attendanceRate(previewClub.sessions, "vivek")).toBeNull();
  });
  it("counts availability over matches played since joining, leaving out cancelled ones", () => {
    const [match] = previewFixtures as [ClubFixture];
    const said = (id: string, date: string, available: boolean, status = match.status) => ({
      ...match,
      id,
      date,
      status,
      players: [{ memberId: "a", available, confirmed: false, noShow: false }],
    });
    const fixtures = [
      said("before", "2026-08-01", false),
      said("yes", "2026-10-02", true),
      said("no", "2026-10-09", false),
      said("off", "2026-10-16", false, "cancelled"),
      said("future", "2026-12-04", false),
    ];
    expect(availabilityOf(fixtures, "a", "2026-09-01", "2026-11-01")).toBe(50);
    expect(availabilityOf(fixtures, "a", "2027-01-01", "2026-11-01")).toBeNull();
  });
  it("offers members who haven't answered for the squad, but not those who said no", () => {
    const fixture: ClubFixture = {
      ...previewFixtures[0]!,
      players: [
        { memberId: "adel", available: false, confirmed: false, noShow: false },
        { memberId: "arjun", available: true, confirmed: false, noShow: false },
      ],
    };
    const names = squadCandidates(liveClub, fixture).map((member) => member.id);
    expect(names).toEqual(["arjun", "faisal", "rahul", "shahid"]);
  });
  it("puts open matches first in date order, then past ones newest first", () => {
    expect(sortFixtures(previewFixtures).map((fixture) => fixture.id)).toEqual([
      "m1",
      "m2",
      "m4",
      "m3",
    ]);
  });
  it("uses the date in Riyadh and copes with one-word names", () => {
    expect(clubToday(new Date("2026-12-25T21:30:00Z"))).toBe("2026-12-26");
    expect([initials("Adel Ibrahim"), initials("Adel"), initials(" ")]).toEqual(["AI", "A", "?"]);
  });
});
