"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Option = { value: string; label: string };
type OptionGroup = { label: string; options: Option[] };

function toOptions(
  options: readonly string[] | readonly Option[]
): Option[] {
  return options.map((option) =>
    typeof option === "string" ? { value: option, label: option } : option
  );
}

export function FormSelect({
  id,
  name,
  label,
  value,
  defaultValue,
  onValueChange,
  options,
  groups,
  placeholder,
  error,
}: {
  id: string;
  name?: string;
  label?: string;
  value?: string | null;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  options?: readonly string[] | readonly Option[];
  groups?: readonly OptionGroup[];
  placeholder?: string;
  error?: string;
}) {
  const items = groups
    ? groups.flatMap((group) => group.options)
    : toOptions(options ?? []);
  const invalid = Boolean(error);
  return (
    <div className="space-y-2">
      {label ? <Label htmlFor={id}>{label}</Label> : null}
      <Select
        name={name}
        value={value !== undefined ? value || null : undefined}
        defaultValue={defaultValue}
        modal={false}
        items={items}
        onValueChange={(next) => {
          if (next != null) onValueChange?.(next);
        }}
      >
        <SelectTrigger
          id={id}
          className="h-10 w-full"
          aria-invalid={invalid || undefined}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent align="start" alignItemWithTrigger={false}>
          {groups
            ? groups.map((group) => (
                <SelectGroup key={group.label}>
                  <SelectLabel>{group.label}</SelectLabel>
                  {group.options.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))
            : items.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
        </SelectContent>
      </Select>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ChoiceField({
  id,
  name,
  label,
  options,
  defaultValue,
}: {
  id: string;
  name: string;
  label: string;
  options: readonly string[];
  defaultValue?: string;
}) {
  const presets = options.filter((option) => option !== "Other");
  const startedCustom = Boolean(defaultValue) && !presets.includes(defaultValue!);
  const [choice, setChoice] = useState(
    startedCustom ? "Other" : (defaultValue ?? options[0] ?? "")
  );
  const [custom, setCustom] = useState(startedCustom ? defaultValue ?? "" : "");
  const other = choice === "Other";
  const submitted = other ? custom.trim() : choice;

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={choice}
        modal={false}
        items={options.map((option) => ({ value: option, label: option }))}
        onValueChange={(next) => {
          if (next != null) setChoice(next);
        }}
      >
        <SelectTrigger id={id} className="h-10 w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="start" alignItemWithTrigger={false}>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {other ? (
        <Input
          id={`${id}-custom`}
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Type what it is"
          required
          maxLength={60}
        />
      ) : null}
      <input type="hidden" name={name} value={submitted} />
    </div>
  );
}
