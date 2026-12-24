#!/usr/bin/env node
// Render a .drawio file to PNG so the diagram can be inspected.
// Usage: node render.cjs in.drawio out.png
// Needs Node + Playwright (Chromium) and network access to viewer.diagrams.net.
// Set PLAYWRIGHT_CHROMIUM to an executable path to override the browser.
const fs = require("fs");

let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("playwright not found: run `npm i -D playwright` or export the PNG from draw.io instead");
  process.exit(2);
}

const [inPath, outPath] = process.argv.slice(2);
if (!inPath || !outPath) {
  console.error("usage: node render.cjs in.drawio out.png");
  process.exit(2);
}

(async () => {
  const xml = fs.readFileSync(inPath, "utf8");
  const launch = process.env.PLAYWRIGHT_CHROMIUM ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM } : {};
  const browser = await chromium.launch(launch);
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 6000, height: 4000 } });
  const cfg = JSON.stringify({ xml, toolbar: "", nav: false, resize: false, border: 20 });
  await page.setContent(
    `<html><body style="margin:0;background:#fff"><div id="d" class="mxgraph"></div></body></html>`
  );
  await page.evaluate((c) => document.getElementById("d").setAttribute("data-mxgraph", c), cfg);
  try {
    await page.addScriptTag({ url: "https://viewer.diagrams.net/js/viewer-static.min.js" });
  } catch (e) {
    console.error("could not load viewer.diagrams.net (offline?): " + e.message);
    await browser.close();
    process.exit(3);
  }
  await page.waitForSelector("#d svg", { timeout: 30000 });
  const box = await page.$eval("#d svg", (s) => {
    const b = s.getBoundingClientRect();
    return { w: Math.ceil(b.width), h: Math.ceil(b.height) };
  });
  await page.setViewportSize({ width: Math.max(box.w + 40, 800), height: Math.max(box.h + 40, 600) });
  await (await page.$("#d svg")).screenshot({ path: outPath });
  await browser.close();
  console.log(`wrote ${outPath} (${box.w}x${box.h})`);
})();
