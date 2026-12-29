#!/usr/bin/env bash
# Build first (npm run build). Starts the app on an empty local store, runs the browser flow, stops the app.
set -e
rm -rf .data test-results && mkdir -p test-results
DATA_BACKEND=local node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3100 > test-results/server.log 2>&1 &
trap 'kill $! 2>/dev/null || true; rm -rf .data' EXIT
for i in $(seq 1 60); do curl -sf --noproxy '*' http://127.0.0.1:3100/api/skills >/dev/null && break; read -t 1 <> <(:) || true; done
NO_PROXY=127.0.0.1 node tests/e2e/flow.mjs
