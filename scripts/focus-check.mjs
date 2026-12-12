import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await p.waitForTimeout(1200);
let found = null;
for (let i = 0; i < 25; i++) {
  await p.keyboard.press("Tab");
  const id = await p.evaluate(() => document.activeElement?.id || document.activeElement?.className || document.activeElement?.tagName);
  if (id === "grid-toggle") { found = i + 1; break; }
}
const info = await p.evaluate(() => {
  const el = document.activeElement;
  const cs = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return { id: el.id, tag: el.tagName, fv: el.matches(":focus-visible"), outline: cs.outlineWidth + " " + cs.outlineStyle + " " + cs.outlineColor, offset: cs.outlineOffset, rect: [Math.round(r.x), Math.round(r.y)] };
});
console.log("tab stop:", found, JSON.stringify(info));
await p.screenshot({ path: "/downloads/focus-check.png" });
await b.close();
