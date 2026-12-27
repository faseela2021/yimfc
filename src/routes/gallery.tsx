import { useId, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ImagePlus } from "lucide-react";
import sampleImage from "@/assets/club-dawn.asset.json";
import { ClubAction, FormOutcome } from "@/components/club/club-action";
import { ClubGate } from "@/components/club/club-gate";
import { PanelHeader } from "@/components/club/fields";
import { Workspace } from "@/components/club/workspace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useClub } from "@/hooks/use-club";
import { ClubError } from "@/lib/club-actions";
import { meta } from "@/lib/club-rules";
import { clubSettingsQuery } from "@/lib/club-settings.functions";
import {
  addGalleryPhotos,
  deleteGalleryPhoto,
  GALLERY_LIMIT,
  galleryQuery,
  photoTime,
  type GalleryPhoto,
} from "@/lib/gallery";

export const Route = createFileRoute("/gallery")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubSettingsQuery()),
  head: () => meta("Gallery", "The photos shown on Club home."),
  component: () => (
    <ClubGate title="Gallery" adminOnly>
      <GalleryPage />
    </ClubGate>
  ),
});

const samplePhotos: GalleryPhoto[] = [
  { id: "sample", addedAt: "2026-12-25T03:10:00Z", thumbnail: sampleImage.url },
];

export function GalleryPage() {
  const sample = useClub().mode === "sample";
  const gallery = useQuery({ ...galleryQuery(), enabled: !sample });
  const photos = sample ? samplePhotos : gallery.data;
  return (
    <Workspace
      title="Gallery"
      subtitle={`Club home shows the latest ${GALLERY_LIMIT} photos, with the newest one at the top.`}
      action={photos && <AddPhotos count={photos.length} />}
    >
      <div className="panel overflow-hidden">
        <PanelHeader
          title="Photos on Club home"
          detail="Everyone who opens the website can see these, without signing in."
          {...(photos && {
            action: (
              <span className="text-xs text-muted-foreground">
                {photos.length} of {GALLERY_LIMIT}
              </span>
            ),
          })}
        />
        {photos ? (
          photos.length ? (
            <ul className="grid gap-5 p-5 sm:grid-cols-2 xl:grid-cols-3">
              {photos.map((photo, index) => (
                <PhotoCard key={photo.id} photo={photo} latest={index === 0} />
              ))}
            </ul>
          ) : (
            <p className="px-6 py-10 text-center text-xs text-muted-foreground">
              No photos yet. Club home shows the gallery once you add one.
            </p>
          )
        ) : gallery.isError ? (
          <div role="alert" className="p-6 text-sm">
            <p>We couldn’t load the gallery. Check your connection and try again.</p>
            <Button
              variant="outline"
              className="mt-4 rounded-lg"
              onClick={() => void gallery.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : (
          <p role="status" className="px-6 py-10 text-center text-xs text-muted-foreground">
            Loading the gallery…
          </p>
        )}
      </div>
    </Workspace>
  );
}

function PhotoCard({ photo, latest }: { photo: GalleryPhoto; latest: boolean }) {
  const time = photoTime(photo.addedAt);
  return (
    <li className="overflow-hidden rounded-xl border">
      <img
        src={photo.thumbnail}
        alt={`Club photo from ${time}`}
        className="aspect-4/3 w-full bg-muted object-cover"
      />
      <div className="flex items-center justify-between gap-3 p-4">
        <p className="text-[11px] leading-5 text-balance text-muted-foreground">
          {latest && <strong className="block text-primary">Latest photo</strong>}
          <time dateTime={photo.addedAt}>{time}</time>
        </p>
        <ClubAction
          label="Delete"
          ariaLabel={`Delete the photo from ${time}`}
          title="Delete this photo?"
          description="It is removed from Club home and can’t be brought back."
          saveLabel="Delete photo"
          savedMessage="Photo deleted."
          onSave={() => deleteGalleryPhoto(photo.id)}
          variant="outline"
          size="sm"
        />
      </div>
    </li>
  );
}

function AddPhotos({ count }: { count: number }) {
  return (
    <ClubAction
      label={
        <>
          <ImagePlus /> Add photos
        </>
      }
      title="Add photos"
      description="They appear on Club home, where everyone who opens the website can see them."
      saveLabel="Add to gallery"
      savedMessage="Added to the gallery."
      onSave={async (form) => {
        const files = chosenFiles(form.getAll("photos"));
        if (!files.length) throw new ClubError("Choose a photo first.");
        await addGalleryPhotos(files);
      }}
    >
      <PhotoPicker count={count} />
    </ClubAction>
  );
}

/** A file field with nothing chosen still sends one empty file. */
function chosenFiles(entries: FormDataEntryValue[]) {
  return entries.filter((entry) => entry instanceof File && entry.size > 0) as File[];
}

export function PhotoPicker({ count }: { count: number }) {
  const id = useId();
  const [chosen, setChosen] = useState(0);
  const removed = Math.min(count, count + chosen - GALLERY_LIMIT);
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor={id} className="text-xs">
          Photos
        </Label>
        <Input
          id={id}
          name="photos"
          type="file"
          accept="image/*"
          multiple
          required
          onChange={(event) => setChosen(event.target.files?.length ?? 0)}
        />
      </div>
      <FormOutcome
        error={chosen > GALLERY_LIMIT ? `Choose up to ${GALLERY_LIMIT} photos at a time.` : null}
      >
        {chosen > 0 && removed > 0
          ? `The gallery holds ${GALLERY_LIMIT} photos, so this permanently deletes the oldest ${removed === 1 ? "one" : removed}.`
          : null}
      </FormOutcome>
    </>
  );
}
