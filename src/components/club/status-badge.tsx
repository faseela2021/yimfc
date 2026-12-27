import { cn } from "@/lib/utils";

const GOOD = ["approved", "paid", "completed", "confirmed"];
const WAITING = ["pending", "upcoming", "scheduled"];

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize",
        GOOD.includes(status)
          ? "bg-secondary text-primary"
          : WAITING.includes(status)
            ? "bg-warning-soft text-warning"
            : "bg-danger-soft text-destructive",
      )}
    >
      {status}
    </span>
  );
}
