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

  // M2a: Visual Builder Workspace & Live Preview
  await page.goto(`${BASE}/skills/${id}/visual`);
  await page.getByLabel("Live preview").waitFor();
  await btn("Mobile").click();
  await btn("Dark").click();
  await btn("Auth UI").click();
  await btn("Hover").click();
  check(
    "visual workspace live preview switches viewport, theme, view and state",
    (await btn("Mobile").getAttribute("aria-pressed")) === "true" &&
      (await btn("Dark").getAttribute("aria-pressed")) === "true" &&
      (await btn("Auth UI").getAttribute("aria-pressed")) === "true" &&
      (await btn("Hover").getAttribute("aria-pressed")) === "true",
  );
  await shot("visual-workspace");

  // Auto-Fix Contrast (HSL binary search) & Dual Light/Dark color tokens
  await btn("Dark Palette").click();
  await btn("Enable & Generate Dark Palette").click();
  await page.getByText("WCAG AA passing").first().waitFor();
  const darkPreviewSynced = (await page.getByRole("group", { name: "Preview theme" }).getByRole("button", { name: "Dark", exact: true }).getAttribute("aria-pressed")) === "true";
  await btn("Light Palette").click();
  await page.getByRole("button", { name: "Auto-Fix Contrast", exact: true }).waitFor();
  await btn("Auto-Fix Contrast").click();
  await page.getByText("WCAG AA passing").first().waitFor();
  await saved();
  check("dual Light/Dark palette generator and 1-click Auto-Fix Contrast pass WCAG AA", darkPreviewSynced);

  // M2b: Interactive Layout, Components & Responsive designers + persistence + enriched generation
  await page.getByRole("tab", { name: "Layout", exact: true }).click();
  await btn("Desktop").click();
  await page.getByRole("group", { name: "Layout and navbar presets" }).getByRole("button", { name: /Full-Height Left Sidebar/i }).click();
  const fullSidebarVisible = await page.getByRole("complementary", { name: "Preview left sidebar" }).isVisible();
  await page.getByRole("group", { name: "Layout and navbar presets" }).getByRole("button", { name: /Collapsible Icon Rail/i }).click();
  await page.getByRole("button", { name: "Collapse sidebar", exact: true }).click();
  const railCollapsedOk = await page.getByRole("button", { name: "Expand sidebar", exact: true }).isVisible();
  await page.getByLabel("Layout template").selectOption("top-nav");
  await page.getByLabel("Grid columns").selectOption("8");
  await saved();
  const previewText = await page.getByLabel("Live preview").innerText();
  const layoutPreviewOk = fullSidebarVisible && railCollapsedOk && previewText.includes("TOP-NAV") && previewText.includes("Grid 8 cols");

  await page.getByRole("tab", { name: "Components", exact: true }).click();
  await page.getByLabel("Button variant").selectOption("outline");
  await page.getByLabel("Loading indicator").selectOption("skeleton");
  await saved();
  await btn("Loading").click();
  const skeletonVisible = await page.locator('[data-loading-style="skeleton"]').first().isVisible();

  await page.getByRole("tab", { name: "Responsive", exact: true }).click();
  await page.getByLabel("Mobile max (px)").fill("600");
  await page.getByLabel("Hide secondary panels on mobile").check();
  await saved();

  await page.getByRole("tab", { name: "Auth UI", exact: true }).click();
  await page.getByLabel("Auth template").selectOption("split-screen");
  await page.getByLabel("Card width (px)").fill("460");
  await page.getByLabel("Show password visibility toggle").uncheck();
  await saved();

  // M3a: Motion & Animation (UI-18) + Embedded Content & Sandbox Policy (UI-19)
  await page.getByRole("tab", { name: "Motion", exact: true }).click();
  await page.getByLabel("Motion preset").selectOption("snappy");
  await page.getByLabel("Page transition").selectOption("slide-up");
  await saved();
  await btn("Replay Motion").click();
  await btn("Simulate reduced-motion").click();
  const reducedPressed = (await btn("Simulate reduced-motion").getAttribute("aria-pressed")) === "true";

  await page.getByRole("tab", { name: "Embeds", exact: true }).click();
  await page.getByLabel("Content type").selectOption("dashboard");
  await page.getByLabel("Add allowed origin (https://...)").fill("http://evil.com");
  await btn("Add origin").click();
  const originRejected = await page.getByText(/strict https:\/\//i).isVisible();
  await page.getByLabel("Add allowed origin (https://...)").fill("https://charts.example.com");
  await btn("Add origin").click();
  await page.getByLabel("Fallback content").fill("Open analytics report directly.");
  await saved();
  await btn("Simulate fallback").click();
  const fallbackShown = await page.getByLabel("Live preview").getByText("Open analytics report directly.").isVisible();

  await page.reload();
  await page.getByRole("tab", { name: "Responsive", exact: true }).click();
  const mobileMaxVal = await page.getByLabel("Mobile max (px)").inputValue();
  const hideSecChecked = await page.getByLabel("Hide secondary panels on mobile").isChecked();

  await page.getByRole("tab", { name: "Auth UI", exact: true }).click();
  const authTemplateVal = await page.getByLabel("Auth template").inputValue();
  const authWidthVal = await page.getByLabel("Card width (px)").inputValue();
  const authPwToggle = await page.getByLabel("Show password visibility toggle").isChecked();

  await page.getByRole("tab", { name: "Motion", exact: true }).click();
  const motionPresetVal = await page.getByLabel("Motion preset").inputValue();
  const motionPageVal = await page.getByLabel("Page transition").inputValue();

  await page.getByRole("tab", { name: "Embeds", exact: true }).click();
  const embedTypeVal = await page.getByLabel("Content type").inputValue();
  const embedFallbackVal = await page.getByLabel("Fallback content").inputValue();
  const embedOriginKept = await page.getByText("https://charts.example.com").first().isVisible();

  await page.goto(`${BASE}/skills/${id}/validate`);
  await btn("Regenerate and revalidate").click();
  await page.getByText("0 error(s)").waitFor();
  await page.goto(`${BASE}/skills/${id}/instructions?file=references%2Fcomponents.md`);
  await page.getByLabel("Edit references/components.md").waitFor();
  const cmpMd = await page.getByLabel("Edit references/components.md").inputValue();
  check(
    "M2b+M2c+M3a visual, motion and embeds designers persist, preview and generate",
    layoutPreviewOk &&
      skeletonVisible &&
      reducedPressed &&
      originRejected &&
      fallbackShown &&
      mobileMaxVal === "600" &&
      hideSecChecked &&
      authTemplateVal === "split-screen" &&
      authWidthVal === "460" &&
      !authPwToggle &&
      motionPresetVal === "snappy" &&
      motionPageVal === "slide-up" &&
      embedTypeVal === "dashboard" &&
      embedFallbackVal === "Open analytics report directly." &&
      embedOriginKept &&
      cmpMd.includes("## Layout") &&
      cmpMd.includes("## Component Styling & States") &&
      cmpMd.includes("## Responsive Breakpoints") &&
      cmpMd.includes("## Authentication UI") &&
      cmpMd.includes("- Template: split-screen") &&
      cmpMd.includes("- Card width: 460px") &&
      cmpMd.includes("- Password visibility toggle: hidden") &&
      cmpMd.includes("## Motion & Animation") &&
      cmpMd.includes("## Embedded Content & Sandbox Policy") &&
      cmpMd.includes("https://charts.example.com") &&
      cmpMd.includes("Open analytics report directly."),
  );

  // M2a: Version History checkpoint & restore (with automatic Pre-restore backup)
  await page.goto(`${BASE}/skills/${id}/versions`);
  await page.getByLabel("Checkpoint label (optional)").fill("Before font tweak");
  await btn("Save Checkpoint").click();
  await page.getByText("Before font tweak").first().waitFor();
  await page.goto(`${BASE}/skills/${id}/visual`);
  await page.getByRole("group", { name: "Curated font pairings" }).getByRole("button", { name: /Enterprise/i }).click();
  await saved();
  const pairingSelected = (await page.getByLabel("Interface font").inputValue()) === "IBM Plex Sans" &&
    (await page.getByLabel("Mono font").inputValue()) === "IBM Plex Mono";
  const staleBannerVisible = await page.getByRole("button", { name: "Regenerate instructions now", exact: true }).isVisible();
  await page.goto(`${BASE}/skills/${id}/versions`);
  await page.getByRole("button", { name: /Preview changes for Before font tweak/i }).first().click();
  const snapPreviewOk = await page.getByRole("region", { name: "Snapshot comparison preview" }).isVisible();
  await btn("Close Preview").click();
  await page.getByRole("button", { name: "Restore Before font tweak" }).first().click();
  await page.getByText("Pre-restore").first().waitFor();
  await shot("versions");
  check("version history previews diff, font pairing updates live, stale banner shows and restores backup", snapPreviewOk && staleBannerVisible && pairingSelected);

  // M2a: Individual file, Design Tokens & Multi-Platform Combined Markdown export
  await page.goto(`${BASE}/skills/${id}/export`);
  const [tokenDl] = await Promise.all([page.waitForEvent("download"), btn("Export Tokens JSON").click()]);
  await page.getByRole("group", { name: "Export target platform" }).getByRole("button", { name: /ChatGPT/i }).click();
  const [mdDl] = await Promise.all([page.waitForEvent("download"), btn("Download Combined .md").click()]);
  const mdText = readFileSync(await mdDl.path(), "utf8");
  check(
    "export page downloads tokens JSON, per-file downloads and ChatGPT Combined Markdown",
    tokenDl.suggestedFilename().endsWith("-tokens.json") &&
      (await btn("Download").count()) === 4 &&
      mdDl.suggestedFilename().endsWith("-chatgpt.md") &&
      mdText.includes("ChatGPT Combined Skill") &&
      !mdText.includes("<!-- generated:start -->"),
    mdDl.suggestedFilename(),
  );

  // M2a: Duplicate & Archive / Restore in My Skills
  await page.goto(`${BASE}/skills`);
  await page.getByRole("button", { name: "Duplicate Modern Frontend Designer" }).first().click();
  await page.getByText("Modern Frontend Designer (Copy)").first().waitFor();
  await page.getByRole("button", { name: "Archive Modern Frontend Designer (Copy)" }).first().click();
  await page.getByRole("button", { name: "Archive Modern Frontend Designer (Copy)" }).first().waitFor({ state: "detached" });
  await page.getByLabel("Status").selectOption("archived");
  await page.getByText("Modern Frontend Designer (Copy)").first().waitFor();
  await page.getByRole("button", { name: "Restore Modern Frontend Designer (Copy)" }).first().click();
  await page.getByLabel("Status").selectOption("all");
  await page.getByText("Modern Frontend Designer (Copy)").first().waitFor();
  check("duplicate, archive and restore work in My Skills", true);

  // M3b: Template Library (/templates)
  await page.goto(`${BASE}/templates`);
  await page.getByLabel("Search templates").fill("Developer Console");
  await btn("Preview Details").click();
  const tplPreviewOk = await page.getByText("Template preview").isVisible();
  await page.getByRole("button", { name: "Use template Developer Console Dark" }).click();
  await page.waitForURL("**/skills/*/visual");
  await page.getByLabel("Live preview").waitFor();
  check("template library previews, searches and creates a project in Visual Workspace", tplPreviewOk);

  // M3b: Safe Skill Import (/skills/import)
  await page.goto(`${BASE}/skills/import`);
  await page.getByLabel("SKILL.md content").fill(
    '---\nname: imported-e2e-skill\ndescription: Checks UI focus and spacing. Use for reviews.\nmetadata:\n  version: "1.0.0"\n---\n\nAlways verify focus order.\n',
  );
  await btn("Import Skill").click();
  await page.waitForURL("**/skills/*/instructions");
  await page.getByLabel("Edit SKILL.md").waitFor();
  const importedText = await page.getByLabel("Edit SKILL.md").inputValue();
  check("import skill parses frontmatter and preserves custom instructions", importedText.includes("Always verify focus order."));

  // M4a: AI Provider Settings (/settings/ai) & AI Skill Generator (/skills/[id]/ai)
  await page.goto(`${BASE}/settings/ai`);
  await page.getByRole("heading", { name: "Built-in Heuristic", exact: true }).waitFor();
  await page.getByRole("group", { name: "AI providers" }).getByRole("button", { name: /Google Gemini/i }).click();
  const geminiVaultLink = page.getByRole("link", { name: "Get API Key ↗" });
  const geminiBannerLink = page.getByRole("link", { name: "Get Google Gemini API Key ↗" });
  const geminiHrefOk =
    (await geminiVaultLink.getAttribute("href")) === "https://aistudio.google.com/apikey" &&
    (await geminiVaultLink.getAttribute("target")) === "_blank" &&
    (await geminiVaultLink.getAttribute("rel"))?.includes("noopener") &&
    (await geminiVaultLink.getAttribute("rel"))?.includes("noreferrer") &&
    (await geminiBannerLink.getAttribute("href")) === "https://aistudio.google.com/apikey";

  await page.getByLabel("API key for Google Gemini").fill("AIzaSyTestKey1234567890");
  await btn("Save Encrypted Key").click();
  await page.getByText("AIza••••7890").first().waitFor();
  const keyNotLeaked = !(await page.content()).includes("AIzaSyTestKey1234567890");
  await btn("Remove Saved Key").click();
  await page.getByText(/Removed saved API key/i).waitFor();

  await page.getByRole("group", { name: "AI providers" }).getByRole("button", { name: /Groq/i }).click();
  const groqHrefOk = (await page.getByRole("link", { name: "Get API Key ↗" }).getAttribute("href")) === "https://console.groq.com/keys";

  await page.getByRole("group", { name: "AI providers" }).getByRole("button", { name: /Built-in Heuristic/i }).click();
  const noBuiltinKeyLink = (await page.getByRole("link", { name: /Get .*API Key/i }).count()) === 0;
  const rateInput = page.getByLabel("Max requests per hour");
  await rateInput.fill("");
  const rateCleared = (await rateInput.inputValue()) === "";
  await rateInput.fill("45");
  await page.getByLabel("Default variants").selectOption("3");
  await btn("Save AI Settings").click();
  await page.getByText("Saved AI provider settings.").waitFor();
  await btn("Test Connection").click();
  await page.getByText("Built-in Heuristic engine is ready.").waitFor();
  const verifiedBadgeOk = await page.getByText(/Connection verified/i).first().isVisible();
  check(
    "AI provider settings vault, get-key links, clearable rate input, card selection and test connection work",
    keyNotLeaked && rateCleared && geminiHrefOk && groqHrefOk && noBuiltinKeyLink && verifiedBadgeOk,
  );

  await page.goto(`${BASE}/skills/${id}/ai`);
  const syncedVariants = await page.getByLabel("Variants to generate").inputValue();
  check("AI Studio syncs default variants from AI Settings", syncedVariants === "3", `variants=${syncedVariants}`);
  await btn("Dark Developer Console").click();
  await btn("Generate Proposals").click();
  await page.getByText("Proposals generated as pending review.").waitFor();
  await page.getByRole("region", { name: "AI change review" }).waitFor();
  await btn("Approve & Apply").click();
  await page.getByText(/Proposal applied with an automatic Pre-restore backup/i).waitFor();
  check("AI change review diffs, previews and applies proposal with Pre-restore backup", true);

  await page.getByLabel("Refine current skill").fill("Use warm editorial serif typography with comfortable spacing");
  await btn("Send Refinement").click();
  await page.getByText(/Refinement proposal created/i).waitFor();
  await page.getByRole("button", { name: "Reject Proposal", exact: true }).waitFor();
  await btn("Reject Proposal").click();
  await page.getByText(/Proposal rejected/i).waitFor();
  check("AI refinement chat creates pending proposal and supports reject", true);

  // Phase 2: Testing Skill Builder end-to-end flow + Testing templates
  await page.goto(`${BASE}/skills/new`);
  await page.getByText("Testing Skill Builder").click();
  await btn("Continue to Skill Details").click();
  await page.waitForURL("**/skills/new/details");
  await page.getByLabel("Skill Display Name").fill("Nextjs QA Guardian");
  await page.getByLabel("Description").fill("Guides Vitest, Playwright, and Supabase RLS checks. Use when adding or auditing automated tests.");
  await page.getByLabel("Category").selectOption("fullstack-qa");
  await btn("Continue to Test Strategy").click();
  await page.waitForURL("**/skills/*/testing");
  await page.getByLabel("Testing strategy preview").waitFor();
  await page.getByRole("group", { name: "Testing profiles" }).getByRole("button", { name: /Backend \/ API Service/i }).click();
  await page.getByLabel("Strictness preset").selectOption("strict");
  await saved();
  const testingPreviewText = await page.getByLabel("Testing strategy preview").innerText();
  await link("Continue to Rules").click();
  await page.waitForURL("**/skills/*/rules");
  await btn("Generate Skill Instructions").click();
  await page.waitForURL("**/skills/*/instructions");
  await page.getByRole("button", { name: "references/test-strategy.md", exact: true }).click();
  const strategyMd = await page.getByLabel("Edit references/test-strategy.md").inputValue();
  await btn("Continue to Validation").click();
  await page.waitForURL("**/skills/*/validate");
  await page.getByText("0 error(s)").waitFor();
  await link("Continue to Export").click();
  await page.waitForURL("**/skills/*/export");
  await page.getByRole("checkbox").check();
  await btn("Generate Package").click();
  await page.getByText(/Package ready/).waitFor();
  const [testingZipDl] = await Promise.all([page.waitForEvent("download"), link("Download Skill ZIP").click()]);
  const testingZipFiles = Object.keys(unzipSync(new Uint8Array(readFileSync(await testingZipDl.path())))).sort();
  check(
    "Testing Skill Builder creates, previews, validates and exports 4-file QA ZIP",
    testingPreviewText.includes("Pyramid 100%") &&
      testingPreviewText.includes("90% cov") &&
      strategyMd.includes("# Test Strategy:") &&
      testingZipFiles.includes("references/test-strategy.md") &&
      testingZipFiles.includes("references/test-patterns.md") &&
      testingZipFiles.includes("references/security-and-ci.md") &&
      testingZipFiles.length === 4,
    testingZipDl.suggestedFilename(),
  );

  await page.goto(`${BASE}/templates`);
  await page.getByRole("group", { name: "Builder type filter" }).getByRole("button", { name: "Testing", exact: true }).click();
  await page.getByRole("button", { name: "Use template Full-Stack Next.js & Supabase QA" }).click();
  await page.waitForURL("**/skills/*/testing");
  await page.getByLabel("Testing strategy preview").waitFor();
  check("template library filters Testing templates and opens Strategy Studio", true);

  // User Guide (/guide) menu in sidebar
  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "User Guide" }).click();
  await page.waitForURL("**/guide");
  await page.getByRole("heading", { name: "Panduan Penggunaan", exact: true }).waitFor();
  await page.getByLabel("Cari panduan menu atau fitur").fill("Auto-Fix");
  const guideFilteredOk =
    (await page.getByRole("heading", { name: /Visual Studio/i }).isVisible()) &&
    (await page.getByRole("link", { name: /Buka AI Settings/i }).count()) === 0;
  await btn("Reset Filter").click();
  await page.getByLabel("Cari panduan menu atau fitur").fill("Floating Pill");
  const guideLayoutOk = await page.getByRole("heading", { name: /Desainer Layout, 6 Preset Navbar/i }).isVisible();
  await btn("Reset Filter").click();
  await page.getByRole("group", { name: "Kategori panduan" }).getByRole("button", { name: "Instalasi & FAQ", exact: true }).click();
  const guideInstallOk =
    (await page.getByText(".agents/skills/<slug>/").first().isVisible()) &&
    (await page.getByRole("heading", { name: "ChatGPT", exact: true }).isVisible()) &&
    (await page.getByRole("heading", { name: "Claude / Claude Code", exact: true }).isVisible());
  check("sidebar User Guide covers menus, filters by keyword and shows 5-platform install guide", guideFilteredOk && guideLayoutOk && guideInstallOk);

  const cross = await page.request.post(`${BASE}/api/skills`, { data: {}, headers: { origin: "https://evil.example" } });
  const plain = await page.request.post(`${BASE}/api/skills`, { data: "x=1", headers: { "content-type": "text/plain" } });
  const traversal = await page.request.put(`${BASE}/api/skills/${id}/files/..%2F..%2Fpackage.json`, { data: { content: "x", expectedRevision: 1 } });
  check("cross-site, non-JSON and traversal writes refused", cross.status() === 403 && plain.status() === 415 && traversal.status() >= 400, `${cross.status()} ${plain.status()} ${traversal.status()}`);

  const paths = ["/dashboard", "/skills", "/templates", "/skills/import", "/settings/ai", "/guide", "/skills/new", "/skills/new/details", "/design-dna", "/design-dna/new", "/validation", ...["details", "design", "visual", "ai", "rules", "instructions", "validate", "export", "versions"].map((s) => `/skills/${id}/${s}`)];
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
