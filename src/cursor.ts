// The browser draws the arrow. No follower, coordinates or animation frames.
const controller = new AbortController();
let live = false;
const root = document.documentElement;
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const reset = () => root.removeAttribute('data-cursor-press');

export function initCursor() {
  if (live) return;
  live = true;
  const options = { capture: true, signal: controller.signal };
  window.addEventListener('pointerdown', (event) => {
    if (fine.matches && event.pointerType === 'mouse' && event.button === 0) {
      root.setAttribute('data-cursor-press', '');
    }
  }, options);
  window.addEventListener('pointerup', reset, options);
  window.addEventListener('pointercancel', reset, options);
  window.addEventListener('blur', reset, options);
  fine.addEventListener('change', reset, { signal: controller.signal });
}

export function stopCursor() {
  // The static pointer does not animate. Reset an in-progress press when the
  // system's motion preference changes without leaving the small arrow stuck.
  reset();
}
