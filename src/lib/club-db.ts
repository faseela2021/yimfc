import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

// Adds the hometown details to the generated types, which don't have them yet: their SQL may be run
// in Lovable's SQL editor, which doesn't regenerate the types or add a migration file. Delete this
// file once the generated types have hometown_district, and use the supabase client directly.
// Until then, any new version of handle_new_user or link_member_account has to start from the
// functions in the database, not from the last migration file, or it drops the hometown details.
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
