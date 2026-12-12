import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto("http://localhost:5174/og.html", { waitUntil: "networkidle" });
await page.waitForTimeout(900);
await page.screenshot({ path: "public/og.png" });
await browser.close();
console.log("og written");
