import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// The columns and functions below come from database steps applied in Lovable. They are declared
// here because the generated types don't have them until Lovable regenerates those.
type MemberDetails = {
  date_of_birth: string | null;
  profession: string;
  native_place: string;
  local_address: string;
};
type Public = Database["public"];
type Members = Public["Tables"]["members"];
type ClubDatabase = Omit<Database, "public"> & {
  public: Omit<Public, "Tables" | "Functions"> & {
    Tables: Omit<Public["Tables"], "members"> & {
      members: Omit<Members, "Row" | "Insert" | "Update"> & {
        Row: Members["Row"] & MemberDetails;
        Insert: Members["Insert"] & Partial<MemberDetails>;
        Update: Members["Update"] & Partial<MemberDetails>;
      };
    };
    Functions: Public["Functions"] & {
      confirm_registration_payment: {
        Args: { _member_id: string; _date: string; _method: string };
        Returns: undefined;
      };
      link_member_account: {
        Args: { _registration_id: string; _member_id: string };
        Returns: undefined;
      };
    };
  };
};

export const db = supabase as unknown as SupabaseClient<ClubDatabase>;
