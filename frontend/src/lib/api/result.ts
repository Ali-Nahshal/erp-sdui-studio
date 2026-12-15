import { z } from "zod";

export type ApiFailureKind =
  | "not-found"
  | "invalid-response"
  | "network"
  | "server";

/**
 * Every API call returns this instead of throwing. Callers must branch on
 * `ok`, which is what makes "the backend is down" a designed state rather
 * than a crash caught by an error boundary.
 */
export type ApiResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      kind: ApiFailureKind;
      message: string;
      details?: string[];
    };

/** Flattens a ZodError into `children.0.props.name: Expected string, received number`. */
export function formatZodIssues(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "(root)";
    return `${path}: ${issue.message}`;
  });
}
