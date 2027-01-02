import { useQuery } from "@tanstack/react-query";
import { useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormSearchField, FormSelectField, FormTextField } from "./form-fields";
import { BLOOD_GROUP_OPTIONS } from "@/lib/emergency-details";
import {
  HOMETOWN_DISTRICTS,
  isKeralaDistrict,
  loadKeralaPlaces,
  OUTSIDE_KERALA,
} from "@/lib/hometown";
import {
  OTHER_PROFESSION,
  PROFESSION_OPTIONS,
  type MemberDetailsValues,
} from "@/lib/member-details";

/**
 * The personal details the club stores for each member. Registration, My Profile and the admin
 * forms all use these, so they always offer the same choices. Place inside a <Form>.
 */
export function MemberDetailsFields() {
  const { control, watch } = useFormContext<MemberDetailsValues>();
  return (
    <>
      <FormTextField control={control} name="full_name" label="Full name" autoComplete="name" />
      <FormTextField control={control} name="phone" label="Phone" type="tel" autoComplete="tel" />
      <FormTextField
        control={control}
        name="date_of_birth"
        label="Date of birth"
        type="date"
        autoComplete="bday"
      />
      <FormSelectField
        control={control}
        name="profession"
        label="Profession"
        options={PROFESSION_OPTIONS}
      />
      {watch("profession") === OTHER_PROFESSION && (
        <FormTextField
          control={control}
          name="profession_other"
          label="Type the profession"
          autoComplete="organization-title"
        />
      )}
      <FormTextField
        control={control}
        name="local_address"
        label="Local address (where you live now)"
        autoComplete="street-address"
      />
      <FormSelectField
        control={control}
        name="blood_group"
        label="Blood group (optional)"
        options={BLOOD_GROUP_OPTIONS}
      />
      <FormTextField
        control={control}
        name="emergency_contact_phone"
        label="Emergency contact number (optional)"
        type="tel"
      />
      <FormTextField
        control={control}
        name="emergency_contact_relation"
        label="Relation with contact (for example, wife or brother)"
      />
      <HometownFields />
    </>
  );
}

function HometownFields() {
  const { control, watch, setValue } = useFormContext<MemberDetailsValues>();
  const district = watch("hometown_district");
  const inKerala = isKeralaDistrict(district);
  const typedBefore = watch("native_place");
  const places = useQuery({
    queryKey: ["kerala-places"],
    queryFn: loadKeralaPlaces,
    enabled: inKerala,
    staleTime: Infinity,
  });
  const lists = inKerala ? places.data?.[district] : undefined;
  const placeholder = (choice: string) =>
    !inKerala ? "Choose a district first" : lists ? choice : "Loading…";
  return (
    <fieldset className="space-y-5 border-t pt-5">
      <legend className="sr-only">Hometown details</legend>
      <p aria-hidden className="text-sm font-bold">
        Hometown details
      </p>
      <FormSearchField
        control={control}
        name="hometown_district"
        label="Hometown district"
        options={HOMETOWN_DISTRICTS}
        placeholder="Choose a district"
        searchLabel="Search districts"
        onChosen={() => {
          // The places below belong to the district chosen before.
          setValue("hometown_taluk", "");
          setValue("hometown_local_body", "");
          setValue("hometown_post_office", "");
        }}
        hint={!district && typedBefore && `Given earlier: ${typedBefore}`}
      />
      {district === OUTSIDE_KERALA ? (
        <FormTextField control={control} name="native_place" label="Hometown (town and state)" />
      ) : (
        <>
          <FormSearchField
            control={control}
            name="hometown_taluk"
            label="Taluk"
            options={lists?.taluks ?? []}
            placeholder={placeholder("Choose a taluk")}
            searchLabel="Search taluks"
            disabled={!lists}
          />
          <FormSearchField
            control={control}
            name="hometown_local_body"
            label="Panchayat or municipality"
            options={lists?.localBodies ?? []}
            placeholder={placeholder("Choose a panchayat or municipality")}
            searchLabel="Search panchayats and municipalities"
            disabled={!lists}
          />
          <FormSearchField
            control={control}
            name="hometown_post_office"
            label="Post office and PIN code"
            options={lists?.postOffices ?? []}
            placeholder={placeholder("Choose a post office")}
            searchLabel="Search by name or PIN code"
            disabled={!lists}
          />
          {inKerala && places.isError && (
            <div role="alert" className="text-xs text-destructive">
              The list of places didn’t load.{" "}
              <Button type="button" variant="outline" size="sm" onClick={() => places.refetch()}>
                Try again
              </Button>
            </div>
          )}
        </>
      )}
      <FormTextField
        control={control}
        name="hometown_contact_phone"
        label="Hometown emergency contact number (optional)"
        type="tel"
      />
      <FormTextField
        control={control}
        name="hometown_contact_relation"
        label="Relation with hometown contact (for example, father)"
      />
    </fieldset>
  );
}
