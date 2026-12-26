import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// These functions come from a database step applied in Lovable. They are declared here because
// the generated types don't have them until Lovable regenerates those.
type Public = Database["public"];
type ClubDatabase = Omit<Database, "public"> & {
  public: Omit<Public, "Functions"> & {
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
