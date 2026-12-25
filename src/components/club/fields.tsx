import { useId, type ComponentProps, type ReactNode } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { previewMembers, type PreviewMember } from "@/lib/club-preview";
import { cn } from "@/lib/utils";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-card px-2.5 text-base shadow-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50 md:text-sm";

export function TextField({ label, ...props }: { label: string } & ComponentProps<"input">) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      <Input id={id} {...props} />
    </div>
  );
}

export function SelectField({
  label,
  options,
  onValueChange,
  ...props
}: {
  label: string;
  options: readonly (string | { value: string; label: string })[];
  onValueChange?: (value: string) => void;
} & Omit<ComponentProps<"select">, "onChange">) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      <select
        id={id}
        className={selectClass}
        onChange={(event) => onValueChange?.(event.target.value)}
        {...props}
      >
        {options.map((option) => {
          const { value, label: text } =
            typeof option === "string" ? { value: option, label: option } : option;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
    </div>
  );
}

export function memberOptions(members: PreviewMember[] = previewMembers) {
  return members.map((member) => ({ value: member.id, label: member.name }));
}

export function CheckField({
  label,
  detail,
  checked,
  onCheckedChange,
}: {
  label: ReactNode;
  detail?: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3 rounded-lg border px-3 py-2.5">
      <Checkbox
        id={id}
        className="mt-0.5"
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
      />
      <Label htmlFor={id} className="flex-1 text-xs leading-5">
        {label}
        {detail && <span className="block font-normal text-muted-foreground">{detail}</span>}
      </Label>
    </div>
  );
}

/** Shows what is wrong with a form or, when nothing is, what saving it would do. */
export function FormOutcome({ error, children }: { error?: string | null; children?: ReactNode }) {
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

export function DataTable({
  columns,
  empty,
  children,
}: {
  columns: { label: string; className?: string }[];
  /** Shown in place of the rows when there are none. */
  empty?: string | false;
  children: ReactNode;
}) {
  if (empty) return <p className="px-6 py-10 text-center text-xs text-muted-foreground">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs [&_td]:px-3 [&_td]:py-3.5 [&_th]:px-3 [&_th]:py-3 [&_td:first-child]:pl-5 [&_th:first-child]:pl-5 [&_td:last-child]:pr-5 [&_th:last-child]:pr-5">
        <thead>
          <tr className="border-b text-[11px] text-muted-foreground">
            {columns.map((column) => (
              <th key={column.label} className={cn("font-medium", column.className)}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_tr:last-child]:border-0 [&_tr]:border-b">{children}</tbody>
      </table>
    </div>
  );
}

export function PanelHeader({
  title,
  detail,
  action,
}: {
  title: string;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
      <div>
        <h2 className="text-sm font-bold">{title}</h2>
        {detail && <p className="mt-1 text-[11px] text-muted-foreground">{detail}</p>}
      </div>
      {action}
    </div>
  );
}

export function FilterChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
            value === option.value
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:text-primary",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
