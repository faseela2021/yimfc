import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// These come from database steps applied in Lovable. They are declared here because the generated
// types don't have them until Lovable regenerates those.
type Public = Database["public"];
type Settings = Public["Tables"]["club_settings"];
type SettingsFees = { friday_match_fee: number; tournament_fee: number };
type ThulliRow = {
  id: string;
  member_id: string;
  amount: number;
  contribution_date: string;
  method: string;
  notes: string;
  created_at: string;
};
type ClubDatabase = Omit<Database, "public"> & {
  public: Omit<Public, "Functions" | "Tables"> & {
    Tables: Omit<Public["Tables"], "club_settings"> & {
      club_settings: Omit<Settings, "Row" | "Insert" | "Update"> & {
        Row: Settings["Row"] & SettingsFees;
        Insert: Settings["Insert"] & Partial<SettingsFees>;
        Update: Settings["Update"] & Partial<SettingsFees>;
      };
      thulli_contributions: {
        Row: ThulliRow;
        Insert: Partial<ThulliRow> & Pick<ThulliRow, "member_id" | "amount">;
        Update: Partial<ThulliRow>;
        Relationships: [];
      };
    };
    Functions: Public["Functions"] & {
      charge_monthly_fee: { Args: { _month: string; _member_id?: string }; Returns: number };
    };
  };
};

export const db = supabase as unknown as SupabaseClient<ClubDatabase>;
