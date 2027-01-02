import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

// Stands in for the generated types until the hometown details migration is applied. Delete this
// file then, and use the supabase client directly.
type Public = Database["public"];
type Members = Public["Tables"]["members"];
type HometownColumns = {
  hometown_district: string;
  hometown_taluk: string;
  hometown_local_body: string;
  hometown_post_office: string;
  hometown_pincode: string;
  hometown_contact_phone: string;
  hometown_contact_relation: string;
};
type ClubDatabase = Omit<Database, "public"> & {
  public: Omit<Public, "Tables" | "Functions"> & {
    Tables: Omit<Public["Tables"], "members"> & {
      members: {
        Row: Members["Row"] & HometownColumns;
        Insert: Members["Insert"] & Partial<HometownColumns>;
        Update: Members["Update"] & Partial<HometownColumns>;
        Relationships: Members["Relationships"];
      };
    };
    Functions: Public["Functions"] & {
      save_my_details: { Args: { _details: Json }; Returns: undefined };
    };
  };
};
export const db = supabase as unknown as SupabaseClient<ClubDatabase>;
