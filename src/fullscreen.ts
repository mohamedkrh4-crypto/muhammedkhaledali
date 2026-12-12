/* The first interaction with the page takes it fullscreen.

   A browser will not open a page fullscreen without a gesture, so the gesture is the
   visitor's own first click, tap, Enter or Space. It happens once per page load: the
   listeners are removed before the request is made, so leaving fullscreen and clicking
   again does nothing, and nothing is remembered between visits. If the browser has no
   element fullscreen (iOS Safari) or refuses the request, the page simply carries on as
   it is: there is no gate to get through and no error to see. */
export function installEntryGate() {
  const root = document.documentElement;
  if (typeof root.requestFullscreen !== "function") return;
  if (document.fullscreenEnabled === false) return;

  let armed = true;

  const disarm = () => {
    armed = false;
    window.removeEventListener("pointerdown", onPointer, true);
    window.removeEventListener("keydown", onKey, true);
  };

  const enter = () => {
    if (!armed) return;
    disarm();
    if (document.fullscreenElement) return;
    try {
      const asked = root.requestFullscreen({ navigationUI: "hide" });
      if (asked && typeof asked.catch === "function") asked.catch(() => {});
    } catch {
      /* refused: the page stays as it is */
    }
  };

  const onPointer = (event: PointerEvent) => {
    if (event.button !== 0) return;
    enter();
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " " && event.key !== "Spacebar") return;
    enter();
  };

  window.addEventListener("pointerdown", onPointer, true);
  window.addEventListener("keydown", onKey, true);
}
