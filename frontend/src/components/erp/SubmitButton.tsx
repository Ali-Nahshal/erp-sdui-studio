import type { SubmitButtonProps } from "@/lib/schema/node";

export function SubmitButton({ label }: SubmitButtonProps) {
  return (
    <button
      type="submit"
      className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
    >
      {label}
    </button>
  );
}
