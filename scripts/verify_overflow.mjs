// AC4 — 1280×800 与 1920×1080 两种分辨率下双栏无溢出。
// 用 playwright-core + 本机 Edge 真实渲染：断言两栏 scrollWidth <= clientWidth + 1，
// 同时截图留证（输出到 screenshots/overflow_*）。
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

async function main() {
  const edge = EDGE_PATHS.find((p) => existsSync(p));
  if (!edge) throw new Error("Microsoft Edge not found in standard paths");

  const browser = await chromium.launch({
    executablePath: edge,
    headless: true,
    args: ["--force-device-scale-factor=1"],
  });

  let failures = 0;
  try {
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({
        viewport: { width: vp.w, height: vp.h },
      });
      const page = await ctx.newPage();
      const url = `http://127.0.0.1:5273/workbench/visits/v-2026-1201-0001/minutes?state=success`;
      await page.goto(url, { waitUntil: "networkidle" });
      await page.waitForSelector('[data-testid="transcript-panel"]');
      await page.waitForSelector('[data-testid="minutes-form"]');
      await page.waitForTimeout(500);

      const measure = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        return {
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          bodyScrollWidth: document.documentElement.scrollWidth,
          bodyClientWidth: document.documentElement.clientWidth,
        };
      };
      const panel = await page.evaluate(measure, '[data-testid="transcript-panel"]');
      const form = await page.evaluate(measure, '[data-testid="minutes-form"]');
      const body = await page.evaluate(measure, "body");

      const okPanel = panel && panel.scrollWidth <= panel.clientWidth + 1;
      const okForm = form && form.scrollWidth <= form.clientWidth + 1;
      const okBody = body && body.bodyScrollWidth <= body.bodyClientWidth + 1;
      console.log(
        `${vp.w}x${vp.h} transcript: scroll=${panel.scrollWidth} client=${panel.clientWidth} ok=${okPanel}`,
      );
      console.log(
        `${vp.w}x${vp.h} minutes-form: scroll=${form.scrollWidth} client=${form.clientWidth} ok=${okForm}`,
      );
      console.log(
        `${vp.w}x${vp.h} page: scroll=${body.bodyScrollWidth} client=${body.bodyClientWidth} ok=${okBody}`,
      );
      if (!okPanel || !okForm || !okBody) failures += 1;

      const file = `overflow_check_${vp.w}x${vp.h}.png`;
      await page.screenshot({ path: path.join(outDir, file), fullPage: false });
      console.log(`shot: ${file}`);
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
  if (failures > 0) {
    console.error(`OVERFLOW FAILURES: ${failures}`);
    process.exit(1);
  }
  console.log("no overflow at 1280x800 and 1920x1080");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
