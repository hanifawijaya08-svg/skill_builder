// Cross-platform E2E runner. Build first (`npm run build`).
// Starts Next.js on an empty local store, runs tests/e2e/flow.mjs, then cleans up.
import { spawn } from "node:child_process";
import { mkdirSync, openSync, closeSync, rmSync } from "node:fs";
import path from "node:path";

const PORT = "3100";
const BASE = `http://127.0.0.1:${PORT}`;
const RESULTS_DIR = "test-results";

rmSync(".data", { recursive: true, force: true });
rmSync(RESULTS_DIR, { recursive: true, force: true });
mkdirSync(RESULTS_DIR, { recursive: true });

const logFd = openSync(path.join(RESULTS_DIR, "server.log"), "w");
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", PORT], {
  env: { ...process.env, DATA_BACKEND: "local" },
  stdio: ["ignore", logFd, logFd],
});

let exitCode = 1;
try {
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${BASE}/api/skills`);
      if (res.ok) {
        ready = true;
        break;
      }
    } catch {
      // Wait for server startup.
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  if (!ready) throw new Error(`Server did not become ready at ${BASE} within 60s. See ${RESULTS_DIR}/server.log.`);

  exitCode = await new Promise((resolve) => {
    const child = spawn(process.execPath, ["tests/e2e/flow.mjs"], {
      stdio: "inherit",
      env: { ...process.env, NO_PROXY: "127.0.0.1", BASE, SHOTS: RESULTS_DIR },
    });
    child.on("close", (code) => resolve(code ?? 1));
    child.on("error", () => resolve(1));
  });
} finally {
  if (!server.killed) server.kill("SIGTERM");
  closeSync(logFd);
  rmSync(".data", { recursive: true, force: true });
}

process.exitCode = exitCode;
