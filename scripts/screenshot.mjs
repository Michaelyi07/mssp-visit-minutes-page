// AC2/AC4 screenshot script - 4 states x 2 resolutions = 8 shots, plus handwritten fallback 2,
// plus the unsaved-edit regenerate confirmation dialog (rework round 1).
// playwright-core drives the locally installed Microsoft Edge (no chromium download).
import { chromium } from "playwright-core";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const outDir = path.join(root, "screenshots");
mkdirSync(outDir, { recursive: true });

const EDGE_PATHS = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
];

const VIEWPORTS = [
  { w: 1280, h: 800 },
  { w: 1920, h: 1080 },
];

const STATES = [
  { key: "generating", file: "state_generating" },
  { key: "success", file: "state_success" },
  { key: "validation_failed", file: "state_validation_failed" },
  { key: "consent_withdrawn", file: "state_consent_withdrawn" },
];

async function main() {
  const edge = EDGE_PATHS.find((p) => existsSync(p));
  if (!edge) throw new Error("Microsoft Edge not found in standard paths");

  const browser = await chromium.launch({
    executablePath: edge,
    headless: true,
    args: ["--force-device-scale-factor=1"],
  });

  try {
    for (const vp of VIEWPORTS) {
      for (const st of STATES) {
        const ctx = await browser.newContext({
          viewport: { width: vp.w, height: vp.h },
        });
        const page = await ctx.newPage();
        const url = "http://127.0.0.1:5273/workbench/visits/v-2026-1201-0001/minutes?state=" + st.key;
        await page.goto(url, { waitUntil: "networkidle" });
        await page.waitForSelector('[data-testid="page-root"]');
        await page.waitForTimeout(600);
        const file = st.file + "_" + vp.w + "x" + vp.h + ".png";
        await page.screenshot({ path: path.join(outDir, file), fullPage: false });
        console.log("shot: " + file);
        await ctx.close();
      }
    }
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({
        viewport: { width: vp.w, height: vp.h },
      });
      const page = await ctx.newPage();
      const url = "http://127.0.0.1:5273/workbench/visits/v-2026-1201-0002/minutes?state=success&recording=0";
      await page.goto(url, { waitUntil: "networkidle" });
      await page.waitForSelector('[data-testid="handwritten-notes"]');
      await page.waitForTimeout(400);
      const file = "handwritten_fallback_" + vp.w + "x" + vp.h + ".png";
      await page.screenshot({ path: path.join(outDir, file), fullPage: false });
      console.log("shot: " + file);
      await ctx.close();
    }
    // rework round 1: unsaved-edit regenerate confirmation dialog (1280x800)
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const url = "http://127.0.0.1:5273/workbench/visits/v-2026-1201-0001/minutes?state=success";
      await page.goto(url, { waitUntil: "networkidle" });
      await page.waitForSelector('[data-testid="page-root"]');
      await page.locator('[data-testid="summary-input"] textarea').fill("拜访纪要摘要（人工补充：客户对新方案有采购意向，需主管复核后推进）。");
      await page.waitForSelector('[data-testid="dirty-flag"]');
      await page.click('[data-testid="regenerate"]');
      await page.waitForSelector('[data-testid="regenerate-confirm"]');
      await page.waitForTimeout(600);
      const file = "regenerate_confirm_1280x800.png";
      await page.screenshot({ path: path.join(outDir, file), fullPage: false });
      console.log("shot: " + file);
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
  console.log("done -> " + outDir);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
