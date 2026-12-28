import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock3 } from "lucide-react";
import defaultPhoto from "@/assets/club-dawn.asset.json";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import { galleryPhotoQuery, galleryQuery, photoTime, type GalleryPhoto } from "@/lib/gallery";
import { cn } from "@/lib/utils";

/**
 * The picture at the top of Club home, with its caption: the latest gallery photo, or the default
 * picture while the gallery is empty or can't be loaded.
 */
export function HeroPhoto() {
  const { data: photos, isPending, failureCount } = useQuery(galleryQuery());
  const latest = photos?.[0];
  if (latest)
    return (
      <>
        <WholePhoto key={latest.id} photo={latest} className="hero-photo w-full" />
        <HeroCaption kicker="LATEST PHOTO">
          <PhotoTime photo={latest} />
        </HeroCaption>
      </>
    );
  // Left plain for a moment, so the default picture doesn't flash before the latest photo.
  if (isPending && failureCount === 0) return <div className="hero-photo w-full bg-club-dark" />;
  return (
    <>
      <img
        src={defaultPhoto.url}
        alt="A football on a green pitch at sunrise, with teammates warming up in the distance"
        className="hero-photo w-full"
        fetchPriority="high"
      />
      <HeroCaption kicker="OUR HOME. OUR GAME.">
        <p className="font-display text-xl font-bold">Good mornings start here.</p>
      </HeroCaption>
    </>
  );
}

/** Sits above the card that overlaps the bottom of the picture. */
function HeroCaption({ kicker, children }: { kicker: string; children: ReactNode }) {
  return (
    <>
      <div className="absolute inset-0 bg-linear-to-t from-club-dark/90 via-transparent to-transparent" />
      <div className="absolute bottom-20 left-7 text-primary-foreground">
        <span className="label-kicker mb-2 block text-primary-foreground/85">{kicker}</span>
        {children}
      </div>
    </>
  );
}

/**
 * The gallery section of Club home. The latest photo is at the top of the page, so this starts
 * with the second and third, and arrows move through the rest.
 */
export function ClubGallery() {
  const { data: photos } = useQuery(galleryQuery());
  const [api, setApi] = useState<CarouselApi>();
  const [position, setPosition] = useState(0);
  useEffect(() => {
    if (!api) return;
    const update = () => setPosition(api.selectedScrollSnap());
    update();
    api.on("select", update).on("reInit", update);
    return () => {
      api.off("select", update).off("reInit", update);
    };
  }, [api]);
  const older = photos?.slice(1) ?? [];
  if (!older.length) return null;
  return (
    <section id="gallery" className="page-width mb-20">
      <Carousel setApi={setApi} opts={{ align: "start" }} aria-label="Club gallery">
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="label-kicker text-club-red">FROM THE GALLERY</span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-[-.035em] sm:text-[38px]">
              More from the club
            </h2>
          </div>
          {older.length > 1 && (
            <div className="flex shrink-0 gap-2">
              <CarouselPrevious
                aria-label="Newer photos"
                className="static h-11 w-11 translate-y-0"
              />
              <CarouselNext aria-label="Older photos" className="static h-11 w-11 translate-y-0" />
            </div>
          )}
        </div>
        <CarouselContent className="mt-8">
          {older.map((photo, index) => (
            <CarouselItem key={photo.id} className="sm:basis-1/2">
              <figure className="overflow-hidden rounded-2xl border bg-card">
                {/* Two are in view, and the next is made ready for the arrow. */}
                <WholePhoto
                  photo={photo}
                  load={index <= position + 2}
                  className="aspect-4/3 w-full"
                />
                <figcaption className="px-5 py-4 text-muted-foreground">
                  <PhotoTime photo={photo} />
                </figcaption>
              </figure>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </section>
  );
}

function PhotoTime({ photo }: { photo: GalleryPhoto }) {
  return (
    <span className="flex items-center gap-1.5 text-xs">
      <Clock3 className="h-3.5 w-3.5 shrink-0" />
      <time dateTime={photo.addedAt}>{photoTime(photo.addedAt)}</time>
    </span>
  );
}

/** Shows all of a photo, whatever its shape, over a blurred copy that fills the frame. */
function WholePhoto({
  photo,
  load = true,
  className,
}: {
  photo: GalleryPhoto;
  load?: boolean;
  className: string;
}) {
  // The thumbnail stands in until the full photo arrives, and stays if it doesn't.
  const { data } = useQuery({ ...galleryPhotoQuery(photo.id), enabled: load });
  return (
    <div className={cn("relative overflow-hidden bg-club-dark", className)}>
      <img
        src={photo.thumbnail}
        alt=""
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-xl"
      />
      <img
        src={data ?? photo.thumbnail}
        alt={`Club photo from ${photoTime(photo.addedAt)}`}
        className="absolute inset-0 h-full w-full object-contain"
      />
    </div>
  );
}
