/** Measures the production build served at SITE (default http://localhost:3200): median of three runs per page. */
import { mkdirSync, writeFileSync } from "node:fs";
import { launch } from "chrome-launcher";
import { chromium } from "@playwright/test";
import lighthouse, { desktopConfig } from "lighthouse";

const site = process.env.SITE ?? "http://localhost:3200";
const paths = process.argv.length > 2 ? process.argv.slice(2) : ["/en", "/pt-PT", "/en/docs/organization"];
const chrome = await launch({ chromePath: chromium.executablePath(), chromeFlags: ["--headless=new"] });
const median = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
const rows = [];
mkdirSync(".lighthouse", { recursive: true });
for (const path of paths)
  for (const [form, config] of [["mobile", undefined], ["desktop", desktopConfig]]) {
    const runs = [];
    for (let i = 0; i < 3; i++) runs.push((await lighthouse(site + path, { port: chrome.port, logLevel: "error" }, config)).lhr);
    writeFileSync(`.lighthouse/${path.replaceAll("/", "_")}-${form}.json`, JSON.stringify(runs[2], null, 1));
    const cat = (k) => Math.round(median(runs.map((r) => r.categories[k].score * 100)));
    const num = (k) => median(runs.map((r) => r.audits[k].numericValue));
    rows.push({ page: path, form, perf: cat("performance"), a11y: cat("accessibility"), best: cat("best-practices"), seo: cat("seo"), "LCP s": +(num("largest-contentful-paint") / 1000).toFixed(2), "TBT ms": Math.round(num("total-blocking-time")), CLS: +num("cumulative-layout-shift").toFixed(3), KB: Math.round(num("total-byte-weight") / 1024) });
    const failed = Object.values(runs[2].audits).filter((a) => a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== "informative").map((a) => a.id);
    console.log(path, form, failed.join(", "));
  }
console.table(rows);
chrome.kill();
