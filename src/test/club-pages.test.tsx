import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { fireEvent, render as renderPlain, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { AdminForm, EditMyDetails } from "@/components/club/member-actions";
import { FixtureForm, SquadForm } from "@/components/club/match-forms";
import { MarkPaid, PaymentForm } from "@/components/club/payment-form";
import { ContributeThulli, ThulliForm, ThulliPanel } from "@/components/club/thulli";
import { SessionForm } from "@/components/club/session-forms";
import { ClubContext } from "@/hooks/use-club";
import { recentMonths, type ClubData } from "@/lib/club-data";
import { previewClub, previewFixtures, previewMembers } from "@/lib/club-preview";
import { ADMIN_LIMIT_ERROR } from "@/lib/club-rules";
import { routeTree } from "@/routeTree.gen";

vi.mock("@/components/club/member-link", () => ({
  MemberLink: ({ memberId }: { memberId: string }) => <span>{memberId}</span>,
}));

const render = (ui: ReactNode) => renderPlain(<ClubContext value={previewClub}>{ui}</ClubContext>);

describe("Club pages", () => {
  it.each([
    ["/members", "/members/"],
    ["/members/arjun", "/members/$memberId"],
    ["/profile", "/profile"],
    ["/sessions", "/sessions"],
    ["/matches", "/matches"],
    ["/finance", "/finance"],
    ["/equipment", "/equipment"],
    ["/settings", "/settings"],
    ["/gallery", "/gallery"],
  ])("serves %s", (path, routeId) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(path).at(-1)?.routeId).toBe(routeId);
  });
});

