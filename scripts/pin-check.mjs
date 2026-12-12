import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await p.waitForTimeout(1800);
const info = await p.evaluate(() => {
  const craft = document.querySelector(".craft");
  return {
    pinned: document.documentElement.classList.contains("is-pinned"),
    craftTop: Math.round(craft.getBoundingClientRect().top + window.scrollY),
    craftH: Math.round(craft.getBoundingClientRect().height),
    docH: document.body.scrollHeight,
  };
});
console.log(JSON.stringify(info));
const start = info.craftTop;
const spans = [0, 0.25, 0.5, 0.75, 1];
for (let i = 0; i < spans.length; i++) {
  await p.evaluate((y) => window.scrollTo(0, y), start + spans[i] * 900 * 3.6);
  await p.waitForTimeout(900);
  await p.screenshot({ path: "/downloads/pin-" + i + ".png" });
}
const active = await p.evaluate(() => document.querySelector(".rail a[aria-current='true']")?.textContent);
console.log("rail at end:", active);
await b.close();
