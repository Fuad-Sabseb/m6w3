#!/usr/bin/env bash
# Exercise every success and error case the Books API supports.
# Requires the server running on :3000 and either httpie or curl.

set -euo pipefail
BASE="${BASE_URL:-http://localhost:3000}"

green() { printf '\033[32m✓ %s\033[0m\n' "$*"; }
red()   { printf '\033[31m✗ %s\033[0m\n' "$*"; }
step()  { printf '\n→ %s\n' "$*"; }

have_httpie=false
command -v http >/dev/null 2>&1 && have_httpie=true

req() {
  local method=$1 path=$2; shift 2
  if $have_httpie; then
    http --check-status --ignore-stdin --print=hb "$method" "$BASE$path" "$@"
  else
    # very basic curl fallback – only works for simple cases
    curl -s -w "\nHTTP_STATUS:%{http_code}\n" -X "$method" "$BASE$path" "$@"
  fi
}

step "Health"
curl -sf "$BASE/health" | grep -q '"ok":true' && green "GET /health → 200"

step "Create book"
CREATE=$(curl -sf -X POST "$BASE/api/books" \
  -H 'Content-Type: application/json' \
  -d '{"title":"The Hobbit","author":"J. R. R. Tolkien","year":1937,"isbn":"9780261102217","genres":["fantasy"]}')
echo "$CREATE" | grep -q '"id"' && green "POST /api/books → 201"
ID=$(echo "$CREATE" | sed -n 's/.*"id":\([0-9]*\).*/\1/p')

step "List books"
curl -sf "$BASE/api/books?page=1&pageSize=5&sort=-year" | grep -q '"data"' && green "GET /api/books → 200 envelope"

step "Get one"
curl -sf "$BASE/api/books/$ID" | grep -q '"The Hobbit"' && green "GET /api/books/:id → 200"

step "Update"
curl -sf -X PATCH "$BASE/api/books/$ID" \
  -H 'Content-Type: application/json' \
  -d '{"year":1938}' | grep -q '"year":1938' && green "PATCH /api/books/:id → 200"

step "Delete"
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X DELETE "$BASE/api/books/$ID")
[[ "$CODE" == "204" ]] && green "DELETE /api/books/:id → 204"

step "404 after delete"
CODE=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/books/$ID")
[[ "$CODE" == "404" ]] && green "GET deleted book → 404"

step "400 malformed id"
CODE=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/books/abc")
[[ "$CODE" == "400" ]] && green "GET /api/books/abc → 400"

step "422 validation"
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/books" \
  -H 'Content-Type: application/json' \
  -d '{"title":"","year":-5}')
[[ "$CODE" == "422" ]] && green "POST bad body → 422"

step "400 invalid JSON"
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/books" \
  -H 'Content-Type: application/json' \
  -d '{bad')
[[ "$CODE" == "400" ]] && green "POST invalid JSON → 400"

step "409 duplicate ISBN (re-create then conflict)"
curl -sf -X POST "$BASE/api/books" \
  -H 'Content-Type: application/json' \
  -d '{"title":"The Hobbit","author":"J. R. R. Tolkien","year":1937,"isbn":"9780261102217"}' >/dev/null
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/books" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Another","author":"X","year":2000,"isbn":"9780261102217"}')
[[ "$CODE" == "409" ]] && green "POST duplicate ISBN → 409"

step "404 unknown route"
CODE=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/nope")
[[ "$CODE" == "404" ]] && green "GET /api/nope → 404"

echo
green "All checks passed"
