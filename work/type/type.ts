import "./type.css";

/* Piece 02. Every figure in the margin is read out of this document with getComputedStyle,
   at load and after every change to the controls, so the page cannot claim a scale it is
   not using. Nothing here is a stored number. */

const root = document.documentElement;
const stepIds: Record<string, string> = {
  display: "s-display",
  "3": "s-3",
  "2": "s-2",
  "1": "s-1",
  "0": "s-0",
  "-1": "s-n1",
};

const out = {
  ratio: document.getElementById("ratio"),
  chars: document.getElementById("chars"),
  colpx: document.getElementById("colpx"),
  bodypx: document.getElementById("bodypx"),
  scaleOut: document.getElementById("scale-out"),
  widthOut: document.getElementById("width-out"),
};

const scaleInput = document.getElementById("scale") as HTMLInputElement | null;
const widthInput = document.getElementById("width") as HTMLInputElement | null;
const bodyParagraph = document.querySelector<HTMLElement>(".columns p");
const columnParagraph = document.querySelector<HTMLElement>(".columns .dropcap");

const px = (n: number) => `${Math.round(n * 10) / 10}px`;

/* Average character width, measured by laying the alphabet out in the body face at the body
   size and dividing. It is the honest way to turn a column width into a character count. */
function averageCharWidth(size: string): number {
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.textContent = "abcdefghijklmnopqrstuvwxyz abcdefghijklmnopqrstuvwxyz";
  probe.style.cssText =
    `position:absolute;visibility:hidden;white-space:pre;left:-9999px;top:0;` +
    `font-family:var(--sans);font-size:${size};font-variation-settings:"wdth" var(--archivo-width)`;
  document.body.append(probe);
  const width = probe.getBoundingClientRect().width;
  probe.remove();
  return width / probe.textContent!.length;
}

function measure() {
  const sizes: Record<string, number> = {};
  for (const [key, id] of Object.entries(stepIds)) {
    const el = document.getElementById(id);
    if (!el) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    sizes[key] = size;
    const cell = document.getElementById(`v-${key === "-1" ? "n1" : key}`);
    if (cell) cell.textContent = px(size);
  }

  if (out.ratio && sizes["0"] && sizes["-1"]) {
    out.ratio.textContent = (sizes["0"] / sizes["-1"]).toFixed(2);
  }

  if (bodyParagraph && columnParagraph) {
    const bodySize = parseFloat(getComputedStyle(bodyParagraph).fontSize);
    const column = columnParagraph.clientWidth;
    if (out.bodypx) out.bodypx.textContent = px(bodySize);
    if (out.colpx) out.colpx.textContent = `${Math.round(column)}px`;
    const avg = averageCharWidth(getComputedStyle(bodyParagraph).fontSize);
    if (out.chars && avg > 0) out.chars.textContent = String(Math.round(column / avg));
  }
}

let queued = 0;
const remeasure = () => {
  cancelAnimationFrame(queued);
  queued = requestAnimationFrame(measure);
};

scaleInput?.addEventListener("input", () => {
  const v = Number(scaleInput.value);
  root.style.setProperty("--scale", String(v));
  if (out.scaleOut) out.scaleOut.textContent = `×${v.toFixed(2)}`;
  remeasure();
});

widthInput?.addEventListener("input", () => {
  const v = Number(widthInput.value);
  root.style.setProperty("--archivo-width", String(v));
  if (out.widthOut) out.widthOut.textContent = `${v}%`;
  remeasure();
});

window.addEventListener("resize", remeasure);
if ("fonts" in document) void (document as Document).fonts.ready.then(measure);
measure();
