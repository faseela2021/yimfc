import { useState } from "react";
import { FormOutcome, memberOptions, SelectField, TextField } from "./fields";
import { MemberLink } from "./member-link";
import { PreviewAction } from "./workspace";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  memberCharges,
  PREVIEW_TODAY,
  previewMembers,
  previewNotes,
  type PreviewMember,
} from "@/lib/club-preview";
import {
  ADMIN_LIMIT,
  PAYMENT_METHODS,
  promotionError,
  sar,
  totalOutstanding,
} from "@/lib/club-rules";

export function AddMember() {
  return (
    <PreviewAction
      label="Add member"
      title="Add a member"
      description="New members start as pending until an admin approves them."
      saveLabel="Add member"
    >
      <div className="space-y-4">
        <MemberDetailsFields />
        <TextField label="Join date" type="date" defaultValue={PREVIEW_TODAY} />
      </div>
    </PreviewAction>
  );
}

export function EditMember({ member }: { member: PreviewMember }) {
  return (
    <PreviewAction
      label="Edit details"
      title={`Edit details for ${member.name}`}
      saveLabel="Save details"
      size="sm"
      variant="outline"
    >
      <MemberDetailsFields member={member} />
    </PreviewAction>
  );
}

/** The personal details the club stores for each member. */
export function MemberDetailsFields({ member }: { member?: PreviewMember }) {
  return (
    <div className="space-y-4">
      <TextField label="Full name" autoComplete="off" defaultValue={member?.name} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Phone" type="tel" autoComplete="off" defaultValue={member?.phone} />
        <TextField
          label="Date of birth"
          type="date"
          max={PREVIEW_TODAY}
          defaultValue={member?.dateOfBirth}
        />
        <TextField label="Profession" autoComplete="off" defaultValue={member?.profession} />
        <TextField label="Native place" autoComplete="off" defaultValue={member?.nativePlace} />
      </div>
      <TextField label="Local address" autoComplete="off" defaultValue={member?.localAddress} />
    </div>
  );
}

/** The admin steps still open for a member: approval, rejection and registration payment. */
export function MemberReviewActions({ member }: { member: PreviewMember }) {
  const fee = memberCharges(member.id).filter((charge) => charge.type === "Membership Fee");
  return (
    <>
      {member.status !== "approved" && (
        <PreviewAction
          label="Approve"
          ariaLabel={`Approve ${member.name}`}
          title={`Approve ${member.name}?`}
          saveLabel="Approve member"
          size="sm"
        >
          <FormOutcome>
            {member.registrationPaid
              ? "Registration payment is confirmed, so this member can play as soon as you approve."
              : "This member still cannot play until you confirm the registration payment."}
          </FormOutcome>
        </PreviewAction>
      )}
      {!member.registrationPaid && member.status !== "rejected" && (
        <PreviewAction
          label="Confirm fee"
          ariaLabel={`Confirm registration payment for ${member.name}`}
          title={`Confirm registration payment for ${member.name}`}
          saveLabel="Confirm payment"
          size="sm"
          variant="outline"
        >
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Payment date" type="date" defaultValue={PREVIEW_TODAY} />
              <SelectField label="Method" options={PAYMENT_METHODS} />
            </div>
            <FormOutcome>
              Records the full registration fee of {sar(totalOutstanding(fee))} as paid.
              {member.status === "pending" && " This member can play once you also approve them."}
            </FormOutcome>
          </div>
        </PreviewAction>
      )}
      {member.status === "pending" && (
        <PreviewAction
          label="Reject"
          ariaLabel={`Reject ${member.name}`}
          title={`Reject ${member.name}?`}
          description="Rejected members cannot play or be made admin, and are not charged monthly fees."
          saveLabel="Reject member"
          size="sm"
          variant="outline"
        />
      )}
    </>
  );
}

export function ManageAdmins() {
  return (
    <PreviewAction
      label="Manage admins"
      title="Club admins"
      description={`The club can have up to ${ADMIN_LIMIT} admins at a time.`}
      saveLabel="Make admin"
      variant="outline"
    >
      <AdminForm members={previewMembers} />
    </PreviewAction>
  );
}

export function AdminForm({ members }: { members: PreviewMember[] }) {
  const [removed, setRemoved] = useState<string[]>([]);
  const admins = members.filter((member) => member.isAdmin);
  const remaining = admins.length - removed.length;
  const candidates = members.filter((member) => !member.isAdmin && member.status !== "rejected");
  const [candidateId, setCandidateId] = useState(candidates[0]?.id ?? "");
  const candidate = candidates.find((member) => member.id === candidateId);
  return (
    <div className="space-y-4">
      <ul className="divide-y rounded-lg border">
        {admins.map((admin) => {
          const isRemoved = removed.includes(admin.id);
          return (
            <li key={admin.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
              <span className={isRemoved ? "line-through opacity-60" : undefined}>
                <MemberLink memberId={admin.id} />
              </span>
              <button
                type="button"
                className="text-xs font-semibold text-primary underline-offset-4 hover:underline"
                aria-label={`${isRemoved ? "Keep" : "Remove"} ${admin.name} as admin`}
                onClick={() =>
                  setRemoved(
                    isRemoved ? removed.filter((id) => id !== admin.id) : [...removed, admin.id],
                  )
                }
              >
                {isRemoved ? "Keep" : "Remove"}
              </button>
            </li>
          );
        })}
      </ul>
      <SelectField
        label="Make admin"
        options={memberOptions(candidates)}
        value={candidateId}
        onValueChange={setCandidateId}
      />
      {candidate && (
        <FormOutcome error={promotionError(candidate.status, remaining)}>
          {candidate.name} would become admin {remaining + 1} of {ADMIN_LIMIT}.
        </FormOutcome>
      )}
    </div>
  );
}

export function EditNotes({ member }: { member: PreviewMember }) {
  return (
    <PreviewAction
      label="Edit notes"
      title={`Admin notes for ${member.name}`}
      description="Only admins can see these notes."
      saveLabel="Save notes"
      size="sm"
      variant="outline"
    >
      <Label htmlFor="admin-notes" className="sr-only">
        Admin notes
      </Label>
      <Textarea id="admin-notes" rows={5} defaultValue={previewNotes[member.id] ?? ""} />
    </PreviewAction>
  );
}
