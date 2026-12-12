import { chromium } from "playwright";
const URL = "https://ahmedrashwan.design/";
const b = await chromium.launch();
const out = {};
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const res = await p.goto(URL, { waitUntil: "networkidle", timeout: 60000 });
out.status = res.status();
out.title = await p.title();
await p.waitForTimeout(2500);

out.meta = await p.evaluate(() => ({
  description: document.querySelector('meta[name="description"]')?.content ?? null,
  og: document.querySelector('meta[property="og:title"]')?.content ?? null,
}));

out.structure = await p.evaluate(() => {
  const pick = (el, i) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    const h = el.querySelector("h1,h2,h3");
    return {
      i, tag: el.tagName.toLowerCase(), id: el.id || null,
      cls: (el.className || "").toString().split(" ").filter(Boolean).slice(0, 4).join("."),
      heading: h ? h.textContent.trim().replace(/\s+/g, " ").slice(0, 70) : null,
      top: Math.round(r.top + scrollY), h: Math.round(r.height),
      bg: s.backgroundColor, position: s.position,
    };
  };
  const nodes = [...document.querySelectorAll("header, main > *, main section, body > section, footer")];
  return nodes.map(pick);
});

out.nav = await p.evaluate(() => [...document.querySelectorAll("header a, nav a")].map((a) => a.textContent.trim().replace(/\s+/g, " ").slice(0, 40)));

out.type = await p.evaluate(() => {
  const rows = [];
  const seen = new Set();
  for (const sel of ["h1", "h2", "h3", "h4", "p", "a", "li", "span", "small", "button"]) {
    const el = document.querySelector(sel);
    if (!el) continue;
    const s = getComputedStyle(el);
    const key = sel + s.fontSize + s.fontFamily;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({ sel, family: s.fontFamily.split(",")[0].replace(/"/g, ""), size: s.fontSize, weight: s.fontWeight, lh: s.lineHeight, ls: s.letterSpacing, transform: s.textTransform, color: s.color });
  }
  return rows;
});

out.fontsLoaded = await p.evaluate(() => [...new Set([...document.fonts].map((f) => `${f.family} ${f.weight} ${f.style}`))].slice(0, 12));

out.tokens = await p.evaluate(() => {
  const s = getComputedStyle(document.documentElement);
  const vars = {};
  for (const name of ["--bg", "--fg", "--accent", "--muted", "--paper", "--ink"]) if (s.getPropertyValue(name)) vars[name] = s.getPropertyValue(name).trim();
  const all = [];
  for (const sheet of document.styleSheets) {
    let rules; try { rules = sheet.cssRules; } catch { continue; }
    for (const r of rules) {
      if (r.style && r.selectorText && /:root|html/.test(r.selectorText)) {
        for (const prop of r.style) if (prop.startsWith("--")) all.push(`${prop}: ${r.style.getPropertyValue(prop).trim()}`);
      }
    }
  }
  return { vars, rootVars: [...new Set(all)].slice(0, 40) };
});

out.scrollBehaviour = await p.evaluate(() => {
  const stickies = [...document.querySelectorAll("*")].filter((el) => getComputedStyle(el).position === "sticky").slice(0, 12)
    .map((el) => ({ cls: (el.className || "").toString().slice(0, 40), top: getComputedStyle(el).top, parentH: Math.round(el.parentElement.getBoundingClientRect().height), h: Math.round(el.getBoundingClientRect().height) }));
  return {
    scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
    libs: { gsap: !!window.gsap, ScrollTrigger: !!(window.gsap && window.gsap.ScrollTrigger), lenis: !!window.Lenis, locomotive: !!window.LocomotiveScroll, three: !!window.THREE, framer: !!window.__framer },
    sticky: stickies,
    docHeight: document.documentElement.scrollHeight,
    animations: document.getAnimations().length,
  };
});

out.cursor = await p.evaluate(() => {
  const candidates = [...document.querySelectorAll("*")].filter((el) => {
    const s = getComputedStyle(el);
    return s.position === "fixed" && (s.pointerEvents === "none" || s.mixBlendMode !== "normal") && el.getBoundingClientRect().width < 400 && el.getBoundingClientRect().width > 0;
  }).slice(0, 6).map((el) => {
    const s = getComputedStyle(el);
    return { tag: el.tagName.toLowerCase(), cls: (el.className || "").toString().slice(0, 50), w: Math.round(el.getBoundingClientRect().width), blend: s.mixBlendMode, bg: s.backgroundColor, radius: s.borderRadius, z: s.zIndex };
  });
  return { bodyCursor: getComputedStyle(document.body).cursor, custom: candidates };
});

out.hover = await p.evaluate(() => {
  const durations = new Set();
  const props = new Set();
  for (const el of document.querySelectorAll("a, button, [class*=card], [class*=link], h1, h2")) {
    const s = getComputedStyle(el);
    if (s.transitionDuration !== "0s") {
      durations.add(s.transitionDuration + " / " + s.transitionTimingFunction);
      s.transitionProperty.split(",").forEach((t) => props.add(t.trim()));
    }
  }
  return { transitions: [...durations].slice(0, 10), properties: [...props].slice(0, 12) };
});

out.assets = await p.evaluate(() => ({
  images: document.images.length,
  videos: document.querySelectorAll("video").length,
  canvases: document.querySelectorAll("canvas").length,
  svgs: document.querySelectorAll("svg").length,
  webgl: !!document.querySelector("canvas") && !!document.querySelector("canvas").getContext,
  lazyImages: [...document.images].filter((i) => i.loading === "lazy").length,
  textSample: document.querySelector("h1")?.textContent.trim().slice(0, 90) ?? null,
}));

// scroll journey screenshots
await p.screenshot({ path: "/downloads/ref-top.png" });
const docH = await p.evaluate(() => document.documentElement.scrollHeight);
const stops = [0.18, 0.36, 0.54, 0.72, 0.9];
for (let i = 0; i < stops.length; i++) {
  await p.evaluate((y) => window.scrollTo(0, y), Math.round(docH * stops[i]));
  await p.waitForTimeout(1400);
  await p.screenshot({ path: `/downloads/ref-${i + 1}.png` });
  const state = await p.evaluate(() => {
    const sticky = [...document.querySelectorAll("*")].filter((el) => getComputedStyle(el).position === "sticky").length;
    return { y: Math.round(scrollY), sticky, transforms: [...document.querySelectorAll("*")].filter((el) => { const s = getComputedStyle(el); return s.transform !== "none" && s.position === "sticky"; }).length };
  });
  (out.journey ??= []).push(state);
}
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(600);
await p.screenshot({ path: "/downloads/ref-full.png", fullPage: true });
await p.close();

const m = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await m.goto(URL, { waitUntil: "networkidle", timeout: 60000 });
await m.waitForTimeout(2000);
await m.screenshot({ path: "/downloads/ref-phone.png", fullPage: false });
out.phone = await m.evaluate(() => ({
  docH: document.documentElement.scrollHeight,
  overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  stickies: [...document.querySelectorAll("*")].filter((el) => getComputedStyle(el).position === "sticky").length,
  h1: getComputedStyle(document.querySelector("h1")).fontSize,
  navOpen: !!document.querySelector("[aria-expanded]"),
}));
await m.close();
await b.close();
console.log(JSON.stringify(out, null, 1));
