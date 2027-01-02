import { z } from "zod";
import type { ClubMember } from "./club-data";
import { BLOOD_GROUPS, emergencyContactError, PHONE_PATTERN } from "./emergency-details";
import {
  HOMETOWN_DISTRICTS,
  isKeralaDistrict,
  OUTSIDE_KERALA,
  postOfficeLabel,
  splitPostOffice,
} from "./hometown";

const PROFESSIONS = ["Engineer", "Doctor", "Accountant", "Salesperson"] as const;
/** Opens a text box. What the member types there is what the club stores. */
export const OTHER_PROFESSION = "Other";
export const PROFESSION_OPTIONS = [
  { value: "", label: "Choose your profession" },
  ...[...PROFESSIONS, OTHER_PROFESSION].map((name) => ({ value: name, label: name })),
];

const text = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer.`);

/** What the form for a member's personal details holds, for registering and for editing. */
export const memberDetailsFields = z.object({
  full_name: text(80),
  phone: text(20),
  date_of_birth: z.string(),
  profession: z.enum(["", ...PROFESSIONS, OTHER_PROFESSION]),
  profession_other: text(80),
  hometown_district: z.string(),
  hometown_taluk: z.string(),
  hometown_local_body: z.string(),
  /** "Name, PIN code", because one name can be used in several places. */
  hometown_post_office: z.string(),
  /** The hometown in the member's own words, when it is outside Kerala. */
  native_place: text(80),
  hometown_contact_phone: z.string().trim(),
  hometown_contact_relation: text(40),
  local_address: text(200),
  blood_group: z.enum(["", ...BLOOD_GROUPS]),
  emergency_contact_phone: z.string().trim(),
  emergency_contact_relation: text(40),
});
export type MemberDetailsValues = z.infer<typeof memberDetailsFields>;

type Refine<T> = Parameters<z.ZodType<T>["superRefine"]>[0];
function checker(everythingRequired: boolean): Refine<MemberDetailsValues> {
  return (values, context) => {
    const problem = (field: keyof MemberDetailsValues, message: string) =>
      context.addIssue({ code: "custom", path: [field], message });
    const born = values.date_of_birth;

    if (values.full_name.length < 2) problem("full_name", "Enter the full name.");
    if (values.profession === OTHER_PROFESSION && values.profession_other.length < 2)
      problem("profession_other", "Enter the profession.");
    if (born || everythingRequired) {
      if (!z.iso.date().safeParse(born).success)
        problem("date_of_birth", "Enter the date of birth.");
      else if (born < "1900-01-01" || born >= new Date().toISOString().slice(0, 10))
        problem("date_of_birth", "Enter a date of birth in the past.");
    }
    for (const prefix of ["hometown", "emergency"] as const) {
      const error = emergencyContactError(
        values[`${prefix}_contact_phone`],
        values[`${prefix}_contact_relation`],
      );
      if (error) problem(`${prefix}_contact_${error.field}`, error.message);
    }
    if (!everythingRequired) return;

    if (!PHONE_PATTERN.test(values.phone)) problem("phone", "Enter a valid phone number.");
    if (!values.profession) problem("profession", "Choose your profession.");
    if (values.local_address.length < 5) problem("local_address", "Enter your local address.");
    if (!HOMETOWN_DISTRICTS.includes(values.hometown_district))
      problem("hometown_district", "Choose your hometown district.");
    else if (values.hometown_district === OUTSIDE_KERALA) {
      if (values.native_place.length < 2) problem("native_place", "Enter your hometown.");
    } else {
      if (!values.hometown_taluk) problem("hometown_taluk", "Choose your taluk.");
      if (!values.hometown_local_body)
        problem("hometown_local_body", "Choose your panchayat or municipality.");
      if (!values.hometown_post_office) problem("hometown_post_office", "Choose your post office.");
    }
  };
}
/** For members: registering and editing their own profile follow the same rules. */
export const requireMemberDetails = checker(true);
export const myDetailsSchema = memberDetailsFields.superRefine(requireMemberDetails);
/** For admins, who may not know everything about a member yet. Only the name is required. */
export const adminDetailsSchema = memberDetailsFields.superRefine(checker(false));

export function memberDetailsValues(member?: ClubMember): MemberDetailsValues {
  const profession = member?.profession ?? "";
  const listed = PROFESSIONS.find((name) => name === profession);
  return {
    full_name: member?.name ?? "",
    phone: member?.phone ?? "",
    date_of_birth: member?.dateOfBirth ?? "",
    profession: listed ?? (profession ? OTHER_PROFESSION : ""),
    profession_other: listed ? "" : profession,
    hometown_district: member?.hometown.district ?? "",
    hometown_taluk: member?.hometown.taluk ?? "",
    hometown_local_body: member?.hometown.localBody ?? "",
    hometown_post_office: member ? postOfficeLabel(member.hometown) : "",
    native_place: member?.nativePlace ?? "",
    hometown_contact_phone: member?.hometown.contactPhone ?? "",
    hometown_contact_relation: member?.hometown.contactRelation ?? "",
    local_address: member?.localAddress ?? "",
    blood_group: BLOOD_GROUPS.find((group) => group === member?.bloodGroup) ?? "",
    emergency_contact_phone: member?.emergencyPhone ?? "",
    emergency_contact_relation: member?.emergencyRelation ?? "",
  };
}

/** The form's details as the database stores them. */
export function memberDetailsRecord({
  profession_other,
  hometown_post_office,
  ...values
}: MemberDetailsValues) {
  const { postOffice, pincode } = splitPostOffice(hometown_post_office);
  return {
    ...values,
    profession: values.profession === OTHER_PROFESSION ? profession_other : values.profession,
    // A Kerala hometown replaces whatever was typed before.
    native_place: isKeralaDistrict(values.hometown_district) ? "" : values.native_place,
    hometown_post_office: postOffice,
    hometown_pincode: pincode,
  };
}
