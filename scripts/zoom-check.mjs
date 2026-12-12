import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 720, height: 450 } });
await p.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await p.waitForTimeout(1400);
const m = await p.evaluate(() => ({
  clipped: [...document.querySelectorAll("h1, h2, h3, .card__title, .contact__line")]
    .filter((el) => el.scrollWidth > el.clientWidth + 1)
    .map((el) => `${el.tagName}.${el.className} sw=${el.scrollWidth} cw=${el.clientWidth}`),
  pinned: document.documentElement.classList.contains("is-pinned"),
  overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
}));
console.log(JSON.stringify(m, null, 1));
await b.close();
