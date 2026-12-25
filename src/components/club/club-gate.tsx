import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-account";
import { ClubContext } from "@/hooks/use-club";
import { loadClub } from "@/lib/club-live";
import { previewClub } from "@/lib/club-preview";
import { Workspace } from "./workspace";

/**
 * Gives a page its club: the sample club for visitors, or the real records for someone signed in.
 * Real records that fail to load show an error, never the sample. `adminOnly` only decides what is
 * shown; the database's row-level rules are what protect the records.
 */
export function ClubGate({
  title,
  adminOnly = false,
  children,
}: {
  title: string;
  adminOnly?: boolean;
  children: ReactNode;
}) {
  const session = useSession();
  const userId = session?.user.id;
  const live = useQuery({
    queryKey: ["club", userId],
    queryFn: () => loadClub(userId!),
    enabled: userId !== undefined,
    staleTime: 30_000,
  });

  if (session === null) return <ClubContext value={previewClub}>{children}</ClubContext>;
  if (live.isError && !live.data)
    return (
      <Workspace title={title} subtitle="We couldn’t load the club’s records.">
        <div role="alert" className="panel p-6 text-sm">
          <p>Nothing is lost. Check your connection and try again.</p>
          <Button variant="outline" className="mt-4 rounded-lg" onClick={() => live.refetch()}>
            Try again
          </Button>
        </div>
      </Workspace>
    );
  if (!live.data)
    return (
      <Workspace title={title} subtitle="Loading the club…">
        <p role="status" className="sr-only">
          Loading
        </p>
      </Workspace>
    );
  return (
    <ClubContext value={live.data}>
      {adminOnly && !live.data.viewer.isAdmin ? (
        <Workspace title={title} subtitle="Only club admins can open this page.">
          <Button asChild variant="outline" className="rounded-lg text-xs shadow-none">
            <Link to="/profile">Open my profile</Link>
          </Button>
        </Workspace>
      ) : (
        children
      )}
    </ClubContext>
  );
}
