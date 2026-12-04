/**
 * Shared plumbing for every route handler under `app/api`.
 *
 * Handlers throw `ApiError` (or let Zod throw) and `route()` turns that into
 * the error contract from the API doc: `{ error: string }` with status
 * 400 / 401 / 403 / 404. Anything unexpected becomes a logged 500, so a
 * handler never has to write its own try/catch.
 */

import { NextResponse, type NextRequest } from "next/server";
import { z, ZodError, type ZodTypeAny } from "zod";

export class ApiError extends Error {
  constructor(
    public status: 400 | 401 | 403 | 404,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (message: string) => new ApiError(400, message);
export const unauthorized = () => new ApiError(401, "You need to log in.");
export const forbidden = (message = "You are not allowed to do that.") =>
  new ApiError(403, message);
export const notFound = (what: string) => new ApiError(404, `${what} not found.`);

export function json<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

/** Postgres error code for a unique-constraint violation. */
const UNIQUE_VIOLATION = "23505";

function toErrorResponse(error: unknown) {
  if (error instanceof ApiError) {
    return json({ error: error.message }, error.status);
  }
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    const field = issue.path.join(".");
    return json({ error: field ? `${field}: ${issue.message}` : issue.message }, 400);
  }
  // Drizzle wraps driver errors, so the Postgres code is on `cause`.
  const code = (error as { cause?: { code?: string } })?.cause?.code;
  if (code === UNIQUE_VIOLATION) {
    return json({ error: "That already exists." }, 400);
  }
  console.error(error);
  return json({ error: "Something went wrong." }, 500);
}

/** Wraps a route handler so thrown errors become JSON error responses. */
export function route<C>(
  handler: (req: NextRequest, ctx: C) => Promise<Response>,
) {
  return async (req: NextRequest, ctx: C) => {
    try {
      return await handler(req, ctx);
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}

/** Parses and validates the JSON request body. */
export async function readBody<S extends ZodTypeAny>(
  req: NextRequest,
  schema: S,
): Promise<z.output<S>> {
  const body = await req.json().catch(() => {
    throw badRequest("Request body must be valid JSON.");
  });
  return schema.parse(body);
}

/** Parses and validates the query string. */
export function readQuery<S extends ZodTypeAny>(
  req: NextRequest,
  schema: S,
): z.output<S> {
  return schema.parse(Object.fromEntries(req.nextUrl.searchParams));
}

/**
 * Every id in a URL is a uuid. Checking up front turns a malformed id into a
 * clean 404 instead of a Postgres "invalid input syntax" 500.
 */
export function parseId(value: string, what: string) {
  if (!z.string().uuid().safeParse(value).success) throw notFound(what);
  return value;
}
