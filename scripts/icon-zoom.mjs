import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 4 });
await p.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await p.waitForTimeout(1500);
const r = await p.evaluate(() => {
  const a = [...document.querySelectorAll(".masthead__social a")];
  const r1 = a[0].getBoundingClientRect(), r2 = a[1].getBoundingClientRect();
  return { x: Math.floor(r1.left) - 4, y: Math.floor(r1.top) - 4, width: Math.ceil(r2.right - r1.left) + 8, height: Math.ceil(r1.height) + 8 };
});
await p.screenshot({ path: "/downloads/head-icons-big.png", clip: r });
await b.close();
