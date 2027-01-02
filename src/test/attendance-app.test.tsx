import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AttendanceApp } from "@/attendance-app/attendance-app";
import { clubToday } from "@/lib/club-data";

const state = vi.hoisted(() => ({
  isAdmin: true,
  marks: {} as Record<string, boolean>,
  saveAttendance: vi.fn(),
}));
vi.mock("@/hooks/use-account", () => ({
  useSession: () => ({ user: { id: "account" } }),
  useMyMembership: () => ({
    data: { isAdmin: state.isAdmin, member: { id: "anil", status: "approved" } },
  }),
}));
vi.mock("@/lib/club-actions", async (original) => ({
  ...(await original<typeof import("@/lib/club-actions")>()),
  saveAttendance: state.saveAttendance,
}));
vi.mock("@/attendance-app/attendance-data", async (original) => ({
  ...(await original<typeof import("@/attendance-app/attendance-data")>()),
  sessionsQuery: (today: string) => ({
    queryKey: ["sessions", today],
    queryFn: () => [
      {
        id: "today",
        date: clubToday(),
        start: "05:15",
        end: "06:45",
        ground: "Home",
        status: "completed",
      },
    ],
  }),
  membersQuery: () => ({
    queryKey: ["members"],
    queryFn: () => [
      { id: "anil", full_name: "Anil" },
      { id: "basil", full_name: "Basil" },
    ],
  }),
  marksQuery: (id: string) => ({ queryKey: ["marks", id], queryFn: () => state.marks }),
  myMarksQuery: (id: string) => ({ queryKey: ["my-marks", id], queryFn: () => ({ today: true }) }),
}));

const member = (name: string) => screen.findByRole("checkbox", { name });
const savedNames = () => (state.saveAttendance.mock.calls[0]?.[2] as FormData).getAll("attended");

describe("Attendance app", () => {
  beforeEach(() => {
    localStorage.clear();
    state.isAdmin = true;
    state.marks = { anil: true, basil: false };
    state.saveAttendance.mockReset().mockResolvedValue(undefined);
  });

  it("saves the marks already taken together with the new ones", async () => {
    render(<AttendanceApp />);
    expect(await member("Anil")).toBeChecked();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    fireEvent.click(await member("Basil"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Saved")).toBeInTheDocument();
    expect(savedNames()).toEqual(["anil", "basil"]);
    expect(localStorage).toHaveLength(0);
  });

  it("keeps unsaved marks when the phone closes the app", async () => {
    const first = render(<AttendanceApp />);
    fireEvent.click(await member("Basil"));
    first.unmount();
    render(<AttendanceApp />);
    expect(await member("Basil")).toBeChecked();
    expect(screen.getByText("Not saved yet")).toBeInTheDocument();
  });

  it("keeps the marks and says so when saving fails", async () => {
    state.saveAttendance.mockRejectedValue(new Error("offline"));
    render(<AttendanceApp />);
    fireEvent.click(await member("Basil"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("wasn’t saved");
    expect(await member("Basil")).toBeChecked();
  });

  it("shows a member their own attendance and nothing to mark", async () => {
    state.isAdmin = false;
    render(<AttendanceApp />);
    await waitFor(() => expect(screen.getByText("You came")).toBeInTheDocument());
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });
});
