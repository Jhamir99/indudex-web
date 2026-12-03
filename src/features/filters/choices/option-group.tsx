"use client";

import { ToggleGroup, ToggleGroupItem } from "@/shared/ui/toggle-group";

// A row of options, one chosen (or several, `multiple`): the level, the years, the posting window, the work modes.
export function OptionGroup<Value extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      // The group reports its items' values as strings: they are the options given, so of type Value.
      onValueChange={(values: string[]) => {
        const next = values.find((v) => v !== value) ?? values[0];
        if (next !== undefined) onChange(next as Value);
      }}
      variant="outline"
      className="flex flex-wrap gap-2"
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className="min-h-11 px-3 md:min-h-9"
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export function OptionsGroup<Value extends string>({
  label,
  options,
  values,
  onChange,
}: {
  label: string;
  options: readonly { value: Value; label: string }[];
  values: readonly Value[];
  onChange: (values: Value[]) => void;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      multiple
      value={[...values]}
      onValueChange={(next: string[]) => onChange(next as Value[])}
      variant="outline"
      className="flex flex-wrap gap-2"
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className="min-h-11 px-3 md:min-h-9"
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
