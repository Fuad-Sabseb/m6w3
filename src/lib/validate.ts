import type { RequestHandler } from "express";
import { z } from "zod";
import { HttpError } from "./http-error.js";

/** Parse untrusted input or throw an HttpError with field-level details. */
export function parse<T extends z.ZodType>(
  schema: T,
  input: unknown,
  status = 400,
): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    // Zod 3: flatten / format; treeifyError is Zod 4. Fall back gracefully.
    const details =
      typeof (z as any).treeifyError === "function"
        ? (z as any).treeifyError(result.error)
        : result.error.flatten();
    throw new HttpError(status, "VALIDATION_FAILED", "Input failed validation", details);
  }
  return result.data;
}

/** Route middleware: validate the JSON body, replace it with the parsed version. */
export function validateBody<T extends z.ZodType>(schema: T): RequestHandler {
  return (req, _res, next) => {
    // 422 for body schema failures (understood but wrong content)
    req.body = parse(schema, req.body, 422);
    next();
  };
}
