import { chromium } from "playwright";
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const URL = process.env.DEMO_URL ?? "http://localhost:5173";
const OUT_DIR = path.resolve(__dirname, "..", "demo-output");
const VIEWPORT = { width: 1920, height: 1080 };
const PROJECT_ROOT = path.resolve(__dirname, "..");

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function isUp(url: string): Promise<boolean> {
  try {
    const res = await fetch(url);
    return res.ok;
  } catch {
    return false;
  }
}

async function waitForServer(url: string, timeoutMs = 60_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isUp(url)) return;
    await pause(500);
  }
  throw new Error(`Dev server at ${url} never became ready`);
}

let devServer: ChildProcess | null = null;

function stopDevServer() {
  if (!devServer || devServer.killed) return;
  try {
    devServer.kill("SIGTERM");
  } catch {
    /* noop */
  }
  devServer = null;
}

process.on("exit", stopDevServer);
process.on("SIGINT", () => { stopDevServer(); process.exit(130); });
process.on("SIGTERM", () => { stopDevServer(); process.exit(143); });

async function run() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Auto-start the dev server if nothing is listening. Set DEMO_URL to skip.
  if (!(await isUp(URL))) {
    console.log("Starting dev server…");
    devServer = spawn("npm", ["run", "dev"], {
      cwd: PROJECT_ROOT,
      stdio: "ignore",
      detached: false,
    });
    await waitForServer(URL);
    console.log("Dev server ready.");
  } else {
    console.log("Using existing dev server at", URL);
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: VIEWPORT,
    recordVideo: { dir: OUT_DIR, size: VIEWPORT },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  console.log(`Opening ${URL}`);
  await page.goto(URL);
  await page.waitForLoadState("networkidle");

  // Welcome
  await pause(1800);
  await page.getByRole("button", { name: /Begin Assessment/i }).click();

  // scope-q1: high-risk? → Yes
  await pause(1200);
  await page.getByRole("button", { name: /^Yes$/ }).click();

  // scope-q2: biometric? → Yes (so we also tour the biometric section)
  await pause(1200);
  await page.getByRole("button", { name: /^Yes$/ }).click();

  // Helper: scale answer by keyboard (matches app's 0–4 shortcut)
  const scale = async (n: 0 | 1 | 2 | 3 | 4, pre = 2600) => {
    await pause(pre);
    await page.keyboard.press(String(n));
  };

  const continueCluster = async () => {
    await pause(2800);
    await page.getByRole("button", { name: /Continue/i }).click();
  };

  // Cluster A — System Understandability & Monitoring (5 Qs)
  await continueCluster();
  await scale(3); await scale(2); await scale(3); await scale(4); await scale(3);

  // Cluster B — Automation Bias Awareness (3)
  await continueCluster();
  await scale(2); await scale(3); await scale(3);

  // Cluster C — Output Interpretation (3)
  await continueCluster();
  await scale(3); await scale(2); await scale(3);

  // Cluster D — Override & Disregard (3)
  await continueCluster();
  await scale(4); await scale(3); await scale(3);

  // Cluster E — Intervention Mechanism (3)
  await continueCluster();
  await scale(3); await scale(4); await scale(3);

  // Biometric interstitial (triggered because scope-q2 = yes)
  await continueCluster();

  // Biometric yes/no questions
  await pause(1200);
  await page.getByRole("button", { name: /^Yes$/ }).click();
  await pause(1200);
  await page.getByRole("button", { name: /^Yes$/ }).click();
  await pause(1200);
  await page.getByRole("button", { name: /^No$/ }).click();

  // Results page — linger on Overview, then drill into each tab
  await page.getByRole("tab", { name: /Overview/i }).waitFor({ state: "visible", timeout: 10_000 });
  await pause(2500);

  // --- Clusters tab: open two cluster detail panels ---
  await page.getByRole("tab", { name: /^Clusters$/i }).click();
  await pause(1200);

  for (const clusterIdx of [0, 2]) {
    const detailsBtn = page.getByRole("button", { name: /Goal Details/i }).nth(clusterIdx);
    await detailsBtn.scrollIntoViewIfNeeded();
    await pause(300);
    await detailsBtn.click();
    await pause(2200);
    const hideBtn = page.getByRole("button", { name: /Hide details/i });
    await hideBtn.click();
    await pause(500);
  }

  // --- Softgoals tab: expand two softgoals (one Risk, one Quality) ---
  await page.getByRole("tab", { name: /^Softgoals$/i }).click();
  await pause(1200);

  const softgoalBtns = page.getByRole("button", { name: /Show contributions/i });
  const sgCount = await softgoalBtns.count();
  const secondIdx = Math.min(sgCount - 1, 3); // last softgoal (typically Quality)
  for (const idx of [0, secondIdx]) {
    const btn = softgoalBtns.nth(idx);
    await btn.scrollIntoViewIfNeeded();
    await pause(300);
    await btn.click();
    await pause(2200);
    await page.getByRole("button", { name: /Hide contributions/i }).click();
    await pause(500);
  }

  // --- Traceability tab: expand two accordion sections ---
  await page.getByRole("tab", { name: /^Traceability$/i }).click();
  await pause(1200);

  const triggers = page.locator('[data-slot="accordion-trigger"]');
  for (const idx of [0, 2]) {
    const trig = triggers.nth(idx);
    await trig.scrollIntoViewIfNeeded();
    await pause(300);
    await trig.click();
    await pause(2200);
    await trig.click(); // collapse
    await pause(400);
  }

  // Finish on Overview for a clean last frame
  await page.getByRole("tab", { name: /^Overview$/i }).click();
  await pause(1500);

  // Close to flush video
  await page.close();
  await context.close();
  await browser.close();

  // Rename output to something friendly
  const files = fs.readdirSync(OUT_DIR).filter((f) => f.endsWith(".webm"));
  if (files.length) {
    const newest = files
      .map((f) => ({ f, t: fs.statSync(path.join(OUT_DIR, f)).mtimeMs }))
      .sort((a, b) => b.t - a.t)[0].f;
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const finalName = `demo-${stamp}.webm`;
    fs.renameSync(path.join(OUT_DIR, newest), path.join(OUT_DIR, finalName));
    console.log(`\nVideo saved: ${path.join(OUT_DIR, finalName)}`);
  } else {
    console.warn("No video file produced.");
  }
}

run()
  .then(() => {
    stopDevServer();
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    stopDevServer();
    process.exit(1);
  });
