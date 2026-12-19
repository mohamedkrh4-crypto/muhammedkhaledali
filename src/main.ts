import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/fraunces/index.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./styles.css";
import "./call";
import "./menu";
import "./stroke";
import "./portrait";
import { initCursor, stopCursor } from "./cursor";
import { installEntryGate } from "./fullscreen";
import { initStrip } from "./strip";

const root = document.documentElement;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* A decision used to be a hash link. If a visitor arrives holding one, drop it without
   adding an entry to the history stack. */
if (/^#c-(type|colour|layout|motion)$/.test(window.location.hash)) {
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
}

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
  if (!root.classList.contains("is-jumping")) setTheme(root.dataset.theme === "dark" ? "light" : "dark", false);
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

/* ---------- the rail switches the decision; it never adds to the address ---------- */

const decisions = Array.from(document.querySelectorAll<HTMLButtonElement>(".rail button[data-decision]"));
const decisionCards = Array.from(document.querySelectorAll<HTMLElement>(".stack > li > .card"));

function setDecision(index: number) {
  decisions.forEach((button, i) => {
    if (i === index) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  });
}

decisions.forEach((button, index) => {
  button.addEventListener("click", () => {
    const switched = motion?.showDecision(index) ?? false;
    const card = decisionCards[index];
    if (!switched && card) {
      const y = Math.round(card.getBoundingClientRect().top + window.scrollY - 84);
      const animate = !reducedMotion.matches;
      if (motion) motion.glideTo(y, animate);
      else window.scrollTo({ top: y, behavior: animate ? "smooth" : "instant" });
    }
    setDecision(index);
  });
});

/* ---------- jumps: the sheet carries the change, the address bar does not ---------- */

const jumpShutter = document.querySelector<HTMLElement>(".top-shutter");
let jumping = false;

async function jumpTo(target: HTMLElement, isTop: boolean) {
  if (jumping) return;
  jumping = true;
  const land = () => {
    // The masthead is fixed over the page, so a section has to stop clear of it. The
    // section's own offset is summed up the layout chain rather than read from its
    // viewport rectangle: the pinned work row transforms the page, and a transformed
    // rectangle is not where the section actually sits. The clearance keeps every
    // section resting at the same distance under the header whatever its own padding.
    const masthead = document.querySelector<HTMLElement>(".masthead");
    // A section is judged by the line its own head starts on, not by its outer box: the
    // sections carry different top spacing, so anchoring the box leaves some of them with
    // a band of empty paper under the header and others crowding it. The head rule is the
    // one mark every section shares, so that is what comes to rest, just clear of the
    // header, with the heading and the first of the content under it.
    const head = target.querySelector<HTMLElement>(".section-head") ?? target;
    const clearance = 24;
    let docTop = 0;
    for (let el: HTMLElement | null = head; el; el = el.offsetParent as HTMLElement | null) docTop += el.offsetTop;
    const y = isTop ? 0 : Math.max(0, Math.round(docTop - (masthead?.offsetHeight ?? 0) - clearance));
    if (motion && !reducedMotion.matches) {
      motion.landJump(y);
      const preferred = localStorage.getItem("theme");
      setTheme(preferred === "dark" || preferred === "light" ? preferred : initial, false);
    } else window.scrollTo({ top: y, behavior: "instant" });
    const heading = target.querySelector<HTMLElement>("h1, h2") ?? target;
    if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  };
  let cover: Animation | undefined;
  try {
    const ms = isTop ? 260 : 180;
    const animate = jumpShutter && !reducedMotion.matches && typeof jumpShutter.animate === "function";
    if (animate) jumpShutter.style.backgroundColor = getComputedStyle(jumpShutter).backgroundColor;
    root.classList.add("is-jumping");
    if (animate) {
      cover = jumpShutter.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }],
        { duration: ms, fill: "forwards", easing: "cubic-bezier(.55,.05,.68,.19)" });
      await cover.finished;
    }
    land();
    if (animate) {
      const reveal = jumpShutter.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(0)" }],
        { duration: ms, easing: "cubic-bezier(.16,1,.3,1)" });
      cover?.cancel();
      cover = reveal;
      await reveal.finished;
    }
  } finally {
    cover?.cancel();
    jumpShutter?.style.removeProperty("background-color");
    root.classList.remove("is-jumping");
    jumping = false;
  }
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

document.addEventListener("menu:goto", (event) => {
  const target = document.getElementById((event as CustomEvent<string>).detail);
  /* The top of the page is the one target that lands on zero rather than under the
     masthead, so it is asked for by name rather than measured. */
  if (target) void jumpTo(target, target.id === "top");
});

const topLink = document.querySelector<HTMLAnchorElement>(".colophon__top");
topLink?.addEventListener("click", (event) => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const hero = document.querySelector<HTMLElement>(".hero");
  if (hero) void jumpTo(hero, true);
});

/* The work row runs on its own, so it is started once the page is parsed. */
initStrip();

/* The first gesture takes the page fullscreen, once per load. */
installEntryGate();
