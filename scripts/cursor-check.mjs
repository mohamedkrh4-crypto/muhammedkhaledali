import { chromium } from "playwright";
const URL = process.env.URL || "http://localhost:4173/";
const b = await chromium.launch();
const out = {};

const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(URL, { waitUntil: "networkidle" });
await p.waitForTimeout(1500);

const settle = async (x, y) => {
  await p.mouse.move(x, y, { steps: 12 });
  await p.waitForTimeout(500);
};
const shot = async (name, x, y) => {
  await p.screenshot({ path: `/downloads/${name}.png`, clip: { x: Math.max(0, x - 70), y: Math.max(0, y - 70), width: 140, height: 140 } });
};
const cls = () => p.evaluate(() => [...document.documentElement.classList].filter((c) => c.startsWith("cursor") || c === "has-cursor").join(" "));

await settle(1000, 640);
out.default = { cls: await cls(), dot: await p.evaluate(() => !!document.querySelector(".cursor__dot")) };
await shot("cursor-default", 1000, 640);

const link = await p.evaluate(() => {
  const a = document.querySelector("main a, .rail a, header a");
  const r = a.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), text: a.textContent.trim().slice(0, 20) };
});
await settle(link.x, link.y);
out.link = { at: link, cls: await cls() };
await shot("cursor-link", link.x, link.y);

await p.evaluate(() => document.getElementById("grid-toggle").scrollIntoView({ block: "center" }));
await p.waitForTimeout(500);
const grid2 = await p.evaluate(() => {
  const r = document.getElementById("grid-toggle").getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
});
await settle(grid2.x, grid2.y);
out.grid = { at: grid2, cls: await cls() };
await shot("cursor-grid", grid2.x, grid2.y);

await p.mouse.click(grid2.x, grid2.y);
await p.waitForTimeout(300);
out.gridClicked = await p.evaluate(() => document.documentElement.dataset.grid);
const theme = await p.evaluate(() => {
  const r = document.getElementById("theme-toggle").getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
});
await p.mouse.click(theme.x, theme.y);
await p.waitForTimeout(300);
out.themeClicked = await p.evaluate(() => document.documentElement.dataset.theme);
await p.mouse.move(theme.x, theme.y, { steps: 8 });
await p.waitForTimeout(500);
await shot("cursor-dark-link", theme.x, theme.y);
await p.close();

const k = await b.newPage({ viewport: { width: 1440, height: 900 } });
await k.goto(URL, { waitUntil: "networkidle" });
await k.waitForTimeout(1200);
for (let i = 0; i < 3; i++) await k.keyboard.press("Tab");
out.keyboard = await k.evaluate(() => {
  const el = document.activeElement;
  const s = getComputedStyle(el);
  return { tag: el.tagName, text: el.textContent.trim().slice(0, 20), outlineWidth: s.outlineWidth, outlineStyle: s.outlineStyle, outlineColor: s.outlineColor };
});
await k.screenshot({ path: "/downloads/cursor-focus.png" });
await k.close();

const t = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await t.goto(URL, { waitUntil: "networkidle" });
await t.waitForTimeout(1200);
out.touch = await t.evaluate(() => ({ dot: !!document.querySelector(".cursor__dot"), hasCursor: document.documentElement.classList.contains("has-cursor") }));
await t.close();

const r = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
await r.goto(URL, { waitUntil: "networkidle" });
await r.waitForTimeout(1200);
out.reduced = await r.evaluate(() => ({ dot: !!document.querySelector(".cursor__dot"), hasCursor: document.documentElement.classList.contains("has-cursor") }));
await r.close();
await b.close();
console.log(JSON.stringify(out, null, 1));
