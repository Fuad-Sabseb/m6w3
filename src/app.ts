import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { pinoHttp } from "pino-http";
import { requestId } from "./middleware/request-id.js";
import { notFoundHandler } from "./middleware/not-found.js";
import { errorHandler } from "./middleware/error-handler.js";
import { booksRouter } from "./books/books.routes.js";

export const app = express();

// Security headers
app.use(helmet());

// CORS — allow origins from env (comma-separated) or default local Vite
app.use(
  cors({
    origin: (process.env.CORS_ORIGINS ?? "http://localhost:5173").split(","),
  }),
);

// Request ID for correlation
app.use(requestId);

// Structured logging
app.use(
  pinoHttp({
    genReqId: (_req, res) => res.locals.requestId as string,
    transport:
      process.env.NODE_ENV === "production"
        ? undefined
        : { target: "pino-pretty" },
  }),
);

// Rate limiting
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 300, // max 300 requests per IP per window
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
);

// JSON body parser with size limit
app.use(express.json({ limit: "100kb" }));

// Health check (outside /api)
app.get("/health", (_req, res) => {
  res.json({ ok: true, uptime: process.uptime() });
});

// API routes
app.use("/api/books", booksRouter);

// 404 for unknown routes
app.use(notFoundHandler);

// Central error handler (must be last)
app.use(errorHandler);
