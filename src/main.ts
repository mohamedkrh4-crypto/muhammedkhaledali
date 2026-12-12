import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/fraunces/index.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./styles.css";
import "./call";
import { initCursor, stopCursor } from "./cursor";

const root = document.documentElement;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const proof = document.querySelector<HTMLElement>(".hero__portrait picture");
if (proof && !reducedMotion.matches && "IntersectionObserver" in window) {
  const view = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting || entry.intersectionRatio < 0.25) return;
    view.disconnect();
    if (!reducedMotion.matches) proof.closest("figure")?.setAttribute("data-proof-landed", "");
  }, { threshold: 0.25 });
  view.observe(proof);
}


/* ---------- theme ---------- */

const themeButton = document.getElementById("theme-toggle");
const themeLabel = themeButton?.querySelector<HTMLElement>(".theme__label");
const stored = localStorage.getItem("theme");
const initial =
  stored === "dark" || stored === "light"
    ? stored
    : window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";

function setTheme(theme: "light" | "dark", remember = true) {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  const isDark = theme === "dark";
  themeButton?.setAttribute("aria-pressed", String(isDark));
  if (themeLabel) themeLabel.textContent = isDark ? "Light" : "Dark";
  // A theme the scroll chose is not a preference: it must not be remembered, or a
  // visitor whose system is dark would open dark and then be turned light again.
  if (remember) localStorage.setItem("theme", theme);
  paintValues();
}

// The scroll can carry the page from one tone to the other. It is not persisted.
document.addEventListener("pin:theme", () => {
  setTheme(root.dataset.theme === "dark" ? "light" : "dark", false);
});

setTheme(initial);

themeButton?.addEventListener("click", () => {
  setTheme(root.dataset.theme === "dark" ? "light" : "dark");
});

/* ---------- live values: clock, tokens, measurements ---------- */

const clock = document.getElementById("clock");

const cairoClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Cairo",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZoneName: "short",
});

function tickClock() {
  if (!clock) return;
  const now = new Date();
  const parts = cairoClock.formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const time = `${part("hour")}:${part("minute")}`;
  const zone = part("timeZoneName");
  clock.textContent = zone ? `${time} ${zone}` : time;
  clock.setAttribute("datetime", now.toISOString());
}

// Repaint on the minute boundary itself, so the minute on screen is always the
// current one, and repaint again whenever the tab comes back into view.
function scheduleClock() {
  tickClock();
  window.setTimeout(scheduleClock, 60_000 - (Date.now() % 60_000) + 50);
}

scheduleClock();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tickClock();
});
window.addEventListener("focus", tickClock);

function paintValues() {
  const styles = getComputedStyle(root);

  document.querySelectorAll<HTMLElement>("[data-hex]").forEach((el) => {
    el.textContent = styles.getPropertyValue(`--${el.dataset.hex}`).trim().toUpperCase();
  });

  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap";
  document.body.append(probe);

  document.querySelectorAll<HTMLElement>("[data-token]").forEach((el) => {
    probe.style.fontSize = `var(--${el.dataset.token})`;
    el.textContent = `${Math.round(parseFloat(getComputedStyle(probe).fontSize))}px`;
  });

  probe.remove();

  document.querySelectorAll<HTMLElement>("[data-measure]").forEach((el) => {
    const target = document.querySelector<HTMLElement>(el.dataset.measure ?? "");
    if (!target) return;
    el.textContent = `${Math.round(parseFloat(getComputedStyle(target).fontSize))}px`;
  });
}

paintValues();

/* ---------- grid overlay ---------- */

const gridButton = document.getElementById("grid-toggle");

gridButton?.addEventListener("click", () => {
  const on = root.dataset.grid !== "on";
  root.dataset.grid = on ? "on" : "off";
  gridButton.setAttribute("aria-pressed", String(on));
  const label = gridButton.querySelector<HTMLElement>(".switch__label");
  if (label) label.textContent = on ? "Hide the grid" : "Show the grid";
});

