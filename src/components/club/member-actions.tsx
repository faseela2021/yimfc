import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ClubAction, FormOutcome } from "./club-action";
import { CheckField, memberOptions, SelectField, TextField } from "./fields";
import { MemberLink } from "./member-link";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useClub } from "@/hooks/use-club";
import {
  addMember,
  confirmRegistration,
  editMember,
  linkAccount,
  saveAdmins,
  saveNotes,
  setMemberStatus,
} from "@/lib/club-actions";
import type { ClubMember } from "@/lib/club-data";
import { ADMIN_LIMIT, PAYMENT_METHODS, promotionError, sar } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";

export function AddMember() {
  const { today } = useClub();
  return (
    <ClubAction
      label="Add member"
      title="Add a member"
      description="Only the name is required. You can fill in the rest later."
      saveLabel="Add member"
      savedMessage="Member added."
      onSave={addMember}
    >
      <div className="space-y-4">
        <MemberDetailsFields />
        <TextField label="Join date" name="joined_at" type="date" required defaultValue={today} />
        <CheckField
          label="Approve this member now"
          detail="Otherwise they stay pending until an admin approves them."
          name="approved"
        />
      </div>
    </ClubAction>
  );
}

export function EditMember({ member }: { member: ClubMember }) {
  return (
    <ClubAction
      label="Edit details"
      title={`Edit details for ${member.name}`}
      saveLabel="Save details"
      savedMessage="Details saved."
      onSave={(form) => editMember(member.id, form)}
      size="sm"
      variant="outline"
    >
      <MemberDetailsFields member={member} />
    </ClubAction>
  );
}

/** The personal details the club stores for each member. */
export function MemberDetailsFields({ member }: { member?: ClubMember }) {
  const { today } = useClub();
  return (
    <div className="space-y-4">
      <TextField
        label="Full name"
        name="full_name"
        required
        maxLength={80}
        autoComplete="off"
        defaultValue={member?.name}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Phone"
          name="phone"
          type="tel"
          maxLength={20}
          autoComplete="off"
          defaultValue={member?.phone}
        />
        <TextField
          label="Date of birth"
          name="date_of_birth"
          type="date"
          min="1900-01-01"
          max={today}
          defaultValue={member?.dateOfBirth ?? ""}
        />
        <TextField
          label="Profession"
          name="profession"
          maxLength={80}
          autoComplete="off"
          defaultValue={member?.profession}
        />
        <TextField
          label="Native place"
          name="native_place"
          maxLength={80}
          autoComplete="off"
          defaultValue={member?.nativePlace}
        />
      </div>
      <TextField
        label="Local address"
        name="local_address"
        maxLength={200}
        autoComplete="off"
        defaultValue={member?.localAddress}
      />
    </div>
  );
}

/** The admin steps still open for a member: approval, registration payment, rejection, linking. */
export function MemberReviewActions({ member }: { member: ClubMember }) {
  return (
    <>
      {member.status !== "approved" && (
        <ClubAction
          label="Approve"
          ariaLabel={`Approve ${member.name}`}
          title={`Approve ${member.name}?`}
          saveLabel="Approve member"
          savedMessage={`${member.name} is approved.`}
          onSave={() => setMemberStatus(member.id, "approved")}
          size="sm"
        >
          <FormOutcome>
            {member.registrationPaid
              ? "Registration payment is confirmed, so this member can play as soon as you approve."
              : "This member still cannot play until you confirm the registration payment."}
          </FormOutcome>
        </ClubAction>
      )}
      {!member.registrationPaid && member.status !== "rejected" && (
        <ConfirmRegistration member={member} />
      )}
      {member.status === "pending" && !member.isAdmin && (
        <ClubAction
          label="Reject"
          ariaLabel={`Reject ${member.name}`}
          title={`Reject ${member.name}?`}
          description="Rejected members cannot play or be made admin, and are not charged monthly fees."
          saveLabel="Reject member"
          savedMessage={`${member.name} is rejected.`}
          onSave={() => setMemberStatus(member.id, "rejected")}
          size="sm"
          variant="outline"
        />
      )}
      {member.status === "pending" && member.userId && <LinkAccount registration={member} />}
    </>
  );
}

