import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// This function comes from a database step applied in Lovable. It is declared here because the
// generated types don't have it until Lovable regenerates those.
type Public = Database["public"];
type ClubDatabase = Omit<Database, "public"> & {
  public: Omit<Public, "Functions"> & {
    Functions: Public["Functions"] & {
      charge_monthly_fee: { Args: { _month: string; _member_id?: string }; Returns: number };
    };
  };
};

export const db = supabase as unknown as SupabaseClient<ClubDatabase>;