describe("Club forms", () => {
  it("lists months back across a new year", () => {
    expect(recentMonths("2027-01-31", 3)).toEqual(["2027-01-01", "2026-12-01", "2026-11-01"]);
  });

  it("shows what a partial payment clears", () => {
    render(<PaymentForm initialMemberId="arjun" initialType="Monthly Fee" />);
    fireEvent.change(screen.getByLabelText("Amount (SAR)"), { target: { value: "7" } });
    expect(screen.getByText("October 2026 membership: cleared")).toBeInTheDocument();
    expect(screen.getByText("November 2026 membership: SAR 3 left")).toBeInTheDocument();
    expect(screen.getByText("SAR 8 left to pay")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Amount (SAR)"), { target: { value: "16" } });
    expect(screen.getByRole("alert")).toHaveTextContent("exceeds the outstanding balance");
  });

  it("explains why a payment can't be marked paid when no fee was charged", () => {
    const club: ClubData = { ...previewClub, mode: "live", charges: [] };
    const payment = { ...previewClub.payments[0]!, type: "Monthly Fee" as const, amount: 5 };
    renderPlain(
      <QueryClientProvider client={new QueryClient()}>
        <ClubContext value={club}>
          <MarkPaid payment={payment} />
        </ClubContext>
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Mark paid" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Use “Charge monthly fee” first.");
    expect(screen.getByRole("button", { name: "Mark paid" })).toBeDisabled();
  });

  it("opens a member's details with the choices they made, without a position", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <EditMyDetails member={previewMembers.find((member) => member.id === "arjun")!} />
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Edit my details" }));
    expect(screen.getByLabelText("Full name")).toHaveValue("Arjun Nair");
    expect(screen.getByLabelText("Profession")).toHaveValue("Other");
    expect(screen.getByLabelText("Type the profession")).toHaveValue("Software engineer");
    for (const name of [
      "Hometown district: Ernakulam",
      "Taluk: Kochi",
      "Panchayat or municipality: Kochi Corporation",
      "Post office and PIN code: Kochi, 682001",
    ])
      expect(screen.getByRole("combobox", { name })).toBeInTheDocument();
    for (const label of [/^Blood group/, /^Emergency contact/, /^Hometown emergency contact/])
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    expect(screen.queryByLabelText(/position/i)).toBeNull();
  });

  it("starts a new fixture from the fee in Club settings for its type", () => {
    render(<FixtureForm bigGround="Big ground" fees={{ friday: 7, tournament: 20 }} />);
    expect(screen.getByLabelText("Fee (SAR)")).toHaveValue(7);
    fireEvent.change(screen.getByLabelText("Type"), { target: { value: "tournament" } });
    expect(screen.getByLabelText("Fee (SAR)")).toHaveValue(20);
  });

  it("keeps an existing fixture's own fee when its type changes", () => {
    const fixture = previewFixtures.find((f) => f.id === "m2")!;
    render(<FixtureForm bigGround="Big ground" fixture={{ ...fixture, fee: 8 }} />);
    fireEvent.change(screen.getByLabelText("Type"), { target: { value: "tournament" } });
    expect(screen.getByLabelText("Fee (SAR)")).toHaveValue(8);
  });

  it("lists Thulli contributions under a Malayalam heading, with their total", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ThulliPanel rows={previewClub.thulli} filtered={false} />
      </QueryClientProvider>,
    );
    expect(screen.getByText("തുള്ളി")).toHaveAttribute("lang", "ml");
    // A contribution still to be confirmed isn't counted.
    expect(screen.getByText("SAR 100")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Confirm Thulli/ })).toHaveLength(1);
  });

  it("offers the Thulli button only to approved members, without listing anyone else", () => {
    const as = (memberId: string) =>
      renderPlain(
        <QueryClientProvider client={new QueryClient()}>
          <ClubContext value={{ ...previewClub, viewer: { memberId, isAdmin: false } }}>
            <ContributeThulli />
          </ClubContext>
        </QueryClientProvider>,
      );
    const pending = as("vivek");
    expect(screen.queryByRole("button")).toBeNull();
    pending.unmount();
    as("arjun");
    fireEvent.click(screen.getByRole("button", { name: "Contribute to Thulli" }));
    expect(screen.getByLabelText("Amount (SAR)")).toBeInTheDocument();
    expect(screen.queryByLabelText("Member")).toBeNull();
  });

  it("refuses a Thulli contribution of nothing and leaves out rejected members", () => {
    render(<ThulliForm />);
    fireEvent.change(screen.getByLabelText("Amount (SAR)"), { target: { value: "0" } });
    expect(screen.getByRole("alert")).toHaveTextContent("greater than zero");
    expect(screen.queryByRole("option", { name: "Rohan Das" })).toBeNull();
  });

  it("stops a squad at its cap", () => {
    const fixture = previewFixtures.find((f) => f.cap < f.players.length)!;
    render(<SquadForm fixture={fixture} />);
    const boxes = screen.getAllByRole("checkbox");
    boxes.slice(0, fixture.cap).forEach((box) => fireEvent.click(box));
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(boxes[fixture.cap]!);
    expect(screen.getByRole("alert")).toHaveTextContent("Squad limit reached");
  });

  it("blocks a fourth admin and never offers rejected members", () => {
    const members = previewMembers.map((m) => (m.id === "arjun" ? { ...m, isAdmin: true } : m));
    render(<AdminForm members={members} />);
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.change(screen.getByLabelText("Make admin"), { target: { value: "shahid" } });
    expect(screen.getByRole("alert")).toHaveTextContent(ADMIN_LIMIT_ERROR);
    expect(screen.queryByRole("option", { name: "Rohan Das" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Remove Arjun Nair as admin" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("never leaves the club without an admin", () => {
    render(<AdminForm members={previewMembers} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove Adel Ibrahim as admin" }));
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Remove Faisal Ahmed as admin" }));
    expect(screen.getByRole("alert")).toHaveTextContent("at least one admin");
  });

  it("offers only members with an account as admins", () => {
    const members = previewMembers.map((m) => (m.id === "arjun" ? { ...m, userId: null } : m));
    render(<AdminForm members={members} />);
    expect(screen.queryByRole("option", { name: "Arjun Nair" })).toBeNull();
  });

  it("asks before replacing a session on the same date", () => {
    render(<SessionForm defaults={{ start: "05:15", end: "06:45", ground: "Home" }} />);
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-12-26" } });
    expect(screen.getByRole("alert")).toHaveTextContent("already exists");
    fireEvent.click(screen.getByRole("checkbox"));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
