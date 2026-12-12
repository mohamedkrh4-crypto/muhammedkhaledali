import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/fraunces/index.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./styles.css";
import { initCursor, stopCursor } from "./cursor";

const root = document.documentElement;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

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
