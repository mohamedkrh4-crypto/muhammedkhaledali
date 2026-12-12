/**
 * A cursor of his own: a square dot that sits exactly on the pointer, and a ring
 * that follows a beat behind. The ring registers onto whatever is under it, so the
 * shape tells you what a click will do before you click.
 *
 * Native pointer everywhere it matters: fine-pointer devices only, off on touch,
 * off under prefers-reduced-motion, and the text I-beam is left alone in fields.
 */

const FINE = "(hover: hover) and (pointer: fine)";
const REDUCED = "(prefers-reduced-motion: reduce)";
const LINK = "a, button, [role='button'], summary, label[for], .switch";
const FIELD = "input, textarea, select, [contenteditable='true']";

let dot: HTMLDivElement | null = null;
let ring: HTMLDivElement | null = null;
let frame = 0;
let live = false;
let shown = false;

const at = { x: 0, y: 0 };
const trail = { x: 0, y: 0 };

function paint() {
  frame = 0;
  trail.x += (at.x - trail.x) * 0.18;
  trail.y += (at.y - trail.y) * 0.18;
  if (dot) dot.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`;
  if (ring) ring.style.transform = `translate3d(${trail.x}px, ${trail.y}px, 0)`;
  const settled = Math.abs(at.x - trail.x) < 0.15 && Math.abs(at.y - trail.y) < 0.15;
  if (!settled) frame = requestAnimationFrame(paint);
}

function show(on: boolean) {
  if (on === shown) return;
  shown = on;
  document.documentElement.classList.toggle("cursor--on", on);
}

function read(el: Element | null) {
  const root = document.documentElement;
  const field = el?.closest?.(FIELD) ?? null;
  const grid = el?.closest?.("[data-cursor='grid']") ?? null;
  const link = field ? null : (grid ?? el?.closest?.(LINK) ?? null);
  root.classList.toggle("cursor--field", Boolean(field));
  root.classList.toggle("cursor--grid", Boolean(grid));
  root.classList.toggle("cursor--link", Boolean(link) && !grid);
}

export function initCursor() {
  if (live) return;
  if (!window.matchMedia(FINE).matches) return;
  if (window.matchMedia(REDUCED).matches) return;
  live = true;

  dot = document.createElement("div");
  dot.className = "cursor__dot";
  ring = document.createElement("div");
  ring.className = "cursor__ring";
  for (const el of [dot, ring]) {
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = "<i></i>";
    document.body.append(el);
  }
  document.documentElement.classList.add("has-cursor");

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      at.x = event.clientX;
      at.y = event.clientY;
      if (!shown) {
        trail.x = at.x;
        trail.y = at.y;
        show(true);
      }
      read(event.target as Element | null);
      if (!frame) frame = requestAnimationFrame(paint);
    },
    { passive: true },
  );

  window.addEventListener("pointerdown", () => {
    document.documentElement.classList.add("cursor--press");
  });
  window.addEventListener("pointerup", () => {
    document.documentElement.classList.remove("cursor--press");
  });
  document.documentElement.addEventListener("pointerleave", () => show(false));
  window.addEventListener("blur", () => show(false));
}

export function stopCursor() {
  if (!live) return;
  live = false;
  shown = false;
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  dot?.remove();
  ring?.remove();
  dot = null;
  ring = null;
  document.documentElement.classList.remove(
    "has-cursor",
    "cursor--on",
    "cursor--link",
    "cursor--grid",
    "cursor--field",
    "cursor--press",
  );
}
