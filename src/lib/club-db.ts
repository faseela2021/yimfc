import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// The generated database types don't have the emergency details until Lovable applies their
// database step and regenerates them. After that, use the generated client and delete this file.
type EmergencyColumns = {
  blood_group: string;
  emergency_contact_phone: string;
  emergency_contact_relation: string;
};
type Public = Database["public"];
type Members = Public["Tables"]["members"];
type ClubDatabase = Omit<Database, "public"> & {
  public: Omit<Public, "Tables" | "Functions"> & {
    Tables: Omit<Public["Tables"], "members"> & {
      members: Omit<Members, "Row" | "Insert" | "Update"> & {
        Row: Members["Row"] & EmergencyColumns;
        Insert: Members["Insert"] & Partial<EmergencyColumns>;
        Update: Members["Update"] & Partial<EmergencyColumns>;
      };
    };
    Functions: Public["Functions"] & {
      save_my_emergency_details: {
        Args: { _blood_group: string; _contact_phone: string; _contact_relation: string };
        Returns: undefined;
      };
    };
  };
};
export const db = supabase as unknown as SupabaseClient<ClubDatabase>;
