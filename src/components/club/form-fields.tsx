import { useState, type ReactNode } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

// Fields for react-hook-form, which show what is wrong under each one. See fields.tsx for the
// plain ones.
type FieldProps<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
};

export function FormTextField<T extends FieldValues>({
  control,
  name,
  label,
  type = "text",
  autoComplete = "off",
}: FieldProps<T> & {
  type?: "text" | "tel" | "date" | "email" | "password";
  autoComplete?: string;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input type={type} autoComplete={autoComplete} className="h-11 bg-card" {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function FormSelectField<T extends FieldValues>({
  control,
  name,
  label,
  options,
}: FieldProps<T> & { options: readonly { value: string; label: string }[] }) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <select
              className="h-11 w-full rounded-md border border-input bg-card px-2.5 text-base shadow-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring md:text-sm"
              {...field}
            >
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/** A choice from a long list, which narrows as the person types. */
export function FormSearchField<T extends FieldValues>({
  control,
  name,
  label,
  options,
  placeholder,
  searchLabel,
  disabled = false,
  onChosen,
  hint,
}: FieldProps<T> & {
  options: readonly string[];
  placeholder: string;
  searchLabel: string;
  disabled?: boolean;
  onChosen?: () => void;
  hint?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Popover open={open} onOpenChange={setOpen} modal>
            <PopoverTrigger asChild>
              <FormControl>
                <Button
                  ref={field.ref}
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={open}
                  aria-label={`${label}: ${field.value || "not chosen"}`}
                  disabled={disabled}
                  onBlur={field.onBlur}
                  className={cn(
                    "h-11 w-full justify-between bg-card px-3 text-base font-normal md:text-sm",
                    !field.value && "text-muted-foreground",
                  )}
                >
                  <span className="truncate">{field.value || placeholder}</span>
                  <ChevronsUpDown className="opacity-50" />
                </Button>
              </FormControl>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
              <Command
                filter={(value, search) =>
                  value.toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0
                }
              >
                <CommandInput placeholder={searchLabel} aria-label={searchLabel} />
                <CommandList className="p-1">
                  <CommandEmpty>Nothing matches. Try another spelling.</CommandEmpty>
                  {options.map((option) => (
                    <CommandItem
                      key={option}
                      value={option}
                      className="min-h-10"
                      onSelect={() => {
                        if (option !== field.value) {
                          field.onChange(option);
                          onChosen?.();
                        }
                        setOpen(false);
                      }}
                    >
                      <Check className={cn(option !== field.value && "opacity-0")} />
                      {option}
                    </CommandItem>
                  ))}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
