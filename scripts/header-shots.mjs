import { chromium } from "playwright";
const b = await chromium.launch();
const out = {};
const shoot = async (page, name, clip) => page.screenshot({ path: `/downloads/${name}.png`, clip });
const d = await b.newPage({ viewport: { width: 1440, height: 900 } });
await d.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await d.waitForTimeout(1600);
await shoot(d, "head-desktop", { x: 0, y: 0, width: 1440, height: 90 });
out.desktop = await d.evaluate(() => {
  const h = document.querySelector(".masthead");
  const kids = [...h.querySelectorAll(".masthead__start, .masthead__nav, .theme")].map((el) => { const r = el.getBoundingClientRect(); return { cls: el.className, left: Math.round(r.left), right: Math.round(r.right) }; });
  const links = [...document.querySelectorAll(".masthead__social a")].map((a) => { const r = a.getBoundingClientRect(); return { label: a.getAttribute("aria-label"), w: Math.round(r.width), h: Math.round(r.height), href: a.getAttribute("href") }; });
  return { kids, links, overlap: kids[0].right > kids[1].left };
});
// dark
await d.evaluate(() => document.getElementById("theme-toggle").click());
await d.waitForTimeout(600);
await shoot(d, "head-desktop-dark", { x: 0, y: 0, width: 1440, height: 90 });
// zoomed icons
await shoot(d, "head-icons-zoom", { x: 20, y: 10, width: 180, height: 60 });
await d.close();
const m = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
await m.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await m.waitForTimeout(1600);
await shoot(m, "head-phone", { x: 0, y: 0, width: 390, height: 90 });
out.phone = await m.evaluate(() => {
  const items = [...document.querySelectorAll(".masthead__start, .masthead__nav, .theme")].map((el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return { cls: el.className, display: s.display, left: Math.round(r.left), right: Math.round(r.right) }; });
  return { items, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, themeW: Math.round(document.querySelector(".theme").getBoundingClientRect().width) };
});
await m.close();
await b.close();
console.log(JSON.stringify(out, null, 1));
