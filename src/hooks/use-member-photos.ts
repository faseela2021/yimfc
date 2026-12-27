import { useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClubContext } from "@/hooks/use-club";
import { loadPhotos } from "@/lib/member-photos";

/**
 * Members' photos by member id. They load apart from the club's records, so that saving something
 * else doesn't fetch them again and a problem with them only leaves the initials showing.
 */
export function useMemberPhotos(): Record<string, string> {
  const club = useContext(ClubContext);
  const { data } = useQuery({
    queryKey: ["member-photos", club?.viewer.memberId, club?.viewer.isAdmin],
    queryFn: loadPhotos,
    enabled: club?.mode === "live",
    staleTime: 5 * 60_000,
  });
  return data ?? {};
}
