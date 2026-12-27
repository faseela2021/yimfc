import { createContext, useContext, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { saveErrorMessage } from "@/lib/club-actions";
import type { ClubData } from "@/lib/club-data";

export const ClubContext = createContext<ClubData | null>(null);

export function useClub() {
  const club = useContext(ClubContext);
  if (!club) throw new Error("useClub needs a ClubGate above it.");
  return club;
}

export type SaveForm = (form: FormData) => Promise<void>;

/** Runs a save, then reloads the club so every page shows what the database now holds. */
export function useSave() {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async (action: () => Promise<void>) => {
    setSaving(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (problem) {
      setError(saveErrorMessage(problem));
      return false;
    } finally {
      // Also after a failure, because some saves have more than one step.
      await Promise.all(
        ["club", "club-settings", "my-membership", "gallery"].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      );
      setSaving(false);
    }
  };
  return { save, saving, error, clearError: () => setError(null) };
}
