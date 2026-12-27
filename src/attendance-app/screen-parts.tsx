import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="px-6 py-14 text-center text-sm leading-6 text-muted-foreground">{children}</div>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="my-3 rounded-lg bg-danger-soft px-4 py-3 text-left text-sm text-destructive"
    >
      {children}
    </p>
  );
}

export function Loading({ query }: { query: { isError: boolean; refetch: () => unknown } }) {
  if (!query.isError) return <Notice>Loading…</Notice>;
  return (
    <Notice>
      The club’s records didn’t load. Check your internet connection.
      <Button className="mt-5 h-12 w-full" onClick={() => void query.refetch()}>
        Try again
      </Button>
    </Notice>
  );
}

/** Two or more buttons of which one is chosen. */
export function Choice<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 border-b bg-card p-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "min-h-11 flex-1 rounded-lg px-2 text-sm font-semibold text-muted-foreground",
            option.value === value && "bg-secondary text-primary",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
