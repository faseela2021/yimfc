import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ClubAction, FormOutcome } from "./club-action";
import { TextField } from "./fields";
import { useMemberPhotos } from "@/hooks/use-member-photos";
import { saveErrorMessage } from "@/lib/club-actions";
import type { ClubMember } from "@/lib/club-data";
import { preparePhoto, removePhoto, savePhoto } from "@/lib/member-photos";

/** Adds, changes or removes a member's photo, for the member themselves or an admin. */
export function MemberPhotoActions({ member }: { member: ClubMember }) {
  const queryClient = useQueryClient();
  const hasPhoto = Boolean(useMemberPhotos()[member.id]);
  const reload = () => queryClient.invalidateQueries({ queryKey: ["member-photos"] });
  return (
    <div className="flex flex-wrap gap-2">
      <ClubAction
        label={hasPhoto ? "Change photo" : "Add photo"}
        title={hasPhoto ? "Change profile photo" : "Add a profile photo"}
        description={`Only ${member.name} and club admins can see it.`}
        saveLabel="Save photo"
        savedMessage="Photo saved."
        onSave={async (form) => {
          await savePhoto(member.id, form);
          await reload();
        }}
        size="sm"
        variant="outline"
      >
        <PhotoField />
      </ClubAction>
      {hasPhoto && (
        <ClubAction
          label="Remove photo"
          title="Remove profile photo?"
          description="The initials show instead. You can add a photo again at any time."
          saveLabel="Remove photo"
          savedMessage="Photo removed."
          onSave={async () => {
            await removePhoto(member.id);
            await reload();
          }}
          size="sm"
          variant="ghost"
        />
      )}
    </div>
  );
}

function PhotoField() {
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Counts the choices made, so that a slow picture can't replace one chosen after it.
  const latest = useRef(0);
  const choose = async (file: File | undefined) => {
    const choice = ++latest.current;
    setPhoto("");
    setError(null);
    if (!file) return;
    try {
      const prepared = await preparePhoto(file);
      if (choice === latest.current) setPhoto(prepared);
    } catch (problem) {
      if (choice === latest.current) setError(saveErrorMessage(problem));
    }
  };
  return (
    <div className="space-y-4">
      <TextField
        label="Photo"
        type="file"
        accept="image/*"
        required
        onChange={(event) => choose(event.target.files?.[0])}
      />
      <input type="hidden" name="photo" value={photo} />
      {photo && (
        <img
          src={photo}
          alt="How the photo will look"
          className="mx-auto h-32 w-32 rounded-full object-cover"
        />
      )}
      <FormOutcome error={error} />
    </div>
  );
}
