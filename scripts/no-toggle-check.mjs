import { chromium } from "playwright";
const b = await chromium.launch();
const out = {};
const d = await b.newPage({ viewport: { width: 1440, height: 900 } });
await d.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await d.waitForTimeout(1800);
out.desktop = await d.evaluate(() => ({
  toggle: !!document.getElementById("theme-toggle"),
  theme: document.documentElement.dataset.theme,
  headKids: [...document.querySelectorAll(".masthead > *")].map((e) => e.className),
}));
await d.screenshot({ path: "/downloads/no-toggle-desktop.png", clip: { x: 0, y: 0, width: 1440, height: 90 } });
await d.close();
const m = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
await m.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await m.waitForTimeout(1600);
out.phone = await m.evaluate(() => ({
  overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  start: (() => { const r = document.querySelector(".masthead__start").getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; })(),
}));
await m.screenshot({ path: "/downloads/no-toggle-phone.png", clip: { x: 0, y: 0, width: 390, height: 90 } });
await m.close();
const dm = await b.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" });
await dm.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await dm.waitForTimeout(1600);
out.systemDark = await dm.evaluate(() => document.documentElement.dataset.theme);
await dm.close();
await b.close();
console.log(JSON.stringify(out, null, 1));
