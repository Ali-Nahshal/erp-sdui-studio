"use client";

import { useState, type FormEvent } from "react";

import { postSubmission } from "@/lib/api/submissions";
import { collectFieldNames } from "@/lib/renderer/collect-fields";
import { DynamicRenderer } from "@/lib/renderer/DynamicRenderer";
import type { SduiNode } from "@/lib/schema/node";

type Props = {
  slug: string;
  apiBaseUrl: string;
  schema: SduiNode;
};

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success"; submissionId: string }
  | { kind: "error"; message: string; details?: string[] };

function emptyValues(schema: SduiNode): Record<string, string> {
  const values: Record<string, string> = {};
  for (const name of collectFieldNames(schema)) {
    values[name] = "";
  }
  return values;
}

export function LayoutForm({ slug, apiBaseUrl, schema }: Props) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    emptyValues(schema),
  );
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const onChange = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus({ kind: "submitting" });

    const result = await postSubmission(apiBaseUrl, slug, values);

    if (!result.ok) {
      setStatus({
        kind: "error",
        message: result.message,
        details: result.details,
      });
      return;
    }

    setStatus({ kind: "success", submissionId: result.data.id });
    setValues(emptyValues(schema));
  };

  const isSubmitting = status.kind === "submitting";

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <DynamicRenderer
        node={schema}
        binding={{ values, onChange, disabled: isSubmitting }}
      />

      {status.kind === "success" ? (
        <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          Submitted successfully. Submission ID:{" "}
          <code>{status.submissionId}</code>
        </div>
      ) : null}

      {status.kind === "error" ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <p className="font-medium">{status.message}</p>
          {status.details?.length ? (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {status.details.map((detail) => (
                <li key={detail}>
                  <code>{detail}</code>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
