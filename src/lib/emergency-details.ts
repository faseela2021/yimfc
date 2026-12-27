export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export const PHONE_PATTERN = /^\+?[0-9][0-9 ()-]{6,19}$/;

/** Blood group choices for a form, starting with "not given" because it is optional. */
export const BLOOD_GROUP_OPTIONS = [
  { value: "", label: "Not given" },
  ...BLOOD_GROUPS.map((group) => ({ value: group, label: group })),
];

/** The emergency contact is optional, but a number and a relation are only useful together. */
export function emergencyContactError(
  phone: string,
  relation: string,
): { field: "phone" | "relation"; message: string } | null {
  if (!phone && !relation) return null;
  if (!PHONE_PATTERN.test(phone))
    return { field: "phone", message: "Enter a valid emergency contact number." };
  if (!relation) return { field: "relation", message: "Enter your relation to this contact." };
  return null;
}
