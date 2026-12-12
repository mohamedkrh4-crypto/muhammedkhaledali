import { chromium } from "playwright";
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: "/tmp/vidc", size: { width: 1280, height: 800 } } });
const p = await ctx.newPage();
await p.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await p.waitForTimeout(1800);
const glide = async (x1, y1, x2, y2, steps = 26, pause = 45) => {
  for (let i = 1; i <= steps; i++) {
    await p.mouse.move(x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps);
    await p.waitForTimeout(pause);
  }
};
// hero: the dot and the ring, then onto the one link up top
await glide(300, 640, 640, 430);
await p.waitForTimeout(500);
await glide(640, 430, 690, 60);
await p.waitForTimeout(700);
// down to the pinned deck
const start = await p.evaluate(() => Math.round(document.querySelector(".craft").getBoundingClientRect().top + window.scrollY));
await p.evaluate((y) => window.scrollTo(0, y), start + 1600);
await p.waitForTimeout(900);
await glide(640, 400, 300, 520, 20, 50);
await p.waitForTimeout(600);
// the grid switch: the ring becomes the grid, and clicking it turns the grid on
const g = await p.evaluate(() => {
  const r = document.getElementById("grid-toggle").getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
});
await glide(300, 520, g.x, g.y, 18, 55);
await p.waitForTimeout(800);
await p.mouse.click(g.x, g.y);
await p.waitForTimeout(1400);
await glide(g.x, g.y, 900, 300, 20, 55);
await p.waitForTimeout(600);
// dark, through the toggle
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(900);
await glide(900, 300, 1160, 58, 24, 55);
await p.waitForTimeout(500);
await p.mouse.click(1160, 58);
await p.waitForTimeout(1600);
await glide(1160, 58, 700, 420, 24, 55);
await p.waitForTimeout(900);
const video = p.video();
await ctx.close();
console.log("video:", await video.path());
await b.close();
