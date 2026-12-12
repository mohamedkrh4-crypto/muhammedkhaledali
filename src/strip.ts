import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { studies, stripLine } from "./capability";

gsap.registerPlugin(ScrollTrigger);

let ctx: gsap.Context | null = null;
let started = false;

/* The strip is a row of pictures you travel along. The row moves sideways as the page
   scrolls; each picture leans away from the centre and loses a little size and light
   the further it sits from the middle of the screen, so the centre one carries the
   weight. No WebGL, no wheel hijacking: the scroll position is the only input, and the
   page scrolls exactly as far as its content says it does. */

export function buildStrip() {
  const track = document.querySelector<HTMLElement>("[data-strip-track]");
  const section = document.getElementById("studies");
  const line = document.querySelector<HTMLElement>("[data-strip-line]");
  if (!track || !section) return;

  if (line) line.textContent = stripLine;

  track.innerHTML = "";
  for (const study of studies) {
    const item = document.createElement("li");
    item.className = "study";

    const figure = document.createElement("figure");
    figure.className = "study__figure";
    figure.style.setProperty("--study-aspect", study.aspect);

    const img = document.createElement("img");
    img.className = "study__image";
    img.src = `/capability/${study.file}`;
    img.alt = study.alt;
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 1600;
    img.height = 2000;

    const caption = document.createElement("figcaption");
    caption.className = "study__caption";

    const label = document.createElement("p");
    label.className = "study__label";
    label.textContent = study.label;

    const sentence = document.createElement("p");
    sentence.className = "study__sentence";
    sentence.textContent = study.caption;

    caption.append(label, sentence);
    figure.append(img, caption);
    item.append(figure);
    track.append(item);
  }
}

export function initStrip() {
  if (started) return;
  const section = document.getElementById("studies");
  const track = document.querySelector<HTMLElement>("[data-strip-track]");
  const viewport = document.querySelector<HTMLElement>("[data-strip-viewport]");
  const inner = document.querySelector<HTMLElement>(".studies__inner");
  if (!section || !track || !viewport || !inner) return;
  // Below this width the row is a native swipe with snap points: pinning a horizontal
  // travel on a phone fights the gesture people actually use.
  if (!window.matchMedia("(min-width: 900px) and (min-height: 660px)").matches) return;

  started = true;
  section.classList.add("is-live");

  ctx = gsap.context(() => {
    const cards = gsap.utils.toArray<HTMLElement>(".study", track);

    const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

    const settle = () => {
      const mid = viewport.getBoundingClientRect().left + viewport.clientWidth / 2;
      for (const card of cards) {
        const box = card.getBoundingClientRect();
        const centre = box.left + box.width / 2;
        const offset = (centre - mid) / viewport.clientWidth; // -1 … 1 and beyond
        const lean = gsap.utils.clamp(-1, 1, offset);
        gsap.set(card, {
          rotateY: lean * -14,
          scale: 1 - Math.min(0.16, Math.abs(lean) * 0.16),
          opacity: 1 - Math.min(0.55, Math.max(0, Math.abs(lean) - 0.35) * 1.1),
          transformPerspective: 1200,
        });
      }
    };

    gsap.to(track, {
      x: () => -distance(),
      ease: "none",
      onUpdate: settle,
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: () => `+=${distance() + window.innerHeight * 0.6}`,
        pin: inner,
        pinSpacing: true,
        scrub: 0.4,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        refreshPriority: 1,
        onRefresh: settle,
      },
    });

    settle();
  }, section);
}

export function stopStrip() {
  ctx?.revert();
  ctx = null;
  started = false;
  const section = document.getElementById("studies");
  section?.classList.remove("is-live");
}
