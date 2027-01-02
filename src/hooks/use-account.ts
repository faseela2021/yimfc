import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/lib/club-db";

// Kept between pages, so moving around the club doesn't restore the session again each time.
// Only set in the browser: the server never runs effects.
let lastSession: Session | null | undefined;

/** The browser's session: undefined while it is being restored, null when signed out. */
export function useSession() {
  const [session, setSession] = useState(lastSession);
  useEffect(() => {
    // Fires once with the restored session, then on every sign-in and sign-out. Do not call
    // supabase inside this callback: the client holds a lock while it runs.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      lastSession = next;
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return session;
}

/** The signed-in person's own member record and role. Row-level security is the real boundary. */
export function useMyMembership(userId: string | undefined) {
  return useQuery({
    queryKey: ["my-membership", userId],
    enabled: userId !== undefined,
    queryFn: async () => {
      const [member, admin] = await Promise.all([
        db
          .from("members")
          .select(
            "id,full_name,phone,date_of_birth,profession,native_place,local_address,blood_group,emergency_contact_phone,emergency_contact_relation,hometown_district,hometown_taluk,hometown_local_body,hometown_post_office,hometown_pincode,hometown_contact_phone,hometown_contact_relation,status,joined_at",
          )
          .eq("user_id", userId!)
          .maybeSingle(),
        supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", userId!)
          .eq("role", "admin")
          .maybeSingle(),
      ]);
      if (member.error) throw member.error;
      if (admin.error) throw admin.error;
      return { member: member.data, isAdmin: admin.data !== null };
    },
  });
}
