import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("https://muhammedkhaledali.pages.dev/?v=" + Date.now(), { waitUntil: "networkidle" });
await p.waitForTimeout(2200);
const m = await p.evaluate(() => ({
  title: document.title,
  pinned: document.documentElement.classList.contains("is-pinned"),
  craftH: Math.round(document.querySelector(".craft").getBoundingClientRect().height),
  place: document.querySelector(".hero__meta dd")?.textContent,
  phone: document.querySelector('a[href^="tel:"]')?.textContent,
}));
console.log(JSON.stringify(m));
await b.close();
