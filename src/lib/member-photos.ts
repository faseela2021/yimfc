import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { ClubError } from "./club-actions";
import { readAll } from "./club-live";

// This table comes from a database step applied in Lovable. It is declared here because the
// generated types don't have it until Lovable regenerates those.
type PhotoRow = { member_id: string; photo: string };
type Public = Database["public"];
type PhotoDatabase = Omit<Database, "public"> & {
  public: Omit<Public, "Tables"> & {
    Tables: Public["Tables"] & {
      member_photos: {
        Row: PhotoRow;
        Insert: PhotoRow;
        Update: Partial<PhotoRow>;
        Relationships: [];
      };
    };
  };
};
const db = supabase as unknown as SupabaseClient<PhotoDatabase>;

/** Photos are saved as squares this many pixels wide, enough for the profile on a sharp screen. */
const PHOTO_SIZE = 256;

/** Every photo the signed-in person may see, by member id. */
export async function loadPhotos(): Promise<Record<string, string>> {
  const rows = await readAll((from, to) =>
    db
      .from("member_photos")
      .select("member_id,photo", { count: "exact" })
      .order("member_id")
      .range(from, to),
  );
  return Object.fromEntries(rows.map((row) => [row.member_id, row.photo]));
}

export async function savePhoto(memberId: string, form: FormData) {
  const photo = form.get("photo");
  if (typeof photo !== "string" || !photo) throw new ClubError("Choose a photo first.");
  const { error } = await db.from("member_photos").upsert({ member_id: memberId, photo });
  if (error) throw error;
}

export async function removePhoto(memberId: string) {
  const { error } = await db.from("member_photos").delete().eq("member_id", memberId);
  if (error) throw error;
}

/** The largest square to keep. Tall photos keep more of the top, where the face usually is. */
export function cropSquare(width: number, height: number) {
  const size = Math.min(width, height);
  return { x: (width - size) / 2, y: (height - size) / 4, size };
}

/**
 * Turns a chosen picture into a small square JPEG. Redrawing it also leaves out what phones
 * store inside photos, such as where they were taken.
 */
export async function preparePhoto(file: File): Promise<string> {
  let picture: ImageBitmap;
  try {
    picture = await createImageBitmap(file);
  } catch {
    throw new ClubError("This picture can’t be opened. Please choose a JPG or PNG photo.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = PHOTO_SIZE;
  const context = canvas.getContext("2d")!;
  // JPEG has no transparency, and would turn see-through areas black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
  context.imageSmoothingQuality = "high";
  const { x, y, size } = cropSquare(picture.width, picture.height);
  context.drawImage(picture, x, y, size, size, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
  picture.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}
