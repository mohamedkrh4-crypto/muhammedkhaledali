import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./styles.css";

import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const prefersLess = () => reducedMotion.matches;

/* ---------- smooth scroll ---------- */

let lenis: Lenis | null = null;

function startLenis() {
  if (lenis || prefersLess()) return;
  lenis = new Lenis({ duration: 1.05, wheelMultiplier: 0.92, touchMultiplier: 1.6 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

function stopLenis() {
  lenis?.destroy();
  lenis = null;
}

startLenis();

reducedMotion.addEventListener("change", () => {
  if (prefersLess()) {
    stopLenis();
    ScrollTrigger.getAll().forEach((t) => t.kill());
    gsap.set(".hero__line > span, .card, .card__main > *", { clearProps: "all" });
    document.documentElement.classList.remove("is-animated");
  } else {
    startLenis();
    initMotion();
  }
});

/* ---------- theme ---------- */

const root = document.documentElement;
const themeButton = document.getElementById("theme-toggle");
const themeLabel = themeButton?.querySelector<HTMLElement>(".theme__label");
const stored = localStorage.getItem("theme");
const initial = stored === "dark" || stored === "light"
  ? stored
  : window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";

function setTheme(theme: "light" | "dark") {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  const isDark = theme === "dark";
  themeButton?.setAttribute("aria-pressed", String(isDark));
  if (themeLabel) themeLabel.textContent = isDark ? "Light" : "Dark";
  localStorage.setItem("theme", theme);
  paintTokens();
}

setTheme(initial);

themeButton?.addEventListener("click", () => {
  setTheme(root.dataset.theme === "dark" ? "light" : "dark");
});

/* ---------- live values: clock, tokens, metrics ---------- */

const clock = document.getElementById("clock");

function tickClock() {
  if (!clock) return;
  const now = new Date();
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Cairo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  clock.textContent = `${time} EET`;
  clock.setAttribute("datetime", now.toISOString());
}

tickClock();
window.setInterval(tickClock, 30_000);

function paintTokens() {
  const styles = getComputedStyle(root);
  document.querySelectorAll<HTMLElement>("[data-hex]").forEach((el) => {
    const value = styles.getPropertyValue(`--${el.dataset.hex}`).trim();
    el.textContent = value.toUpperCase();
  });

  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap";
  document.body.append(probe);

  document.querySelectorAll<HTMLElement>("[data-token]").forEach((el) => {
    probe.style.fontSize = `var(--${el.dataset.token})`;
    const px = parseFloat(getComputedStyle(probe).fontSize);
    el.textContent = `${Math.round(px)}px`;
  });

  probe.remove();

  document.querySelectorAll<HTMLElement>("[data-measure]").forEach((el) => {
    const target = document.querySelector<HTMLElement>(el.dataset.measure ?? "");
    if (!target) return;
    el.textContent = `${Math.round(parseFloat(getComputedStyle(target).fontSize))}px`;
  });
}

paintTokens();

/* ---------- grid overlay ---------- */

const gridButton = document.getElementById("grid-toggle");

gridButton?.addEventListener("click", () => {
  const on = root.dataset.grid !== "on";
  root.dataset.grid = on ? "on" : "off";
  gridButton.setAttribute("aria-pressed", String(on));
  const label = gridButton.querySelector<HTMLElement>(".switch__label");
  if (label) label.textContent = on ? "Hide the grid" : "Show the grid";
});

/* ---------- motion ---------- */

function initMotion() {
  if (prefersLess()) return;

  const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
  intro
    .from(".hero__line > span", { yPercent: 108, duration: 0.95, stagger: 0.09 })
    .from(".hero__foot > *", { y: 18, autoAlpha: 0, duration: 0.7, stagger: 0.08 }, "-=0.55");

  gsap.to(".progress__bar", {
    scaleX: 1,
    ease: "none",
    scrollTrigger: { start: 0, end: "max", scrub: 0.25 },
  });

  const cards = gsap.utils.toArray<HTMLElement>(".stack > li > .card");

  cards.forEach((card, index) => {
    const bits = card.querySelectorAll<HTMLElement>(".card__main > *");
    gsap.from(bits, {
      y: 26,
      autoAlpha: 0,
      duration: 0.7,
      stagger: 0.07,
      ease: "power2.out",
      scrollTrigger: { trigger: card, start: "top 78%", once: true },
    });

    const next = cards[index + 1];
    if (!next) return;

    gsap.to(card, {
      scale: 0.955,
      y: -14,
      rotate: -0.4,
      transformOrigin: "50% 0%",
      ease: "none",
      scrollTrigger: {
        trigger: next,
        start: "top bottom",
        end: "top 12%",
        scrub: true,
      },
    });
  });

  cards.forEach((card) => {
    const link = document.querySelector<HTMLElement>(`.rail a[href="#${card.id}"]`);
    if (!link) return;
    ScrollTrigger.create({
      trigger: card,
      start: "top 55%",
      end: "bottom 45%",
      onToggle: (self) => {
        if (self.isActive) {
          document.querySelectorAll(".rail a").forEach((a) => a.removeAttribute("aria-current"));
          link.setAttribute("aria-current", "true");
        }
      },
    });
  });

  document.querySelectorAll<HTMLAnchorElement>('.rail a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (event) => {
      const target = document.querySelector<HTMLElement>(a.getAttribute("href") ?? "");
      if (!target || !lenis) return;
      event.preventDefault();
      lenis.scrollTo(target, { offset: -84, duration: 1.1 });
    });
  });

  const dots = gsap.utils.toArray<HTMLElement>("#dots li");
  const playDots = () =>
    gsap.fromTo(
      dots,
      { y: 0 },
      { y: -18, duration: 0.42, ease: "power2.out", stagger: 0.06, yoyo: true, repeat: 1 },
    );

  document.getElementById("motion-replay")?.addEventListener("click", playDots);
}

initMotion();
