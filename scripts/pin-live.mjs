import { chromium } from "playwright";
const URL = "https://muhammedkhaledali.pages.dev/";
const b = await chromium.launch();
const out = {};

// desktop
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(URL, { waitUntil: "networkidle" });
await p.waitForTimeout(2200);
const g = await p.evaluate(() => {
  const craft = document.querySelector(".craft");
  const cards = [...document.querySelectorAll(".stack > li > .card")];
  const pin = window.ScrollTrigger ? null : null;
  const cs = getComputedStyle(document.documentElement);
  const st = (window.gsap && window.gsap.core) ? "gsap" : "none";
  const craftTop = Math.round(craft.getBoundingClientRect().top + window.scrollY);
  return {
    pinnedClass: document.documentElement.classList.contains("is-pinned"),
    craftTop,
    craftH: Math.round(craft.getBoundingClientRect().height),
    vh: window.innerHeight,
    docH: document.documentElement.scrollHeight,
    cards: cards.length,
    st,
  };
});
out.desktop = g;
// scroll through the pin, sample card x offsets
const samples = [];
for (let i = 0; i <= 8; i++) {
  const y = g.craftTop - g.vh + Math.round((g.craftH + g.vh) * (i / 8));
  await p.evaluate((yy) => window.scrollTo(0, yy), y);
  await p.waitForTimeout(450);
  const s = await p.evaluate(() => {
    const cards = [...document.querySelectorAll(".stack > li > .card")];
    const rects = cards.map((c) => {
      const r = c.getBoundingClientRect();
      return { x: Math.round(r.left), w: Math.round(r.width), top: Math.round(r.top), op: +getComputedStyle(c).opacity };
    });
    const rail = document.querySelector(".rail a[aria-current='true']")?.textContent?.trim() ?? null;
    const craftTop = Math.round(document.querySelector(".craft").getBoundingClientRect().top);
    return { rail, craftTop, rects };
  });
  samples.push({ i, y, ...s });
}
out.samples = samples;
// does the next section appear after the pin ends (unpin check)
await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight * 0.62));
await p.waitForTimeout(700);
out.after = await p.evaluate(() => {
  const nxt = document.querySelector(".craft").nextElementSibling;
  return { nextTop: nxt ? Math.round(nxt.getBoundingClientRect().top) : null, nextTag: nxt ? nxt.className : null };
});
await p.screenshot({ path: "/downloads/pin-live-mid.png" });
await p.close();

// phone
const m = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await m.goto(URL, { waitUntil: "networkidle" });
await m.waitForTimeout(1800);
out.phone = await m.evaluate(() => ({
  pinnedClass: document.documentElement.classList.contains("is-pinned"),
  overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  cards: [...document.querySelectorAll(".stack > li > .card")].map((c) => {
    const r = c.getBoundingClientRect();
    return { x: Math.round(r.left), w: Math.round(r.width), op: +getComputedStyle(c).opacity };
  }),
}));
await m.close();

// reduced motion
const r = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
await r.goto(URL, { waitUntil: "networkidle" });
await r.waitForTimeout(1500);
out.reduced = await r.evaluate(() => ({
  pinnedClass: document.documentElement.classList.contains("is-pinned"),
  cards: [...document.querySelectorAll(".stack > li > .card")].map((c) => {
    const b = c.getBoundingClientRect();
    return { x: Math.round(b.left), w: Math.round(b.width), op: +getComputedStyle(c).opacity };
  }),
}));
await r.close();
await b.close();
console.log(JSON.stringify(out, null, 1));