/* ---------- motion, loaded after the page is up ---------- */

let motion: typeof import("./motion") | null = null;

async function loadMotion() {
  if (reducedMotion.matches) return;
  motion ??= await import("./motion");
  motion.initMotion();
}

window.addEventListener("load", () => {
  requestAnimationFrame(() => {
    void loadMotion();
    initCursor();
  });
});

// Crossing the pinned-section breakpoint changes how the cards work, so the motion
// module is rebuilt rather than patched.
window.matchMedia("(min-width: 60rem)").addEventListener("change", async () => {
  motion?.stopMotion();
  await loadMotion();
});

reducedMotion.addEventListener("change", async () => {
  if (reducedMotion.matches) {
    motion?.stopMotion();
    stopCursor();
    return;
  }
  await loadMotion();
  initCursor();
});

/* ---------- jumps: the sheet carries the change, the address bar does not ---------- */

/* A section link is caught and its default is prevented, so the address bar keeps the bare
   URL: no fragment, no history entry. The jump is instant rather than scrolled, and the
   sheet is what tells a visitor the page moved. */
function jumpTo(target: HTMLElement, isTop: boolean) {
  const cover = reducedMotion.matches ? 0 : isTop ? 260 : 180;
  document.dispatchEvent(new CustomEvent("jump:sheet", { detail: { cover } }));
  const land = () => {
    const y = isTop ? 0 : Math.round(target.getBoundingClientRect().top + window.scrollY);
    const move = () => {
      document.dispatchEvent(new CustomEvent("jump:landed", { detail: { y } }));
      // Without the motion module nothing is listening, so the jump is done here.
      if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
    };
    move();
    // Focus follows the page: leaving it on a link that is now off screen is the thing
    // that makes these controls a nuisance with a keyboard.
    const heading = target.querySelector<HTMLElement>("h1, h2") ?? target;
    if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
    // The browser can move the page while focusing, so the landing is asserted again
    // afterwards rather than trusted to survive it.
    move();
  };
  if (cover === 0) land();
  else window.setTimeout(land, cover);
}

document.querySelectorAll<HTMLAnchorElement>('.masthead__nav a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (event) => {
    const target = document.querySelector<HTMLElement>(a.getAttribute("href") ?? "");
    if (!target) return;
    event.preventDefault();
    // The link would otherwise hold focus for the length of the sheet and draw its ring
    // over the transition. Focus lands on the section heading instead, which is where a
    // keyboard user wants it once the page has moved.
    a.blur();
    jumpTo(target, false);
  });
});

/* A URL that already carries a fragment from an older link must not jump on load: the page
   starts at the top and the fragment is dropped, deliberately, rather than leaving the
   browser to move the page unannounced. The skip link is untouched: it is a real anchor for
   a keyboard, not a section link. */
if (location.hash) {
  history.replaceState(null, "", location.pathname + location.search);
  window.scrollTo(0, 0);
}

const topLink = document.querySelector<HTMLAnchorElement>(".colophon__top");
const topShutter = document.querySelector<HTMLElement>(".top-shutter");
let returning = false;
topLink?.addEventListener("click", async (event) => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (returning) return;
  const land = () => {
    const move = () => {
      window.scrollTo({ top: 0, behavior: "instant" });
      document.dispatchEvent(new CustomEvent("jump:landed", { detail: { y: 0 } }));
    };
    move();
    const heading = document.querySelector<HTMLElement>(".hero h1");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus({ preventScroll: true });
    move();
  };
  if (!topShutter || reducedMotion.matches || !topShutter.animate) { land(); return; }
  returning = true;
  const cover = topShutter.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], {
    duration: 260, fill: "forwards", easing: "cubic-bezier(.55,.05,.68,.19)",
  });
  try {
    await cover.finished;
    land();
    cover.cancel();
    const reveal = topShutter.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(0)" }], {
      duration: 260, easing: "cubic-bezier(.16,1,.3,1)",
    });
    await reveal.finished;
  } finally {
    cover.cancel();
    returning = false;
  }
});
