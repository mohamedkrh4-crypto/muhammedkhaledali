import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await p.waitForTimeout(1800);
const clipShot = async (name, x, y, size = 170) => {
  await p.screenshot({ path: `/downloads/${name}.png`, clip: { x: Math.max(0, x - size / 2), y: Math.max(0, y - size / 2), width: size, height: size } });
};
// default, over the photo (hardest background) and over plain paper
await p.mouse.move(760, 480, { steps: 14 });
await p.waitForTimeout(500);
await clipShot("cursor-default-photo", 760, 480);
await p.mouse.move(300, 780, { steps: 10 });
await p.waitForTimeout(500);
await clipShot("cursor-default-paper", 300, 780);
// over a nav link in the header
const nav = await p.evaluate(() => {
  const a = document.querySelector("header a");
  const r = a.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
});
await p.mouse.move(nav.x, nav.y, { steps: 10 });
await p.waitForTimeout(500);
await clipShot("cursor-link", nav.x, nav.y);
// the grid switch mid-pin
const start = await p.evaluate(() => Math.round(document.querySelector(".craft").getBoundingClientRect().top + window.scrollY));
await p.evaluate((y) => window.scrollTo(0, y), start + 1600);
await p.waitForTimeout(1000);
const g = await p.evaluate(() => {
  const r = document.getElementById("grid-toggle").getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
});
await p.mouse.move(g.x, g.y, { steps: 12 });
await p.waitForTimeout(500);
await clipShot("cursor-grid", g.x, g.y);
await p.mouse.click(g.x, g.y);
await p.waitForTimeout(700);
await p.mouse.move(g.x + 260, g.y - 120, { steps: 12 });
await p.waitForTimeout(500);
await p.screenshot({ path: "/downloads/grid-on.png" });
await b.close();
