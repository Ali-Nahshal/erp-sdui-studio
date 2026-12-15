import { layoutDetailSchema, type LayoutDetail } from "@/lib/schema/layout";

import { formatZodIssues, type ApiResult } from "./result";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:5000";

/**
 * Fetches and validates one layout. Never throws: transport failures,
 * non-2xx statuses and schema drift all become typed `ApiResult` failures.
 */
export async function getLayoutBySlug(
  slug: string,
): Promise<ApiResult<LayoutDetail>> {
  const url = `${API_BASE_URL}/api/layouts/${encodeURIComponent(slug)}`;

  let response: Response;
  try {
    response = await fetch(url);
  } catch (cause) {
    return {
      ok: false,
      kind: "network",
      message: `Could not reach the API at ${API_BASE_URL}.`,
      details: [cause instanceof Error ? cause.message : String(cause)],
    };
  }

  if (response.status === 404) {
    return {
      ok: false,
      kind: "not-found",
      message: `No layout exists for slug '${slug}'.`,
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      kind: "server",
      message: `API responded with ${response.status} ${response.statusText}.`,
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return {
      ok: false,
      kind: "invalid-response",
      message: "API returned a body that is not valid JSON.",
    };
  }

  const parsed = layoutDetailSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      kind: "invalid-response",
      message: "The stored layout does not match the node contract.",
      details: formatZodIssues(parsed.error),
    };
  }

  return { ok: true, data: parsed.data };
}
