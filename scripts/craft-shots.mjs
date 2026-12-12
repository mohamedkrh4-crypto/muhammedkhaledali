import { chromium } from "playwright";

const b = await chromium.launch();
const out = {};

const d = await b.newPage({ viewport: { width: 1440, height: 900 } });
await d.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await d.waitForTimeout(2200);
out.hero = await d.evaluate(() => {
  const h1 = document.querySelector(".hero__name");
  const s = getComputedStyle(h1);
  const col = h1.parentElement.getBoundingClientRect();
  const r = h1.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(h1);
  const lineW = Math.max(...[...range.getClientRects()].map((x) => Math.round(x.width)));
  return {
    family: s.fontFamily.split(",")[0],
    size: s.fontSize,
    weight: s.fontWeight,
    h1w: Math.round(r.width),
    colW: Math.round(col.width),
    longestLineW: lineW,
    fill: +(lineW / col.width).toFixed(3),
  };
});
out.headings = await d.evaluate(() =>
  [...document.querySelectorAll("h2")].slice(0, 4).map((h) => ({ text: h.textContent.trim().slice(0, 24), family: getComputedStyle(h).fontFamily.split(",")[0], size: getComputedStyle(h).fontSize })),
);
out.accentUse = await d.evaluate(() => {
  const hits = [];
  for (const el of document.querySelectorAll("*")) {
    const s = getComputedStyle(el);
    if (s.color.includes("122, 31, 43") || s.backgroundColor.includes("122, 31, 43") || s.borderBottomColor.includes("122, 31, 43") || s.borderInlineStartColor.includes("122, 31, 43")) {
      hits.push(el.className?.toString().split(" ")[0] || el.tagName.toLowerCase());
    }
  }
  return [...new Set(hits)];
});
await d.screenshot({ path: "/downloads/craft-hero.png" });
await d.evaluate(() => document.getElementById("theme-toggle").click());
await d.waitForTimeout(700);
await d.screenshot({ path: "/downloads/craft-hero-dark.png" });
await d.evaluate(() => document.getElementById("theme-toggle").click());
await d.waitForTimeout(500);
const start = await d.evaluate(() => Math.round(document.querySelector(".craft").getBoundingClientRect().top + window.scrollY));
await d.evaluate((y) => window.scrollTo(0, y), start + 1500);
await d.waitForTimeout(1400);
await d.screenshot({ path: "/downloads/craft-cards.png" });
await d.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
await d.waitForTimeout(1400);
await d.screenshot({ path: "/downloads/craft-contact.png" });
await d.close();

const m = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await m.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await m.waitForTimeout(1800);
await m.screenshot({ path: "/downloads/craft-phone-hero.png" });
out.phone = await m.evaluate(() => ({
  overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  h1: getComputedStyle(document.querySelector(".hero__name")).fontSize,
}));
await m.close();
await b.close();
console.log(JSON.stringify(out, null, 1));
