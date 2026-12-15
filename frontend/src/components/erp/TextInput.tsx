import type { ChangeEvent } from "react";

import type { TextInputProps } from "@/lib/schema/node";

type Props = TextInputProps & {
  value?: string;
  onChange?: (name: string, value: string) => void;
  disabled?: boolean;
};

export function TextInput({
  name,
  label,
  required,
  placeholder,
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
      <input
        name={name}
        required={required}
        placeholder={placeholder}
        disabled={disabled}
        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900 disabled:bg-zinc-100"
        {...(onChange
          ? {
              value: value ?? "",
              onChange: (e: ChangeEvent<HTMLInputElement>) =>
                onChange(name, e.target.value),
            }
          : {})}
      />
    </label>
  );
}
