import "./card.css";

/* Piece 03. Three planes on separate depths, each damped toward the pointer at 0.09 a
   frame, and the card lifting 26px off the field while it is pressed. The readout in the
   footer is the real rotation, not a decoration, so the numbers can be trusted as a
   measurement of what the transform is doing. */

const field = document.getElementById("field");
const card = document.getElementById("card");
const planes = Array.from(document.querySelectorAll<HTMLElement>(".plane"));
const rotXOut = document.getElementById("rot-x");
const rotYOut = document.getElementById("rot-y");
const stateOut = document.getElementById("state");

const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const LERP = 0.09;
const MAX_Y = 12;
const MAX_X = 8;
const LIFT = 26;
/* The card rests tilted, which is the pose it is drawn in: seven degrees back, eleven to
   the side. The pointer steers around that pose and an idle pointer returns to it. */
const REST_X = 7;
const REST_Y = -11;
const IDLE_MS = 1200;

if (field && card && rotXOut && rotYOut && stateOut) {
  const cardEl: HTMLElement = card;
  let targetX = REST_X;
  let targetY = REST_Y;
  let curX = REST_X;
  let curY = REST_Y;
  let targetLift = 0;
  let curLift = 0;
  let lastMove = 0;
  let pressed = false;

  const signed = (n: number) => `${n >= 0 ? "+" : "-"}${Math.abs(n).toFixed(1).padStart(4, "0")}°`;

  function aim(clientX: number, clientY: number) {
    const b = cardEl.getBoundingClientRect();
    const nx = (clientX - (b.left + b.width / 2)) / (b.width / 2);
    const ny = (clientY - (b.top + b.height / 2)) / (b.height / 2);
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    targetY = clamp(nx) * MAX_Y;
    targetX = -clamp(ny) * MAX_X;
    lastMove = performance.now();
  }

  field.addEventListener("pointermove", (e) => {
    if (reduce.matches) return;
    aim(e.clientX, e.clientY);
  });

  field.addEventListener("pointerdown", (e) => {
    if (reduce.matches) return;
    pressed = true;
    targetLift = LIFT;
    aim(e.clientX, e.clientY);
  });

  const release = () => {
    pressed = false;
    targetLift = 0;
  };
  field.addEventListener("pointerup", release);
  field.addEventListener("pointercancel", release);
  window.addEventListener("blur", release);

  let frame = 0;
  function tick(now: number) {
    if (!pressed && now - lastMove > IDLE_MS) {
      targetX = REST_X;
      targetY = REST_Y;
    }
    curX += (targetX - curX) * LERP;
    curY += (targetY - curY) * LERP;
    curLift += (targetLift - curLift) * LERP;

    cardEl.style.transform = `rotateX(${curX.toFixed(3)}deg) rotateY(${curY.toFixed(3)}deg) translateZ(${curLift.toFixed(2)}px)`;
    planes.forEach((plane, i) => {
      const depth = [0.55, 0.32][i] ?? 0.32;
      plane.style.transform =
        `rotateX(${(curX * depth).toFixed(3)}deg) rotateY(${(curY * depth).toFixed(3)}deg) ` +
        `translateZ(${(-14 * (i + 1)).toFixed(1)}px)`;
    });

    rotXOut!.textContent = signed(curX);
    rotYOut!.textContent = signed(curY);
    stateOut!.textContent = pressed
      ? "Pressed"
      : now - lastMove < IDLE_MS
        ? "Tracking"
        : "Pointer idle";

    frame = requestAnimationFrame(tick);
  }

  if (reduce.matches) {
    stateOut.textContent = "Motion off";
    rotXOut.textContent = signed(REST_X);
    rotYOut.textContent = signed(REST_Y);
  } else {
    frame = requestAnimationFrame(tick);
  }

  reduce.addEventListener("change", () => {
    cancelAnimationFrame(frame);
    curX = curY = targetX = targetY = curLift = targetLift = 0;
    cardEl.style.transform = "";
    planes.forEach((plane) => (plane.style.transform = ""));
    if (reduce.matches) {
      stateOut.textContent = "Motion off";
      rotXOut.textContent = signed(REST_X);
      rotYOut.textContent = signed(REST_Y);
    } else {
      frame = requestAnimationFrame(tick);
    }
  });
}
