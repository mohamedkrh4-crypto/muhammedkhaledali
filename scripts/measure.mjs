import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await p.waitForTimeout(1300);
const m = await p.evaluate(() => ({
  heroBottom: Math.round(document.querySelector(".hero").getBoundingClientRect().bottom),
  docH: document.body.scrollHeight,
}));
console.log(JSON.stringify(m));
await b.close();
