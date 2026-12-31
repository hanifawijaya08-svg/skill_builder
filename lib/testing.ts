import type { RuleKey } from "./rules";
import type { Rules, SkillConfig, TestingCiGate, TestingConfig, TestingProfileId, TestingSecurityCheck } from "./types";

export const isTestingConfig = (c: Pick<SkillConfig, "project"> | undefined): boolean =>
  c?.project?.builderType === "testing";

export const TESTING_PROFILES: {
  id: TestingProfileId;
  label: string;
  summary: string;
  config: TestingConfig;
}[] = [
  {
    id: "fullstack-web",
    label: "Full-Stack Web (Next.js + Supabase)",
    summary: "Balanced pyramid with Vitest, Playwright E2E, live DB/RLS checks, and full release gates.",
    config: {
      profile: "fullstack-web",
      unitFramework: "vitest",
      e2eFramework: "playwright",
      apiTool: "supabase-live",
      strictness: "balanced",
      coverageTarget: 80,
      pyramid: { unitPct: 60, integrationPct: 25, e2ePct: 15 },
      mockingPolicy: "mock-external-only",
      dataIsolation: "isolated-cleanup",
      antiFlaky: true,
      requireRealRun: true,
      securityChecks: ["auth-rls", "input-validation", "xss-csrf", "secret-hygiene"],
      ciGate: ["typecheck", "lint", "unit", "e2e", "build"],
    },
  },
  {
    id: "api-backend",
    label: "Backend / API Service",
    summary: "Focuses on API contract tests, error status codes, validation boundaries, and zero leaked data.",
    config: {
      profile: "api-backend",
      unitFramework: "pytest",
      e2eFramework: "none",
      apiTool: "httpx-pytest",
      strictness: "strict",
      coverageTarget: 85,
      pyramid: { unitPct: 55, integrationPct: 45, e2ePct: 0 },
      mockingPolicy: "minimal-boundaries",
      dataIsolation: "transactional-rollback",
      antiFlaky: true,
      requireRealRun: true,
      securityChecks: ["auth-rls", "input-validation", "secret-hygiene"],
      ciGate: ["typecheck", "lint", "unit", "build"],
    },
  },
  {
    id: "lightweight",
    label: "Lightweight & Fast",
    summary: "Quick unit coverage plus one critical user flow for small projects and prototypes.",
    config: {
      profile: "lightweight",
      unitFramework: "vitest",
      e2eFramework: "playwright",
      apiTool: "none",
      strictness: "light",
      coverageTarget: 60,
      pyramid: { unitPct: 75, integrationPct: 15, e2ePct: 10 },
      mockingPolicy: "strict-isolation",
      dataIsolation: "ephemeral-seed",
      antiFlaky: true,
      requireRealRun: true,
      securityChecks: ["input-validation", "secret-hygiene"],
      ciGate: ["typecheck", "unit"],
    },
  },
];

export function defaultTestingConfig(profile: TestingProfileId = "fullstack-web"): TestingConfig {
  const found = TESTING_PROFILES.find((p) => p.id === profile) ?? TESTING_PROFILES[0];
  return structuredClone(found.config);
}

export function applyStrictnessPreset(current: TestingConfig, strictness: TestingConfig["strictness"]): TestingConfig {
  if (strictness === "light") {
    return {
      ...current,
      strictness,
      coverageTarget: 60,
      mockingPolicy: "strict-isolation",
      ciGate: current.e2eFramework === "none" ? ["typecheck", "unit"] : ["typecheck", "unit"],
    };
  }
  if (strictness === "strict") {
    const ciGate: TestingCiGate[] =
      current.e2eFramework === "none"
        ? ["typecheck", "lint", "unit", "build"]
        : ["typecheck", "lint", "unit", "e2e", "build"];
    return {
      ...current,
      strictness,
      coverageTarget: 90,
      mockingPolicy: "minimal-boundaries",
      ciGate,
      antiFlaky: true,
      requireRealRun: true,
    };
  }
  const ciGate: TestingCiGate[] =
    current.e2eFramework === "none"
      ? ["typecheck", "lint", "unit", "build"]
      : ["typecheck", "lint", "unit", "e2e", "build"];
  return {
    ...current,
    strictness: "balanced",
    coverageTarget: 80,
    mockingPolicy: "mock-external-only",
    ciGate,
  };
}

export const SECURITY_CHECK_LABELS: Record<TestingSecurityCheck, string> = {
  "auth-rls": "Auth & RLS isolation (401/403)",
  "input-validation": "Invalid, empty & boundary inputs",
  "xss-csrf": "XSS, CSRF & unsafe path rejection",
  "secret-hygiene": "Zero real secrets or keys in tests",
};

export const CI_GATE_LABELS: Record<TestingCiGate, string> = {
  typecheck: "Typecheck",
  lint: "Lint",
  unit: "Unit & Integration",
  e2e: "E2E Browser",
  build: "Production Build",
};

export const UNIT_FRAMEWORK_LABELS: Record<TestingConfig["unitFramework"], string> = {
  vitest: "Vitest",
  jest: "Jest",
  pytest: "Pytest",
  "go-test": "Go test",
};

export const E2E_FRAMEWORK_LABELS: Record<TestingConfig["e2eFramework"], string> = {
  playwright: "Playwright",
  cypress: "Cypress",
  none: "None (skip browser E2E)",
};

export const API_TOOL_LABELS: Record<TestingConfig["apiTool"], string> = {
  "fetch-supertest": "Fetch / Supertest",
  "httpx-pytest": "httpx + Pytest",
  "supabase-live": "Supabase Live + RLS",
  none: "None",
};

