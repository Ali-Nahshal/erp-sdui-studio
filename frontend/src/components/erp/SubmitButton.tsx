import type { SubmitButtonProps } from "@/lib/schema/node";

type Props = SubmitButtonProps & {
  disabled?: boolean;
};

export function SubmitButton({ label, disabled }: Props) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {label}
    </button>
  );
}
