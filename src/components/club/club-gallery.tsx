import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock3 } from "lucide-react";
import { galleryPhotoQuery, galleryQuery, photoTime, type GalleryPhoto } from "@/lib/gallery";
import { cn } from "@/lib/utils";

/**
 * The gallery on Club home: the latest photo large, with the others to choose from below it.
 * Shows nothing while the gallery is empty or can't be loaded, so the page still works.
 */
export function ClubGallery() {
  const { data: photos } = useQuery(galleryQuery());
  const [chosenId, setChosenId] = useState<string | null>(null);
  const latest = photos?.[0];
  if (!photos || !latest) return null;
  const shown = photos.find((photo) => photo.id === chosenId) ?? latest;
  return (
    <section id="gallery" aria-label="Club gallery" className="page-width mb-20">
      <span className="label-kicker text-primary">FROM THE GALLERY</span>
      <h2 className="mt-4 text-3xl font-extrabold tracking-[-.035em] sm:text-[38px]">
        Latest from the club
      </h2>
      <figure className="mt-8 overflow-hidden rounded-2xl border bg-card">
        <LargePhoto key={shown.id} photo={shown} />
        <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-4 text-xs text-muted-foreground">
          {shown.id === latest.id && <strong className="text-primary">Latest photo</strong>}
          <span className="flex items-center gap-1.5">
            <Clock3 className="h-3.5 w-3.5 shrink-0" />
            <time dateTime={shown.addedAt}>{photoTime(shown.addedAt)}</time>
          </span>
        </figcaption>
      </figure>
      {photos.length > 1 && (
        <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-7">
          {photos.map((photo) => (
            <button
              key={photo.id}
              type="button"
              aria-label={`Show the photo from ${photoTime(photo.addedAt)}`}
              aria-pressed={photo.id === shown.id}
              onClick={() => setChosenId(photo.id)}
              className={cn(
                "overflow-hidden rounded-lg border-2 transition-colors",
                photo.id === shown.id ? "border-primary" : "border-transparent hover:border-border",
              )}
            >
              <img src={photo.thumbnail} alt="" className="aspect-square w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function LargePhoto({ photo }: { photo: GalleryPhoto }) {
  // The thumbnail stands in until the full photo arrives, and stays if it doesn't.
  const { data } = useQuery(galleryPhotoQuery(photo.id));
  return (
    <img
      src={data ?? photo.thumbnail}
      alt={`Club photo from ${photoTime(photo.addedAt)}`}
      className="h-[280px] w-full bg-club-dark object-contain sm:h-[520px]"
    />
  );
}
