import type { SupabaseClient } from "@supabase/supabase-js";
import { queryOptions } from "@tanstack/react-query";
import type { Database } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { change, ClubError, run } from "./club-actions";

type GalleryRow = { id: string; added_at: string; photo: string; thumbnail: string };
type GalleryDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Tables"> & {
    Tables: Database["public"]["Tables"] & {
      gallery_photos: {
        Row: GalleryRow;
        Insert: Pick<GalleryRow, "photo" | "thumbnail">;
        Update: never;
        Relationships: [];
      };
    };
  };
};
// The generated types gain gallery_photos once Lovable applies database/club_gallery.sql.
const db = supabase as unknown as SupabaseClient<GalleryDatabase>;

/** The database deletes the oldest photo when one more than this is added. */
export const GALLERY_LIMIT = 7;
/** The database refuses longer pictures. */
const MAX_PHOTO_LENGTH = 600_000;
const MAX_THUMBNAIL_LENGTH = 80_000;

export type GalleryPhoto = { id: string; addedAt: string; thumbnail: string };

/** The gallery, newest first, with thumbnails only. Visitors who aren't signed in can read it. */
export const galleryQuery = () =>
  queryOptions({
    queryKey: ["gallery"],
    queryFn: async (): Promise<GalleryPhoto[]> => {
      const { data, error } = await db
        .from("gallery_photos")
        .select("id,added_at,thumbnail")
        .order("added_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(GALLERY_LIMIT);
      if (error) throw error;
      return data.map((row) => ({ id: row.id, addedAt: row.added_at, thumbnail: row.thumbnail }));
    },
    staleTime: 60_000,
  });

/** One photo at full size. A saved photo never changes. */
export const galleryPhotoQuery = (id: string) =>
  queryOptions({
    queryKey: ["gallery-photo", id],
    queryFn: async () => {
      const { data, error } = await db.from("gallery_photos").select("photo").eq("id", id).single();
      if (error) throw error;
      return data.photo;
    },
    staleTime: Infinity,
  });

/** For example "Friday, 25 December 2026 at 6:10 am", in the club's own time zone. */
export function photoTime(addedAt: string) {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "Asia/Riyadh" }).format(
      new Date(addedAt),
    );
  const day = format({ weekday: "long" });
  const date = format({ day: "numeric", month: "long", year: "numeric" });
  return `${day}, ${date} at ${format({ hour: "numeric", minute: "2-digit", hour12: true })}`;
}

export async function addGalleryPhotos(files: File[]) {
  if (files.length > GALLERY_LIMIT)
    throw new ClubError(`Choose up to ${GALLERY_LIMIT} photos at a time.`);
  // Every photo is read before any is saved, so an unreadable one doesn't leave half of them added.
  const rows: Pick<GalleryRow, "photo" | "thumbnail">[] = [];
  for (const file of files) rows.push(await shrinkPhoto(file));
  // One at a time, so that each gets its own time.
  for (const row of rows) await run(db.from("gallery_photos").insert(row));
}

export async function deleteGalleryPhoto(id: string) {
  await change(db.from("gallery_photos").delete().eq("id", id).select("id"));
}

/** Redrawing the picture also drops hidden details a phone adds, such as where it was taken. */
async function shrinkPhoto(file: File) {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw new ClubError(`“${file.name}” couldn’t be opened. Choose a JPEG or PNG photo.`);
  }
  try {
    return {
      photo: toJpeg(image, 1280, MAX_PHOTO_LENGTH),
      thumbnail: toJpeg(image, 320, MAX_THUMBNAIL_LENGTH),
    };
  } finally {
    image.close();
  }
}

function toJpeg(image: ImageBitmap, longestSide: number, maxLength: number) {
  const scale = Math.min(1, longestSide / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new ClubError("This browser can’t prepare photos. Try another one.");
  // JPEG has no transparency, which would otherwise turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.82, 0.7, 0.55, 0.4]) {
    const picture = canvas.toDataURL("image/jpeg", quality);
    if (picture.length <= maxLength) return picture;
  }
  throw new ClubError("That photo is too detailed to save. Try another one.");
}
