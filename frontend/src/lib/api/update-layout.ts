import { layoutDetailSchema, type LayoutDetail } from "@/lib/schema/layout";
import type { SduiNode } from "@/lib/schema/node";

import { formatZodIssues, type ApiResult } from "./result";

type ApiErrorBody = {
  message?: unknown;
  errors?: unknown;
};

function readApiError(
  body: unknown,
): { message: string; details?: string[] } | null {
  if (typeof body !== "object" || body === null) return null;
  const { message, errors } = body as ApiErrorBody;
  if (typeof message !== "string") return null;
  const details = Array.isArray(errors)
    ? errors.filter((e): e is string => typeof e === "string")
    : undefined;
  return { message, details };
}

export type UpdateLayoutInput = {
  slug: string;
  title: string;
  category: "Form" | "Dashboard";
  isPublished: boolean;
  schema: SduiNode;
};

export async function putLayout(
  baseUrl: string,
  id: string,
  input: UpdateLayoutInput,
): Promise<ApiResult<LayoutDetail>> {
  const url = `${baseUrl}/api/layouts/${encodeURIComponent(id)}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  } catch (cause) {
    return {
      ok: false,
      kind: "network",
      message: `Could not reach the API at ${baseUrl}.`,
      details: [cause instanceof Error ? cause.message : String(cause)],
    };
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // non-JSON body
  }

  if (!response.ok) {
    const apiError = readApiError(body);
    return {
      ok: false,
      kind:
        response.status === 404
          ? "not-found"
          : response.status === 400
            ? "invalid-response"
            : response.status === 409
              ? "server"
              : "server",
      message:
        apiError?.message ??
        `API responded with ${response.status} ${response.statusText}.`,
      details: apiError?.details,
    };
  }

  const parsed = layoutDetailSchema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      kind: "invalid-response",
      message: "API returned an unexpected layout response.",
      details: formatZodIssues(parsed.error),
    };
  }

  return { ok: true, data: parsed.data };
}
