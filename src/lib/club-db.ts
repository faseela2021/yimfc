import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// This column comes from a database step applied in Lovable. It is declared here because the
// generated types don't have it until Lovable regenerates those.
type Public = Database["public"];
type Thulli = Public["Tables"]["thulli_contributions"];
type ClubDatabase = Omit<Database, "public"> & {
  public: Omit<Public, "Tables"> & {
    Tables: Omit<Public["Tables"], "thulli_contributions"> & {
      thulli_contributions: Omit<Thulli, "Row" | "Insert" | "Update"> & {
        Row: Thulli["Row"] & { status: string };
        Insert: Thulli["Insert"] & { status?: string };
        Update: Thulli["Update"] & { status?: string };
      };
    };
  };
};

export const db = supabase as unknown as SupabaseClient<ClubDatabase>;
