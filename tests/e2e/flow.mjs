// Run with the app already started on BASE (DATA_BACKEND=local, empty .data). Uses playwright-core + Chromium.
import { existsSync, readFileSync } from "node:fs";
import { unzipSync, strFromU8 } from "fflate";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://127.0.0.1:3100";
const SHOTS = process.env.SHOTS ?? "test-results";
const results = [];
const check = (name, ok, extra = "") => results.push(`${ok ? "PASS" : "FAIL"} ${name}${extra ? ` (${extra})` : ""}`);

function findExecutable() {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    chromium.executablePath(),
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p));
}

const executablePath = findExecutable();
const browser = await chromium.launch(executablePath ? { executablePath } : {});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && !m.text().includes("Failed to load resource") && errors.push(m.text()));
page.on("dialog", (d) => d.accept());
const btn = (name) => page.getByRole("button", { name, exact: true });
const link = (name) => page.getByRole("link", { name, exact: true });
const saved = () => page.getByText("Saved", { exact: true }).waitFor();
const shot = (name) => page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });

try {
  await page.goto(`${BASE}/dashboard`);
  await link("Create First Skill").click();
  await page.getByLabel("Skill Display Name (optional)").fill("Modern Frontend Designer");
  await btn("Continue to Skill Details").click();
  await page.waitForURL("**/skills/new/details");
  await page.getByText("Metadata Preview").waitFor();
  check("slug follows the name", (await page.getByLabel("Skill Slug").inputValue()) === "modern-frontend-designer", await page.getByLabel("Skill Slug").inputValue());
  await btn("Continue to Design DNA").click();
  check("empty description is refused and focused", await page.evaluate(() => document.activeElement?.getAttribute("name") === "description"));
  const before = await (await page.request.get(`${BASE}/api/skills`)).json();
  check("no project exists before confirmation", before.skills.length === 0);
  await page.getByLabel("Description").fill("Applies design tokens. Use when building Next.js interfaces.");
  await page.getByLabel("Category").selectOption("design-system-tokens");
  await btn("Continue to Design DNA").click();
  await page.waitForURL("**/design");
  const id = page.url().split("/").at(-2);
  await shot("design-library");
  await btn("Apply & Continue to Rules").click();
  await page.waitForURL("**/rules");

  await page.getByRole("tab", { name: "Core Principles & Stack" }).focus();
  await page.keyboard.press("ArrowRight");
  check("tabs work with arrow keys", (await page.getByRole("tab", { name: "Components & Layout" }).getAttribute("aria-selected")) === "true");
  await page.getByLabel("Add your own rule").fill("Prefer server components.");
  await btn("Add").click();
  await saved();
  await shot("rules");
  await btn("Generate Skill Instructions").click();
  await page.waitForURL("**/instructions");
  const area = page.getByLabel("Edit SKILL.md");
  await area.fill(`${await area.inputValue()}\nAlways use pnpm.\n`);
  await saved();
  await shot("editor");
  await page.reload();
  check("edit survives a reload", (await page.getByLabel("Edit SKILL.md").inputValue()).includes("Always use pnpm."));

  const editedText = await page.getByLabel("Edit SKILL.md").inputValue();
  await page.getByLabel("Edit SKILL.md").fill(editedText.replace("## Workflow", "## My workflow"));
  await saved();
  await page.goto(`${BASE}/skills/${id}/rules`);
  await btn("Generate Skill Instructions").click();
  const diffDialog = page.locator("dialog[open]");
  await diffDialog.waitFor();
  const diffText = await diffDialog.innerText();
  const hasDiff = diffText.includes("## My workflow") && diffText.includes("## Workflow");
  await shot("regenerate-diff");
  await diffDialog.getByRole("button", { name: "Cancel", exact: true }).click();
  const closedAfterCancel = !(await diffDialog.isVisible());
  await btn("Generate Skill Instructions").click();
  await diffDialog.waitFor();
  await diffDialog.getByRole("button", { name: "Replace & Regenerate", exact: true }).click();
  await page.waitForURL("**/instructions");
  const afterRegen = await page.getByLabel("Edit SKILL.md").inputValue();
  check(
    "regenerate dialog shows diff and preserves custom instructions",
    hasDiff && closedAfterCancel && afterRegen.includes("## Workflow") && afterRegen.includes("Always use pnpm."),
  );

  const good = await page.getByLabel("Edit SKILL.md").inputValue();
  await page.getByLabel("Edit SKILL.md").fill(good.replace(/^description: .*$/m, 'description: ""') + "\n<script>window.pwned = 1</script>\n");
  await saved();
  check("markdown preview does not run scripts", await page.evaluate(() => window.pwned === undefined));
  await btn("Continue to Validation").click();
  await page.getByText("Export is blocked.").waitFor();
  check("export button locked on errors", await btn("Continue to Export").isDisabled());
  const rev = (await (await page.request.get(`${BASE}/api/skills/${id}`)).json()).project.revision;
  const refused = await page.request.post(`${BASE}/api/skills/${id}/export`, { data: { expectedRevision: rev } });
  check("API refuses export on errors", refused.status() === 409);
  await shot("validation-blocked");
  await link("Open in Editor").first().click();
  await page.getByLabel("Edit SKILL.md").fill(good);
  await saved();
  await btn("Continue to Validation").click();
  await page.getByText("18 of 18 checks passed").waitFor();
  check("fixed package passes 18/18", true);
  await link("Continue to Export").click();
  check("no size or hash before generation", (await page.getByText("SHA-256").count()) === 0);
  await page.getByRole("checkbox").check();
  await btn("Generate Package").click();
  await page.getByText("SHA-256").waitFor();
  await shot("export");
  const [download] = await Promise.all([page.waitForEvent("download"), link("Download Skill ZIP").click()]);
  const zip = unzipSync(readFileSync(await download.path()));
  check("ZIP holds the four files and the custom text", Object.keys(zip).length === 4 && strFromU8(zip["SKILL.md"]).includes("Always use pnpm."), download.suggestedFilename());

  await page.goto(`${BASE}/design-dna`);
  await link("Duplicate & Customize").click();
  await page.getByLabel("DNA Name").fill("Pale Text");
  await page.getByLabel("Primary text", { exact: true }).fill("#BBBBBB");
  await page.getByText("text pair(s) below 4.5:1").waitFor();
  await shot("dna-editor");
  await btn("Save Design DNA").click();
  await page.waitForURL("**/design-dna?selected=*");
  await btn("Custom (1)").waitFor();
  check("custom DNA listed", true);
  await page.goto(`${BASE}/skills/${id}/design`);
  await page.getByRole("radio", { name: "Pale Text" }).check();
  await btn("Apply & Continue to Rules").click();
  await page.waitForURL("**/rules");
  await page.goto(`${BASE}/skills/${id}/validate`);
  await page.getByText("export is locked").waitFor();
  check("changed settings lock export until regenerated", await btn("Continue to Export").isDisabled());
  await btn("Regenerate and revalidate").click();
  await page.getByText("0 error(s), 1 warning(s)").waitFor();
  await link("Continue to Export").waitFor({ timeout: 8000 });
  check("low contrast is a warning, export stays open", true);

  await page.goto(`${BASE}/skills`);
  await page.getByLabel("Search by name, description or tag").fill("zzz");
  await page.getByText("No matching skills").waitFor();
  check("search is kept in the URL", page.url().includes("q=zzz"));
  await btn("Clear filters").click();

  const cross = await page.request.post(`${BASE}/api/skills`, { data: {}, headers: { origin: "https://evil.example" } });
  const plain = await page.request.post(`${BASE}/api/skills`, { data: "x=1", headers: { "content-type": "text/plain" } });
  const traversal = await page.request.put(`${BASE}/api/skills/${id}/files/..%2F..%2Fpackage.json`, { data: { content: "x", expectedRevision: 1 } });
  check("cross-site, non-JSON and traversal writes refused", cross.status() === 403 && plain.status() === 415 && traversal.status() >= 400, `${cross.status()} ${plain.status()} ${traversal.status()}`);

  const paths = ["/dashboard", "/skills", "/skills/new", "/skills/new/details", "/design-dna", "/design-dna/new", "/validation", ...["details", "design", "rules", "instructions", "validate", "export"].map((s) => `/skills/${id}/${s}`)];
  const overflow = [];
  for (const width of [320, 375, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of paths) {
      await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (extra > 0) overflow.push(`${path}@${width}:+${extra}`);
      if (width === 375 && /dashboard|skills$|rules|validate/.test(path)) await shot(`m-${path.split("/").at(-1)}`);
      if (width === 1280 && /dashboard|skills$|details$/.test(path)) await shot(path.replaceAll("/", "_").slice(1).replace(id, "id"));
    }
  }
  check("no horizontal overflow at 320-1440px", overflow.length === 0, overflow.join(" "));

  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(`${BASE}/dashboard`);
  await page.keyboard.press("Tab");
  check("first Tab reaches the skip link", await page.evaluate(() => document.activeElement?.textContent?.trim() === "Skip to content"));
  await page.evaluate(() => document.activeElement?.blur());
  await btn("Menu").click();
  const trapped = [];
  for (let i = 0; i < 8; i++) { await page.keyboard.press("Tab"); trapped.push(await page.evaluate(() => !!document.activeElement?.closest("dialog") || document.activeElement === document.body)); }
  await page.keyboard.press("Escape");
  check("menu keeps focus inside and closes on Escape", trapped.every(Boolean) && !(await page.locator("dialog").isVisible()));
} catch (e) {
  check("run completed", false, e.message.split("\n").slice(0, 4).join(" | "));
  await shot("failure");
}
check("no browser errors", errors.length === 0, errors.slice(0, 3).join(" | "));
console.log(results.join("\n"));
if (results.some((r) => r.startsWith("FAIL "))) process.exitCode = 1;
await browser.close();
