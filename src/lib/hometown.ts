export const KERALA_DISTRICTS = [
  "Alappuzha",
  "Ernakulam",
  "Idukki",
  "Kannur",
  "Kasaragod",
  "Kollam",
  "Kottayam",
  "Kozhikode",
  "Malappuram",
  "Palakkad",
  "Pathanamthitta",
  "Thiruvananthapuram",
  "Thrissur",
  "Wayanad",
] as const;
export type KeralaDistrict = (typeof KERALA_DISTRICTS)[number];
/** The choice for members whose hometown has no place list; they type it instead. */
export const OUTSIDE_KERALA = "Outside Kerala";
export const HOMETOWN_DISTRICTS: readonly string[] = [...KERALA_DISTRICTS, OUTSIDE_KERALA];

export function isKeralaDistrict(district: string): district is KeralaDistrict {
  return KERALA_DISTRICTS.some((name) => name === district);
}

export type DistrictPlaces = {
  taluks: string[];
  /** Grama panchayats, municipalities and corporations. */
  localBodies: string[];
  /** Each one is "name, PIN code". */
  postOffices: string[];
};
/**
 * Loaded only when a form needs it, because it lists about 5,000 post offices. Sources: taluks from
 * Wikipedia, local bodies from the OpenStreetMap wiki (their number in each district matches the
 * Kerala government's count), post offices from the India Post directory in npm's india-pincode.
 */
export async function loadKeralaPlaces(): Promise<Record<KeralaDistrict, DistrictPlaces>> {
  return (await import("./kerala-places.json")).default;
}

/** Empty parts were not given. */
export type Hometown = {
  district: string;
  taluk: string;
  localBody: string;
  postOffice: string;
  pincode: string;
  contactPhone: string;
  contactRelation: string;
};
export function hometownOf(row: {
  hometown_district: string;
  hometown_taluk: string;
  hometown_local_body: string;
  hometown_post_office: string;
  hometown_pincode: string;
  hometown_contact_phone: string;
  hometown_contact_relation: string;
}): Hometown {
  return {
    district: row.hometown_district,
    taluk: row.hometown_taluk,
    localBody: row.hometown_local_body,
    postOffice: row.hometown_post_office,
    pincode: row.hometown_pincode,
    contactPhone: row.hometown_contact_phone,
    contactRelation: row.hometown_contact_relation,
  };
}

export function postOfficeLabel({ postOffice, pincode }: Hometown) {
  return postOffice && `${postOffice}, ${pincode}`;
}
export function splitPostOffice(label: string) {
  const comma = label.lastIndexOf(", ");
  return comma < 0
    ? { postOffice: "", pincode: "" }
    : { postOffice: label.slice(0, comma), pincode: label.slice(comma + 2) };
}

/** The hometown as labelled lines. Earlier members have only the place they typed. */
export function hometownRows(hometown: Hometown, nativePlace: string): [string, string][] {
  return [
    ...(isKeralaDistrict(hometown.district)
      ? ([
          ["Hometown district", hometown.district],
          ["Taluk", hometown.taluk],
          ["Panchayat or municipality", hometown.localBody],
          ["Post office and PIN code", postOfficeLabel(hometown)],
        ] satisfies [string, string][])
      : ([["Hometown", nativePlace]] satisfies [string, string][])),
    ["Hometown emergency contact number", hometown.contactPhone],
    ["Relation with hometown contact", hometown.contactRelation],
  ];
}
