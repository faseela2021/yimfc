import type { ReactNode } from "react";
import { Activity, CalendarCheck, Package, Wallet } from "lucide-react";
import { DataTable, PanelHeader } from "./fields";
import { EditMember, EditMyDetails, EditNotes, MemberReviewActions } from "./member-actions";
import { MemberAvatar } from "./member-avatar";
import { MemberPhotoActions } from "./member-photo";
import { ChargeMonthlyFee, RecordPayment } from "./payment-form";
import { ThulliHeading } from "./thulli";
import { StatCard, StatusBadge } from "./workspace";
import { useClub } from "@/hooks/use-club";
import {
  ATTENDANCE_DAYS,
  dayName,
  isEligible,
  memberBalance,
  memberCharges,
  monthLabel,
  rateLabel,
  shortDate,
  type ClubMember,
} from "@/lib/club-data";
import { hometownRows } from "@/lib/hometown";
import { monthlyCarryover, sar, timeLabel } from "@/lib/club-rules";

/**
 * One member's full record. Admins also get the review actions, payment recording and notes;
 * members see the same record of their own, without them.
 */
export function MemberProfile({
  member,
  viewer,
}: {
  member: ClubMember;
  viewer: "admin" | "member";
}) {
  const club = useClub();
  const isAdmin = viewer === "admin";
  const charges = memberCharges(club, member.id).sort((a, b) => b.date.localeCompare(a.date));
  const payments = club.payments.filter((payment) => payment.memberId === member.id);
  const contributions = club.contributions.filter((item) => item.memberId === member.id);
  const thulli = club.thulli.filter((row) => row.memberId === member.id);
  const playable = isEligible(member);
  const sessions = club.sessions.filter(
    (session) => session.status === "completed" && session.recorded.includes(member.id),
  );
  const carryover = monthlyCarryover(charges);
  return (
    <div className="space-y-6">
      <div className="panel flex flex-wrap items-center gap-5 p-6">
        <MemberAvatar
          memberId={member.id}
          name={member.name}
          className="h-20 w-20 font-display text-lg font-extrabold"
        />
        <div className="min-w-[200px] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold">{member.name}</h2>
            <StatusBadge status={member.status} />
            {member.isAdmin && (
              <span className="rounded-full bg-club-dark px-2.5 py-1 text-[10px] font-semibold text-primary-foreground">
                Admin
              </span>
            )}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Joined {shortDate(member.joined)}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {playable ? "Can play" : "Cannot play yet"}
          </p>
          {(isAdmin || member.status !== "rejected") && (
            <div className="mt-3">
              <MemberPhotoActions member={member} />
            </div>
          )}
        </div>
        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <MemberReviewActions member={member} />
            {member.status !== "rejected" && (
              <>
                <ChargeMonthlyFee memberId={member.id} size="sm" />
                <RecordPayment memberId={member.id} size="sm" variant="outline" />
              </>
            )}
          </div>
        )}
      </div>

      <div className="panel">
        <PanelHeader
          title="Personal details"
          action={isAdmin ? <EditMember member={member} /> : <EditMyDetails member={member} />}
        />
        <dl className="grid gap-5 p-5 text-xs sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Phone", member.phone],
            ["Date of birth", member.dateOfBirth && shortDate(member.dateOfBirth)],
            ["Profession", member.profession],
            ["Local address", member.localAddress],
            ["Blood group", member.bloodGroup],
            ["Emergency contact number", member.emergencyPhone],
            ["Relation with contact", member.emergencyRelation],
            ...hometownRows(member.hometown, member.nativePlace),
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-[11px] text-muted-foreground">{label}</dt>
              <dd className="mt-1 break-words font-medium">{value || "Not given"}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          label="Outstanding balance"
          value={sar(memberBalance(club, member.id))}
          detail="All unpaid fees combined"
          icon={Wallet}
        />
        <StatCard
          label="Attendance rate"
          value={rateLabel(member.attendance)}
          detail={`Morning sessions, last ${ATTENDANCE_DAYS} days`}
          icon={Activity}
        />
        <StatCard
          label="Availability rate"
          value={rateLabel(member.availability)}
          detail="Matches played since joining"
          icon={CalendarCheck}
        />
        <StatCard
          label="Club contributions"
          value={sar(contributions.reduce((sum, item) => sum + item.value, 0))}
          detail={`${contributions.length} recorded`}
          icon={Package}
        />
      </div>

      {carryover.length > 0 && (
        <div className="panel p-5">
          <h2 className="text-sm font-bold">Unpaid monthly fees carried over</h2>
          <ol className="mt-4 flex flex-wrap gap-3">
            {carryover.map((month) => (
              <li key={month.date} className="rounded-lg bg-warning-soft px-4 py-3 text-warning">
                <span className="block text-[11px]">{monthLabel(month.date)}</span>
                <strong className="text-sm">{sar(month.balance)}</strong>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Panel title="Fees">
          <DataTable
            empty={charges.length === 0 && "No fees charged."}
            columns={[
              { label: "Fee" },
              { label: "Amount" },
              { label: "Left" },
              { label: "Status" },
            ]}
          >
            {charges.map((charge) => (
              <tr key={charge.id}>
                <td>
                  <span className="font-medium">{charge.description}</span>
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    {charge.type} · {shortDate(charge.date)}
                  </span>
                </td>
                <td className="whitespace-nowrap">{sar(charge.amount)}</td>
                <td className="whitespace-nowrap font-semibold">{sar(charge.outstanding)}</td>
                <td>
                  <StatusBadge status={charge.status} />
                </td>
              </tr>
            ))}
          </DataTable>
        </Panel>
        <Panel title="Payment history">
          <DataTable
            empty={payments.length === 0 && "No payments recorded."}
            columns={[{ label: "Payment" }, { label: "Amount" }, { label: "Status" }]}
          >
            {payments.map((payment) => (
              <tr key={payment.id}>
                <td>
                  <span className="font-medium">{payment.type}</span>
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    {shortDate(payment.date)} · {payment.method}
                  </span>
                </td>
                <td className="whitespace-nowrap font-semibold">{sar(payment.amount)}</td>
                <td>
                  <StatusBadge status={payment.status} />
                </td>
              </tr>
            ))}
          </DataTable>
        </Panel>
        <Panel title="Recent attendance">
          <DataTable
            empty={sessions.length === 0 && "No sessions recorded for this member."}
            columns={[{ label: "Session" }, { label: "Time" }, { label: "Attended" }]}
          >
            {sessions.map((session) => (
              <tr key={session.id}>
                <td>
                  <span className="font-medium">{dayName(session.date)}</span>
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    {shortDate(session.date)}
                  </span>
                </td>
                <td>
                  {timeLabel(session.start)} – {timeLabel(session.end)}
                </td>
                <td className="font-semibold">
                  {session.attended.includes(member.id) ? "Yes" : "No"}
                </td>
              </tr>
            ))}
          </DataTable>
        </Panel>
        <Panel title="Club contributions">
          <DataTable
            empty={contributions.length === 0 && "No contributions recorded."}
            columns={[{ label: "Item" }, { label: "Quantity" }, { label: "Value" }]}
          >
            {contributions.map((item) => (
              <tr key={item.id}>
                <td>
                  <span className="font-medium">{item.item}</span>
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    {shortDate(item.date)}
                  </span>
                </td>
                <td>{item.quantity}</td>
                <td className="font-semibold">{sar(item.value)}</td>
              </tr>
            ))}
          </DataTable>
        </Panel>
        <Panel title={<ThulliHeading />}>
          <DataTable
            empty={thulli.length === 0 && "No Thulli contributions recorded."}
            columns={[{ label: "Contribution" }, { label: "Amount" }, { label: "Status" }]}
          >
            {thulli.map((row) => (
              <tr key={row.id}>
                <td>
                  {shortDate(row.date)} · {row.method}
                </td>
                <td className="whitespace-nowrap font-semibold">{sar(row.amount)}</td>
                <td>
                  <StatusBadge status={row.status} />
                </td>
              </tr>
            ))}
          </DataTable>
        </Panel>
      </div>

      {isAdmin && (
        <div className="panel">
          <PanelHeader
            title="Admin notes"
            detail="Visible to admins only"
            action={<EditNotes member={member} />}
          />
          <p className="p-5 text-xs leading-6 whitespace-pre-line text-muted-foreground">
            {club.notes[member.id] || "No notes yet."}
          </p>
        </div>
      )}
    </div>
  );
}

function Panel({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="panel overflow-hidden">
      <PanelHeader title={title} />
      {children}
    </div>
  );
}
