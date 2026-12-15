import type { ChangeEvent } from "react";

import type { SelectInputProps } from "@/lib/schema/node";

type Props = SelectInputProps & {
  value?: string;
  onChange?: (name: string, value: string) => void;
  disabled?: boolean;
};

export function SelectInput({
  name,
  label,
  required,
  options,
  value,
  onChange,
  disabled,
}: Props) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-zinc-700">
        {label}
        {required ? <span className="ml-1 text-red-600">*</span> : null}
      </span>
      <select
        name={name}
        required={required}
        disabled={disabled}
        className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900 disabled:bg-zinc-100"
        {...(onChange
          ? {
              value: value ?? "",
              onChange: (e: ChangeEvent<HTMLSelectElement>) =>
                onChange(name, e.target.value),
            }
          : { defaultValue: "" })}
      >
        <option value="" disabled>
          Select...
        </option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
