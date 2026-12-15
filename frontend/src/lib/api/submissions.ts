import { z } from "zod";

import type { ApiResult } from "./result";

const submissionResponseSchema = z.object({
  id: z.string().min(1),
  layoutId: z.string().min(1),
  layoutSlug: z.string().min(1),
  submittedAt: z.string().min(1),
});

export type SubmissionResponse = z.infer<typeof submissionResponseSchema>;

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

/**
 * POSTs a flat payload object to the backend submission endpoint.
 * Never throws: network failures, non-2xx statuses and unexpected
 * responses all become typed ApiResult failures.
 */
export async function postSubmission(
  baseUrl: string,
  slug: string,
  payload: Record<string, string>,
): Promise<ApiResult<SubmissionResponse>> {
  const url = `${baseUrl}/api/submissions/${encodeURIComponent(slug)}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload }),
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
    // Non-JSON body (e.g. proxy error page) — handled below.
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
            : "server",
      message:
        apiError?.message ??
        `API responded with ${response.status} ${response.statusText}.`,
      details: apiError?.details,
    };
  }

  const parsed = submissionResponseSchema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      kind: "invalid-response",
      message: "API returned an unexpected submission response.",
    };
  }

  return { ok: true, data: parsed.data };
}
