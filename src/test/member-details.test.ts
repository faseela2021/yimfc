import { describe, expect, it } from "vitest";
import { previewMembers } from "@/lib/club-preview";
import {
  HOMETOWN_DISTRICTS,
  hometownRows,
  KERALA_DISTRICTS,
  loadKeralaPlaces,
} from "@/lib/hometown";
import {
  adminDetailsSchema,
  memberDetailsRecord,
  memberDetailsValues,
  myDetailsSchema,
} from "@/lib/member-details";

const adel = previewMembers.find((member) => member.id === "adel")!;
const earlier = {
  ...adel,
  profession: "Site supervisor",
  nativePlace: "Kozhikode",
  hometown: {
    ...adel.hometown,
    district: "",
    taluk: "",
    localBody: "",
    postOffice: "",
    pincode: "",
  },
};

describe("Member details", () => {
  it("stores the typed profession when Other is chosen", () => {
    const values = memberDetailsValues(earlier);
    expect(values).toMatchObject({ profession: "Other", profession_other: "Site supervisor" });
    expect(memberDetailsRecord(values).profession).toBe("Site supervisor");
    const empty = myDetailsSchema.safeParse({
      ...memberDetailsValues(adel),
      profession: "Other",
      profession_other: " ",
    });
    expect(empty.error?.issues.map((issue) => issue.path[0])).toEqual(["profession_other"]);
  });
  it("stores only the chosen profession when it is on the list", () => {
    const values = { ...memberDetailsValues(adel), profession_other: "left over" };
    expect(memberDetailsRecord(values).profession).toBe("Accountant");
  });
  it("splits the post office and PIN code, and replaces an earlier typed hometown", () => {
    const record = memberDetailsRecord({ ...memberDetailsValues(adel), native_place: "Kozhikode" });
    expect(record).toMatchObject({
      hometown_post_office: "Calicut",
      hometown_pincode: "673001",
      native_place: "",
    });
    expect(record).not.toHaveProperty("profession_other");
  });
  it("asks earlier members for a district when they edit, but not admins", () => {
    const values = memberDetailsValues(earlier);
    const mine = myDetailsSchema.safeParse(values);
    expect(mine.error?.issues.map((issue) => issue.path[0])).toEqual(["hometown_district"]);
    expect(memberDetailsRecord(adminDetailsSchema.parse(values)).native_place).toBe("Kozhikode");
  });
  it("lets a member from outside Kerala type their hometown", () => {
    const values = memberDetailsValues(previewMembers.find((member) => member.id === "vivek")!);
    expect(myDetailsSchema.safeParse(values).success).toBe(true);
    expect(memberDetailsRecord(values).native_place).toBe("Chennai, Tamil Nadu");
    const unnamed = myDetailsSchema.safeParse({ ...values, native_place: "" });
    expect(unnamed.error?.issues.map((issue) => issue.path[0])).toEqual(["native_place"]);
  });
  it("shows the typed hometown until a district is chosen", () => {
    expect(hometownRows(earlier.hometown, earlier.nativePlace)[0]).toEqual([
      "Hometown",
      "Kozhikode",
    ]);
    expect(hometownRows(adel.hometown, "")[3]?.[1]).toBe("Calicut, 673001");
  });
});

describe("Kerala places", () => {
  it("covers every district, with the official number of taluks and local bodies", async () => {
    const places = await loadKeralaPlaces();
    expect(Object.keys(places)).toEqual([...KERALA_DISTRICTS]);
    expect(HOMETOWN_DISTRICTS).toHaveLength(15);
    const all = Object.values(places);
    expect(all.flatMap((district) => district.taluks)).toHaveLength(78);
    expect(all.flatMap((district) => district.localBodies)).toHaveLength(1034);
    for (const { taluks, localBodies, postOffices } of all) {
      for (const list of [taluks, localBodies, postOffices])
        expect(new Set(list).size).toBe(list.length);
      expect(postOffices.length).toBeGreaterThan(100);
      expect(postOffices.filter((name) => !/^[^,]{3,80}, 6[789]\d{4}$/.test(name))).toEqual([]);
    }
  });
});