function ConfirmRegistration({ member }: { member: ClubMember }) {
  const { data: settings } = useSuspenseQuery(clubSettingsQuery());
  const { today } = useClub();
  return (
    <ClubAction
      label="Confirm fee"
      ariaLabel={`Confirm registration payment for ${member.name}`}
      title={`Confirm registration payment for ${member.name}`}
      saveLabel="Confirm payment"
      savedMessage="Registration payment confirmed."
      onSave={(form) => confirmRegistration(member.id, form)}
      size="sm"
      variant="outline"
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Payment date"
            name="date"
            type="date"
            required
            max={today}
            defaultValue={today}
          />
          <SelectField label="Method" name="method" options={PAYMENT_METHODS} />
        </div>
        <FormOutcome>
          {settings.registration_fee > 0
            ? `Records the full registration fee of ${sar(settings.registration_fee)} as paid.`
            : "The registration fee is SAR 0 in Club settings, so no payment is recorded."}
          {member.status === "pending" && " This member can play once you also approve them."}
        </FormOutcome>
      </div>
    </ClubAction>
  );
}

/** For someone an admin added by hand who has now registered, and so appears twice. */
function LinkAccount({ registration }: { registration: ClubMember }) {
  const { members } = useClub();
  const unlinked = members.filter((member) => !member.userId && member.status !== "rejected");
  if (unlinked.length === 0) return null;
  return (
    <ClubAction
      label="Already a member"
      ariaLabel={`${registration.name} is already a member`}
      title={`Is ${registration.name} already on your list?`}
      description="Choose the record you added for this person. Their new account joins that record, and this extra registration is removed."
      saveLabel="Link account"
      savedMessage="Account linked."
      onSave={(form) => linkAccount(registration.id, form)}
      size="sm"
      variant="outline"
    >
      <SelectField
        label="Existing member"
        name="member_id"
        required
        defaultValue=""
        options={[{ value: "", label: "Choose a member" }, ...memberOptions(unlinked)]}
      />
      <FormOutcome>
        Check that this is the same person first. They will see that member’s fees, payments and
        attendance.
      </FormOutcome>
    </ClubAction>
  );
}

export function ManageAdmins() {
  const { members } = useClub();
  return (
    <ClubAction
      label="Manage admins"
      title="Club admins"
      description={`The club can have up to ${ADMIN_LIMIT} admins at a time.`}
      saveLabel="Save admins"
      savedMessage="Admins updated."
      onSave={saveAdmins}
      variant="outline"
    >
      <AdminForm members={members} />
    </ClubAction>
  );
}

export function AdminForm({ members }: { members: ClubMember[] }) {
  const [removed, setRemoved] = useState<string[]>([]);
  const [added, setAdded] = useState("");
  const admins = members.filter((member) => member.isAdmin);
  const remaining = admins.length - removed.length;
  const candidates = members.filter(
    (member) => member.userId && !member.isAdmin && member.status !== "rejected",
  );
  const candidate = candidates.find((member) => member.userId === added);
  const error = candidate
    ? promotionError(candidate.status, remaining)
    : remaining === 0
      ? "The club needs at least one admin."
      : null;
  return (
    <div className="space-y-4">
      <ul className="divide-y rounded-lg border">
        {admins.map((admin) => {
          const userId = admin.userId ?? "";
          const isRemoved = removed.includes(userId);
          return (
            <li key={admin.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
              {isRemoved && <input type="hidden" name="removed" value={userId} />}
              <span className={isRemoved ? "line-through opacity-60" : undefined}>
                <MemberLink memberId={admin.id} />
              </span>
              <button
                type="button"
                className="text-xs font-semibold text-primary underline-offset-4 hover:underline"
                aria-label={`${isRemoved ? "Keep" : "Remove"} ${admin.name} as admin`}
                onClick={() =>
                  setRemoved(
                    isRemoved ? removed.filter((id) => id !== userId) : [...removed, userId],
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
        name="added"
        options={[
          { value: "", label: "Nobody new" },
          ...candidates.map((member) => ({ value: member.userId ?? "", label: member.name })),
        ]}
        value={added}
        onValueChange={setAdded}
      />
      <p className="text-xs text-muted-foreground">
        Only members who have registered in the app can be admins.
      </p>
      <FormOutcome error={error}>
        {candidate && `${candidate.name} would become admin ${remaining + 1} of ${ADMIN_LIMIT}.`}
      </FormOutcome>
    </div>
  );
}

export function EditNotes({ member }: { member: ClubMember }) {
  const { notes } = useClub();
  return (
    <ClubAction
      label="Edit notes"
      title={`Admin notes for ${member.name}`}
      description="Only admins can see these notes."
      saveLabel="Save notes"
      savedMessage="Notes saved."
      onSave={(form) => saveNotes(member.id, form)}
      size="sm"
      variant="outline"
    >
      <Label htmlFor="admin-notes" className="sr-only">
        Admin notes
      </Label>
      <Textarea id="admin-notes" name="notes" rows={5} defaultValue={notes[member.id] ?? ""} />
    </ClubAction>
  );
}
