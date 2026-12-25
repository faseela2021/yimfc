import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ClubGate } from "@/components/club/club-gate";
import { DataTable, FilterChips } from "@/components/club/fields";
import { AddMember, ManageAdmins, MemberReviewActions } from "@/components/club/member-actions";
import { MemberLink } from "@/components/club/member-link";
import { StatusBadge, Workspace } from "@/components/club/workspace";
import { Input } from "@/components/ui/input";
import { useClub } from "@/hooks/use-club";
import { memberBalance, rateLabel } from "@/lib/club-data";
import { ADMIN_LIMIT, meta, sar, type MemberStatus } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export const Route = createFileRoute("/members/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("Members", "The club roster, approvals, registration payments and admins."),
  component: () => (
    <ClubGate title="Members" adminOnly>
      <MembersPage />
    </ClubGate>
  ),
});

function MembersPage() {
  const club = useClub();
  const { members } = club;
  const [status, setStatus] = useState<"all" | MemberStatus>("all");
  const [search, setSearch] = useState("");
  const count = (value: MemberStatus) => members.filter((m) => m.status === value).length;
  const shown = members.filter(
    (member) =>
      (status === "all" || member.status === status) &&
      member.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const admins = members.filter((member) => member.isAdmin).length;
  return (
    <Workspace
      title="Members"
      subtitle={`Approve new players, confirm registration payments and manage admins (${admins} of ${ADMIN_LIMIT}).`}
      action={
        <div className="flex flex-wrap gap-2">
          <ManageAdmins />
          <AddMember />
        </div>
      }
    >
      <div className="mb-5 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <FilterChips
          label="Filter by status"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: `All (${members.length})` },
            { value: "pending", label: `Pending (${count("pending")})` },
            { value: "approved", label: `Approved (${count("approved")})` },
            { value: "rejected", label: `Rejected (${count("rejected")})` },
          ]}
        />
        <Input
          type="search"
          aria-label="Search members by name"
          placeholder="Search by name"
          className="bg-card lg:w-64"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <div className="panel overflow-hidden">
        <DataTable
          empty={
            shown.length === 0 &&
            (members.length === 0 ? "No members yet." : "No members match this search.")
          }
          columns={[
            { label: "Member" },
            { label: "Status" },
            { label: "Registration", className: "hidden sm:table-cell" },
            { label: "Attendance", className: "hidden md:table-cell" },
            { label: "Balance", className: "hidden sm:table-cell" },
            { label: "Actions" },
          ]}
        >
          {shown.map((member) => (
            <tr key={member.id}>
              <td>
                <MemberLink memberId={member.id} />
                {member.isAdmin && (
                  <span className="ml-[42px] block text-[11px] text-muted-foreground">Admin</span>
                )}
              </td>
              <td>
                <StatusBadge status={member.status} />
              </td>
              <td className="hidden sm:table-cell">
                {member.registrationPaid ? "Paid" : "Not paid"}
              </td>
              <td className="hidden md:table-cell">{rateLabel(member.attendance)}</td>
              <td className="hidden whitespace-nowrap font-semibold sm:table-cell">
                {sar(memberBalance(club, member.id))}
              </td>
              <td>
                <div className="flex flex-wrap gap-2">
                  <MemberReviewActions member={member} />
                </div>
              </td>
            </tr>
          ))}
        </DataTable>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Members can play once they are approved and their registration payment is confirmed.
      </p>
    </Workspace>
  );
}
