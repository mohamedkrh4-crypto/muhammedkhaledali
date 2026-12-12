import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;
let started = false;

export function initMotion() {
  if (started) return;
  started = true;

  lenis = new Lenis({ duration: 1.05, wheelMultiplier: 0.92, touchMultiplier: 1.6 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  gsap.to(".progress__bar", {
    scaleX: 1,
    ease: "none",
    scrollTrigger: { start: 0, end: "max", scrub: 0.25 },
  });

  const cards = gsap.utils.toArray<HTMLElement>(".stack > li > .card");
  const wide = window.matchMedia("(min-width: 60rem)");
  const pinned = wide.matches;

  if (pinned) setupPinnedCraft(cards);


  cards.forEach((card, index) => {
    const bits = card.querySelectorAll<HTMLElement>(".card__main > *");

    gsap.from(bits, {
      y: 26,
      autoAlpha: 0,
      duration: 0.7,
      stagger: 0.07,
      ease: "power2.out",
      scrollTrigger: { trigger: card, start: "top 80%", once: true },
    });

    const next = cards[index + 1];
    if (!next) return;

    gsap.to(card, {
      scale: 0.955,
      y: -14,
      rotate: -0.4,
      transformOrigin: "50% 0%",
      ease: "none",
      scrollTrigger: { trigger: next, start: "top bottom", end: "top 12%", scrub: true },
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
        if (!self.isActive) return;
        document.querySelectorAll(".rail a").forEach((a) => a.removeAttribute("aria-current"));
        link.setAttribute("aria-current", "true");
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
  document.getElementById("motion-replay")?.addEventListener("click", () => {
    gsap.fromTo(
      dots,
      { y: 0 },
      { y: -18, duration: 0.42, ease: "power2.out", stagger: 0.06, yoyo: true, repeat: 1 },
    );
  });

  // Keyboard focus must land on something visible: Lenis holds the scroll position, so
  // bring an off-screen focused element into view at once.
  document.addEventListener("focusin", (event) => {
    const el = event.target as HTMLElement | null;
    if (!el || !lenis) return;
    const box = el.getBoundingClientRect();
    if (box.top < 0 || box.bottom > window.innerHeight) {
      lenis.scrollTo(el, { immediate: true, offset: -window.innerHeight * 0.3 });
    }
  });

  ScrollTrigger.refresh();
}

function setupPinnedCraft(cards: HTMLElement[]) {
  const craft = document.querySelector<HTMLElement>(".craft");
  const rail = document.querySelectorAll<HTMLAnchorElement>(".rail a");
  if (!craft || cards.length === 0) return;

  document.documentElement.classList.add("is-pinned");

  const setActive = (index: number) => {
    rail.forEach((a, i) => {
      if (i === index) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  };

  const timeline = gsap.timeline({
    defaults: { ease: "power2.out" },
    scrollTrigger: {
      trigger: craft,
      start: "top top",
      end: () => `+=${window.innerHeight * (cards.length * 0.9)}`,
      pin: true,
      pinSpacing: true,
      scrub: 0.6,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        setActive(Math.min(cards.length - 1, Math.round(self.progress * (cards.length - 1))));
      },
    },
  });

  // The first card is already in place when the section arrives; the other three deal in.
  gsap.set(cards[0], { xPercent: 0, rotate: 0, opacity: 1 });

  cards.slice(1).forEach((card, i) => {
    const fromLeft = i % 2 === 0;

    gsap.set(card, { xPercent: fromLeft ? -132 : 132, rotate: fromLeft ? -6 : 6 });

    timeline.to(card, { xPercent: 0, rotate: 0, duration: 1 }, i);
    // the card underneath settles back a touch, so the deck reads as stacked
    timeline.to(cards[i], { scale: 0.965, y: -10, duration: 1 }, i);
  });

  // The page turns over at the end of the deck: a sheet of the current paper rises
  // to cover the screen, the theme flips while nothing but that sheet is visible, and
  // the sheet falls away onto the new tone. Text is never half-lit, because it is
  // never seen during the change.
  const wipe = document.querySelector<HTMLElement>(".wipe");
  if (wipe) {
    timeline.to(wipe, { scaleY: 1, duration: 0.4, ease: "power2.inOut" }, "+=0.05");
    timeline.call(() => document.dispatchEvent(new CustomEvent("pin:theme")), undefined, ">-0.01");
    timeline.to(wipe, { scaleY: 0, duration: 0.4, ease: "power2.inOut" }, "+=0.03");
  }

  timeline.to({}, { duration: 0.6 });

  setActive(0);
}

export function stopMotion() {
  if (!started) return;
  ScrollTrigger.getAll().forEach((t) => t.kill());
  lenis?.destroy();
  lenis = null;
  document.documentElement.classList.remove("is-pinned");
  gsap.set(".stack > li > .card", { clearProps: "transform,opacity" });
  gsap.globalTimeline.clear();
  started = false;
}
