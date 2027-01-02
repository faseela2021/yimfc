import { createContext, useContext, useEffect, useId, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useClub, useSave, type SaveForm } from "@/hooks/use-club";
import { cn } from "@/lib/utils";

const FormProblems = createContext<(id: string, hasProblem: boolean) => void>(() => {});

/**
 * Shows what is wrong with a form or, when nothing is, what saving it would do.
 * A form inside a ClubAction can't be saved while it shows an error.
 */
export function FormOutcome({ error, children }: { error?: string | null; children?: ReactNode }) {
  const id = useId();
  const report = useContext(FormProblems);
  const hasProblem = Boolean(error);
  useEffect(() => {
    report(id, hasProblem);
    return () => report(id, false);
  }, [report, id, hasProblem]);
  if (!error && !children) return null;
  return (
    <div
      role={error ? "alert" : "status"}
      className={cn(
        "rounded-lg px-3 py-2.5 text-xs leading-5",
        error ? "bg-danger-soft text-destructive" : "bg-secondary text-primary",
      )}
    >
      {error ?? children}
    </div>
  );
}

/** A button that opens a form and saves it. In the sample club the form opens but can't be saved. */
export function ClubAction({
  label,
  title,
  description,
  saveLabel = "Save changes",
  savedMessage = "Saved.",
  onOpen,
  validate,
  onSave,
  variant = "default",
  size = "default",
  ariaLabel,
  children,
}: {
  label: ReactNode;
  title: string;
  description?: string | undefined;
  saveLabel?: string;
  savedMessage?: string;
  onOpen?: () => void;
  /** Resolves to false when the form's own fields show what is wrong, so nothing is saved. */
  validate?: () => Promise<boolean>;
  onSave: SaveForm;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  /** Names the button for screen readers when the same label repeats in a list. */
  ariaLabel?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { save, saving, error, clearError } = useSave();
  const sample = useClub().mode === "sample";
  const [problems, setProblems] = useState<string[]>([]);
  const [report] = useState(
    () => (id: string, hasProblem: boolean) =>
      setProblems((current) => {
        const others = current.filter((other) => other !== id);
        return hasProblem ? [...others, id] : others;
      }),
  );
  return (
    <>
      <Button
        onClick={() => {
          clearError();
          onOpen?.();
          setOpen(true);
        }}
        variant={variant}
        size={size}
        aria-label={ariaLabel}
        className="rounded-lg text-xs shadow-none"
      >
        {label}
      </Button>
      <Dialog open={open} onOpenChange={(next) => !saving && setOpen(next)}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className={description || sample ? undefined : "sr-only"}>
              {description && <span className="mb-1 block">{description}</span>}
              {sample
                ? "This is a read-only preview, so nothing you enter here is saved."
                : !description && saveLabel}
            </DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={async (event) => {
              event.preventDefault();
              if (sample || saving) return;
              const form = new FormData(event.currentTarget);
              if (validate && !(await validate())) return;
              if (await save(() => onSave(form))) {
                toast.success(savedMessage);
                setOpen(false);
              }
            }}
          >
            <FormProblems value={report}>{children}</FormProblems>
            {error && <FormOutcome error={error} />}
            <Button
              type="submit"
              disabled={sample || saving || problems.length > 0}
              className="mt-2 h-auto min-h-9 whitespace-normal"
            >
              {sample ? `${saveLabel} (unavailable in preview)` : saving ? "Saving…" : saveLabel}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
