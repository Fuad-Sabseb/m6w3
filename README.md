# Books API

A small but production-shaped RESTful Books API built with **Node.js**, **Express 5**, and **Zod**.

It demonstrates:

- Resource-oriented URLs and correct HTTP methods
- Precise status codes (200 / 201 / 204 / 400 / 404 / 409 / 413 / 422 / 500 …)
- Zod schema validation at the boundary (bodies, params, query)
- A single central error handler that never leaks stack traces
- Layered architecture: routes → controller → service → repository
- Baseline security (helmet, CORS, rate limiting, body size limit)
- Structured logging with request IDs

The in-memory store can later be swapped for Postgres/Prisma by changing only the repository.

---

## Base URL

| Environment | URL |
|-------------|-----|
| Local       | `http://localhost:3000` |
| API prefix  | `http://localhost:3000/api` |

---

## Quick start

```bash
# Install
pnpm install   # or npm install / yarn

# Copy env
cp .env.example .env

# Run in development (hot reload)
pnpm dev

# Type-check
pnpm typecheck
```

Server starts on `http://localhost:3000`.

---

## Conventions

- **JSON only** — request and response bodies are `application/json`.
- **camelCase** field names.
- **ISO-8601** timestamps (`createdAt`, `updatedAt`).
- **Error shape** (every error looks the same):

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Input failed validation",
    "details": { ... },
    "requestId": "7c1d6a4e-3f0b-4c1e-9a7d-2b1f9f2d5e11"
  }
}
```

- **Pagination envelope** for collections:

```json
{
  "data": [ ... ],
  "page": 1,
  "pageSize": 20,
  "total": 137,
  "totalPages": 7
}
```

- Unknown keys in request bodies are **stripped** (not rejected). Use `z.strictObject` if you prefer the opposite.

---

## Endpoints

| Method | Path             | Purpose                      | Success |
|--------|------------------|------------------------------|---------|
| GET    | `/api/books`     | List books (paged, filtered) | 200     |
| POST   | `/api/books`     | Create a book                | 201 + Location |
| GET    | `/api/books/:id` | Get one book                 | 200     |
| PATCH  | `/api/books/:id` | Update fields of a book      | 200     |
| DELETE | `/api/books/:id` | Delete a book                | 204     |
| GET    | `/health`        | Liveness check               | 200     |

### Query parameters (list)

| Param      | Type   | Default | Notes                          |
|------------|--------|---------|--------------------------------|
| `page`     | number | 1       | ≥ 1                            |
| `pageSize` | number | 20      | 1–100                          |
| `author`   | string | —       | Case-insensitive substring     |
| `sort`     | enum   | `title` | `title`, `-title`, `year`, `-year` |

---

## Examples

Examples use [HTTPie](https://httpie.io/). Equivalent `curl` forms are also shown.

### Health check

```bash
http :3000/health
# curl -s http://localhost:3000/health
```

```json
{ "ok": true, "uptime": 12.345 }
```

### Create a book

```bash
http POST :3000/api/books \
  title="The Hobbit" \
  author="J. R. R. Tolkien" \
  year:=1937 \
  isbn=9780261102217 \
  genres:='["fantasy"]'
```

```bash
curl -s -X POST http://localhost:3000/api/books \
  -H 'Content-Type: application/json' \
  -d '{"title":"The Hobbit","author":"J. R. R. Tolkien","year":1937,"isbn":"9780261102217","genres":["fantasy"]}'
```

**Response** `201 Created`  
`Location: /api/books/1`

```json
{
  "id": 1,
  "title": "The Hobbit",
  "author": "J. R. R. Tolkien",
  "year": 1937,
  "isbn": "9780261102217",
  "genres": ["fantasy"],
  "createdAt": "2026-12-12T18:00:00.000Z",
  "updatedAt": "2026-12-12T18:00:00.000Z"
}
```

### List books

```bash
http :3000/api/books page==1 pageSize==10 sort==-year author==tolkien
# curl "http://localhost:3000/api/books?page=1&pageSize=10&sort=-year&author=tolkien"
```

### Get one book

```bash
http :3000/api/books/1
# curl http://localhost:3000/api/books/1
```

### Update (PATCH)

```bash
http PATCH :3000/api/books/1 year:=1937
# curl -X PATCH http://localhost:3000/api/books/1 \
#   -H 'Content-Type: application/json' \
#   -d '{"year":1937}'
```

### Delete

```bash
http DELETE :3000/api/books/1
# curl -X DELETE http://localhost:3000/api/books/1
```

→ `204 No Content` (empty body)

---

## Error examples

### Validation error (422)

```bash
http POST :3000/api/books title="" year:=-5
```

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Input failed validation",
    "details": { ... },
    "requestId": "..."
  }
}
```

### Not found (404)

```bash
http :3000/api/books/999
```

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Book not found",
    "requestId": "..."
  }
}
```

### Malformed id (400)

```bash
http :3000/api/books/abc
```

### Duplicate ISBN (409)

```bash
http POST :3000/api/books title="Another" author="Someone" year:=2000 isbn=9780261102217
```

### Invalid JSON (400)

```bash
echo '{bad' | http POST :3000/api/books
```

### Payload too large (413)

Send a body larger than 100 kb.

---

## Status code summary

| Situation                              | Status | `error.code`          |
|----------------------------------------|--------|-----------------------|
| Success (read / update)                | 200    | —                     |
| Created                                | 201    | —                     |
| Deleted / no content                   | 204    | —                     |
| Body not valid JSON                    | 400    | `INVALID_JSON`        |
| Path/query param malformed             | 400    | `VALIDATION_FAILED`   |
| Resource or route not found            | 404    | `NOT_FOUND`           |
| Conflict (e.g. duplicate ISBN)         | 409    | `CONFLICT`            |
| Body exceeds size limit                | 413    | `PAYLOAD_TOO_LARGE`   |
| JSON ok but fails schema               | 422    | `VALIDATION_FAILED`   |
| Unexpected server error                | 500    | `INTERNAL`            |

---

## Project layout

```
src/
├── app.ts                       # middleware pipeline + routers
├── server.ts                    # listen + graceful shutdown
├── lib/
│   ├── http-error.ts            # HttpError + notFound / conflict factories
│   ├── http.ts                  # Paginated<T>, ErrorBody types
│   └── validate.ts              # parse(), validateBody()
├── middleware/
│   ├── request-id.ts
│   ├── not-found.ts
│   └── error-handler.ts
└── books/
    ├── books.types.ts
    ├── books.schema.ts          # Zod schemas + inferred types
    ├── books.repository.ts      # in-memory Map (swap for Postgres later)
    ├── books.service.ts         # business rules
    ├── books.controller.ts      # HTTP in / out
    └── books.routes.ts
```

**Layer responsibilities**

| Layer       | Knows about              | Must not know about     |
|-------------|--------------------------|-------------------------|
| Routes      | URLs, methods, middleware| business rules          |
| Controller  | req/res, status codes    | storage                 |
| Service     | domain rules, invariants | HTTP (no req/res)       |
| Repository  | storage                  | validation, HTTP        |

---

## Security & ops

- `helmet()` — secure headers, hide `X-Powered-By`
- `cors` — only origins listed in `CORS_ORIGINS`
- `express-rate-limit` — 300 requests / 15 min / IP
- `express.json({ limit: "100kb" })` — reject huge bodies
- `pino-http` — one structured log line per request, correlated by `requestId`

When deploying behind a reverse proxy, set `app.set("trust proxy", 1)` so the rate limiter sees the real client IP.

---

## License

ISC
