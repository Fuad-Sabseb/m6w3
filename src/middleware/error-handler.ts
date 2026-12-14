import type { ErrorRequestHandler } from "express";
import { z } from "zod";
import { HttpError } from "../lib/http-error.js";
import type { ErrorBody } from "../lib/http.js";

const isProduction = process.env.NODE_ENV === "production";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // If headers already sent, delegate to default Express behaviour
  if (res.headersSent) {
    return _next(err);
  }

  const requestId = res.locals.requestId as string | undefined;

  const reply = (status: number, body: ErrorBody["error"]) => {
    res.status(status).json({ error: { ...body, requestId } } satisfies ErrorBody);
  };

  if (err instanceof HttpError) {
    reply(err.status, {
      code: err.code,
      message: err.message,
      details: err.details,
    });
    return;
  }

  if (err instanceof z.ZodError) {
    const details =
      typeof (z as any).treeifyError === "function"
        ? (z as any).treeifyError(err)
        : err.flatten();
    reply(422, {
      code: "VALIDATION_FAILED",
      message: "Input failed validation",
      details,
    });
    return;
  }

  // Errors raised by express.json() / body-parser
  const bodyParserType = (err as { type?: string }).type;
  if (bodyParserType === "entity.parse.failed") {
    reply(400, {
      code: "INVALID_JSON",
      message: "Request body is not valid JSON",
    });
    return;
  }
  if (bodyParserType === "entity.too.large") {
    reply(413, {
      code: "PAYLOAD_TOO_LARGE",
      message: "Request body exceeds the size limit",
    });
    return;
  }

  // Always log the full error server-side
  console.error(err);

  reply(500, {
    code: "INTERNAL",
    message: isProduction
      ? "Internal Server Error"
      : err instanceof Error
        ? err.message
        : String(err),
  });
};