export const MOCKING_LABELS: Record<TestingConfig["mockingPolicy"], string> = {
  "minimal-boundaries": "Minimal — mock external network only",
  "mock-external-only": "Balanced — mock third-party APIs",
  "strict-isolation": "Strict — isolate units with fakes",
};

export const ISOLATION_LABELS: Record<TestingConfig["dataIsolation"], string> = {
  "isolated-cleanup": "Isolated records + finally cleanup",
  "transactional-rollback": "Transactional rollback per test",
  "ephemeral-seed": "Ephemeral in-memory seed",
};

type Option = { text: string; on: boolean };
const on = (text: string): Option => ({ text, on: true });
const off = (text: string): Option => ({ text, on: false });

export const TESTING_RULE_CATALOG: Record<RuleKey, Option[]> = {
  stack: [
    on("Vitest for fast unit and integration tests"),
    on("Playwright for critical end-to-end browser flows"),
    off("Jest with Testing Library"),
    off("Pytest with httpx for Python APIs"),
    off("Go testing package with table-driven tests"),
    off("Supabase live smoke test with anon RLS checks"),
  ],
  guardrails: [
    on("Structure every test clearly with Arrange-Act-Assert"),
    on("Test both happy paths and failure or boundary cases"),
    on("Never claim a test passed without actually executing it"),
    on("Keep assertions specific to observable behavior, not implementation details"),
    off("Add a regression test for every bug fix"),
    off("Keep unit tests free of external network calls"),
  ],
  components: [
    on("Avoid hard-coded sleep() calls; use deterministic waits and assertions to prevent flaky tests"),
    on("Use accessible selectors (getByRole, getByLabel) instead of fragile CSS classes"),
    on("Isolate test data and always run cleanup in finally blocks"),
    on("Cover empty, loading, error, and invalid input states"),
    off("Check responsive layouts at 320px through 1440px without overflow"),
    off("Capture screenshots only on failure for easier debugging"),
  ],
  workflow: [
    on("Read the test strategy, patterns, and security references before writing tests"),
    on("List happy paths, edge cases, error paths, and security checks"),
    on("Implement isolated tests with deterministic assertions and cleanup"),
    on("Run the real test suite and report exact pass/fail counts and limitations"),
    off("Inspect failed logs before retrying or changing code"),
  ],
  accessibility: [
    on("Verify authentication and authorization reject unauthenticated (401) and forbidden (403) requests"),
    on("Verify database security isolation (such as anon RLS blocking reads and writes)"),
    on("Test empty, malformed, oversized, and XSS/path-traversal inputs are safely rejected"),
    on("Ensure zero real API keys, tokens, or personal credentials appear in test files"),
    on("Require passing typecheck, lint, tests, and production build before release"),
  ],
};

const defaults = (key: RuleKey) => TESTING_RULE_CATALOG[key].filter((o) => o.on).map((o) => o.text);

export function defaultTestingRules(): Rules {
  return {
    stack: defaults("stack"),
    guardrails: defaults("guardrails"),
    components: defaults("components"),
    workflow: defaults("workflow"),
    accessibility: { level: "WCAG 2.2 AA", rules: defaults("accessibility") },
  };
}

export function testingCodeSample(cfg: TestingConfig): { filename: string; code: string } {
  const cleanupLine =
    cfg.dataIsolation === "transactional-rollback"
      ? "rollbackTransaction();"
      : cfg.dataIsolation === "ephemeral-seed"
        ? "resetSeed();"
        : "await cleanupTestRecords();";

  if (cfg.unitFramework === "pytest") {
    return {
      filename: "tests/test_items.py",
      code: [
        "def test_rejects_unauthorized_delete(client):",
        "    # Arrange: no auth token",
        "    try:",
        "        # Act",
        '        res = client.delete("/api/items/123")',
        "        # Assert",
        "        assert res.status_code == 401",
        "    finally:",
        "        cleanup_test_records()",
      ].join("\n"),
    };
  }
  if (cfg.unitFramework === "go-test") {
    return {
      filename: "items_test.go",
      code: [
        "func TestDeleteRequiresAuth(t *testing.T) {",
        "    defer cleanupTestRecords()",
        "    // Arrange -> Act -> Assert",
        '    res := callDelete("/api/items/123", "")',
        "    if res.StatusCode != 401 {",
        '        t.Fatalf("want 401, got %d", res.StatusCode)',
        "    }",
        "}",
      ].join("\n"),
    };
  }
  const importLine =
    cfg.unitFramework === "jest"
      ? 'import { describe, expect, it } from "@jest/globals";'
      : 'import { describe, expect, it } from "vitest";';
  const e2eHint =
    cfg.e2eFramework === "playwright"
      ? '\n// E2E: await page.getByRole("button", { name: "Delete" }).click();'
      : cfg.e2eFramework === "cypress"
        ? '\n// E2E: cy.findByRole("button", { name: "Delete" }).click();'
        : "";
  return {
    filename: "tests/items.test.ts",
    code: [
      importLine,
      "",
      'describe("delete item", () => {',
      '  it("rejects unauthenticated requests (401)", async () => {',
      "    try {",
      "      // Arrange & Act",
      '      const res = await fetch("/api/items/123", { method: "DELETE" });',
      "      // Assert",
      "      expect(res.status).toBe(401);",
      "    } finally {",
      `      ${cleanupLine}`,
      "    }",
      "  });",
      `});${e2eHint}`,
    ].join("\n"),
  };
}
