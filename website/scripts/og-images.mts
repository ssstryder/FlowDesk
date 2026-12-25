/** Draws the social images (1200×630) from the site's own type, logo and line field. Run: npm run brand */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { flowPoint } from "../lib/flow.ts";

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const data = (p: string, type: string) => `data:${type};base64,${readFileSync(at(p)).toString("base64")}`;
const W = 1200;
const H = 630;
const shape = { from: 0.62, to: 0.6, spread: 0.36, chaos: 0.62, start: 0.12, end: 0.62 };
const lines = Array.from({ length: 34 }, (_, i) => {
  const pts = Array.from({ length: 121 }, (_, k) => flowPoint(shape, i / 33, k / 120, 4));
  return `<path d="M${pts.map((p) => `${(p.x * W).toFixed(1)} ${(p.y * H).toFixed(1)}`).join("L")}"/>`;
}).join("");

const browser = await chromium.launch();
for (const locale of ["en", "pt-PT"]) {
  const { hero } = JSON.parse(readFileSync(at(`../messages/${locale}.json`), "utf8"));
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(`<style>
    @font-face{font-family:G;src:url(${data("../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2", "font/woff2")});font-weight:100 900}
    *{margin:0;box-sizing:border-box}
    body{width:${W}px;height:${H}px;overflow:hidden;position:relative;color:#f5f7ff;font-family:G;background:radial-gradient(circle at 78% 60%,#3b1d85 0,transparent 46%),radial-gradient(circle at 100% 100%,#0b4a63 0,transparent 40%),#070910}
    svg{position:absolute;inset:0;fill:none;stroke-width:1.3;opacity:.62}
    h1{position:absolute;left:72px;top:64px;font-size:104px;line-height:1;letter-spacing:-.055em;font-weight:650}
    h1 span{display:block;padding:0 .1em .12em 0;background:linear-gradient(100deg,#a78bfa,#6d7cff 48%,#38bdf8);-webkit-background-clip:text;color:transparent;width:max-content}
    p{position:absolute;left:76px;bottom:64px;font-size:30px;letter-spacing:-.02em;font-weight:500}
    img{position:absolute;right:84px;bottom:84px;width:230px;filter:drop-shadow(0 30px 60px #0009)}
  </style><svg viewBox="0 0 ${W} ${H}"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x2="${W}"><stop stop-color="#8b5cf6" stop-opacity=".12"/><stop offset=".5" stop-color="#8b7cff"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs><g stroke="url(#g)">${lines}</g></svg>
  <h1>${hero.line1}<span>${hero.line2}</span></h1><p>FlowDesk ${locale === "en" ? "for macOS" : "para macOS"}</p><img src="${data("../public/brand/logo.webp", "image/webp")}">`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: at(`../public/og/${locale}.png`) });
}
await browser.close();
