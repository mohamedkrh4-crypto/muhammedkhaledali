import "./data.css";

/* Piece 04. Four World Bank series for Egypt, 2000 to 2024, held here as the numbers the
   API returned and drawn by hand below. Nothing is estimated and nothing is smoothed: the
   page's whole claim is that these are the figures, so the figures are the source. */

const YEARS = Array.from({ length: 25 }, (_, i) => 2000 + i);

const SERIES = {
  internet: {
    label: "Internet users",
    unit: "% of population",
    values: [0.6, 0.8, 2.7, 4.0, 11.9, 12.8, 13.7, 16.0, 18.0, 20.0, 21.6, 25.6, 26.4, 29.4, 33.9, 37.8, 41.2, 45.0, 46.9, 57.3, 71.9, 72.1, 72.2, 74.0, 74.6],
  },
  mobile: {
    label: "Mobile subscriptions",
    unit: "per 100 people",
    values: [1.9, 3.7, 5.9, 7.4, 9.6, 16.8, 21.8, 35.7, 48.1, 63.3, 79.2, 91.6, 103.9, 104.6, 97.7, 94.4, 96.2, 99.3, 88.7, 88.6, 87.2, 84.1, 90.7, 92.8, 97.1],
  },
  gdp: {
    label: "GDP per capita",
    unit: "constant 2015 US$",
    values: [2459, 2492, 2499, 2525, 2574, 2636, 2762, 2902, 3052, 3135, 3234, 3222, 3221, 3216, 3236, 3307, 3381, 3453, 3569, 3701, 3771, 3837, 4030, 4111, 4138],
  },
  urban: {
    label: "Urban population",
    unit: "% of total",
    values: [42.7, 42.8, 42.8, 42.9, 42.9, 43.0, 43.0, 43.0, 43.0, 42.9, 42.9, 42.9, 42.8, 42.8, 42.7, 42.6, 42.5, 42.4, 42.5, 42.5, 42.5, 42.6, 42.6, 42.7, 42.8],
  },
};

const NS = "http://www.w3.org/2000/svg";
const fmt = {
  internet: (v: number) => `${v.toFixed(1)}%`,
  mobile: (v: number) => v.toFixed(1),
  gdp: (v: number) => `$${v.toLocaleString("en-US")}`,
  urban: (v: number) => `${v.toFixed(1)}%`,
};

function node<K extends keyof SVGElementTagNameMap>(
  name: K,
  attrs: Record<string, string | number> = {},
  text?: string,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
  if (text !== undefined) element.textContent = text;
  return element;
}

type Frame = { left: number; right: number; top: number; bottom: number; width: number; height: number };

const svgFor = (name: string) => document.querySelector<SVGSVGElement>(`[data-svg="${name}"]`);

/* Shared furniture: a hairline grid and the year ticks, so the three charts read as one
   page rather than three drawings. */
function grid(svg: SVGSVGElement, frame: Frame, yTicks: number[], yFor: (v: number) => number) {
  for (const tick of yTicks) {
    const y = yFor(tick);
    svg.append(
      node("line", {
        x1: frame.left, x2: frame.left + frame.width, y1: y, y2: y,
        stroke: "rgb(20 20 15 / 0.12)", "stroke-width": 1,
      }),
      node(
        "text",
        { x: frame.left - 8, y: y + 3.5, "text-anchor": "end", "font-size": 10, fill: "rgb(20 20 15 / 0.45)", "font-family": "IBM Plex Mono, monospace" },
        String(tick),
      ),
    );
  }
}

function yearTicks(svg: SVGSVGElement, frame: Frame, xFor: (i: number) => number, every: number) {
  YEARS.forEach((year, i) => {
    if (i !== 0 && i !== YEARS.length - 1 && i % every !== 0) return;
    svg.append(
      node(
        "text",
        {
          x: xFor(i), y: frame.top + frame.height + 16, "text-anchor": i === 0 ? "start" : i === YEARS.length - 1 ? "end" : "middle",
          "font-size": 10, fill: "rgb(20 20 15 / 0.45)", "font-family": "IBM Plex Mono, monospace",
        },
        String(year),
      ),
    );
  });
}

const frameOf = (svg: SVGSVGElement, pad: Frame): Frame => {
  const box = svg.viewBox.baseVal;
  return {
    left: pad.left,
    top: pad.top,
    width: box.width - pad.left - pad.right,
    height: box.height - pad.top - pad.bottom,
    right: pad.right,
    bottom: pad.bottom,
  };
};

/* ---------- the wide chart: internet and mobile on one axis ---------- */
const wideSvg = svgFor("wide");
let cursor: SVGLineElement | null = null;
const dots: Record<string, SVGCircleElement> = {};

function drawWide() {
  if (!wideSvg) return;
  wideSvg.replaceChildren();
  const frame = frameOf(wideSvg, { left: 34, right: 74, top: 22, width: 0, height: 0, bottom: 30 });
  const max = 110;
  const yFor = (v: number) => frame.top + frame.height - (v / max) * frame.height;
  const xFor = (i: number) => frame.left + (i / (YEARS.length - 1)) * frame.width;

  grid(wideSvg, frame, [0, 25, 50, 75, 100], yFor);
  yearTicks(wideSvg, frame, xFor, 5);

  const paths: Array<[keyof typeof SERIES, string]> = [
    ["mobile", "var(--red)"],
    ["internet", "var(--ink)"],
  ];

  for (const [key, colour] of paths) {
    const values = SERIES[key].values;
    const d = values.map((v, i) => `${i === 0 ? "M" : "L"}${xFor(i).toFixed(2)},${yFor(v).toFixed(2)}`).join(" ");
    wideSvg.append(
      node("path", { d, fill: "none", stroke: colour, "stroke-width": key === "internet" ? 2 : 1.4, "stroke-linejoin": "round", "stroke-linecap": "round" }),
    );
    const last = values[values.length - 1];
    wideSvg.append(
      node(
        "text",
        { x: xFor(YEARS.length - 1) + 8, y: yFor(last) + 4, "font-size": 11, fill: colour, "font-family": "IBM Plex Mono, monospace" },
        fmt[key](last),
      ),
    );
    dots[key] = node("circle", { r: 3.2, fill: colour, cx: xFor(YEARS.length - 1), cy: yFor(last), opacity: 1 });
    wideSvg.append(dots[key]);
  }

  /* The one jump worth naming: 2019 to 2020 is 14.6 points, more than the whole of
     2000 to 2012. */
  const jumpIndex = YEARS.indexOf(2020);
  const jumpValue = SERIES.internet.values[jumpIndex];
  wideSvg.append(
    node("circle", { r: 3.6, fill: "var(--ink)", cx: xFor(jumpIndex), cy: yFor(jumpValue) }),
    node(
      "text",
      { x: xFor(jumpIndex) - 12, y: yFor(jumpValue) + 26, "text-anchor": "end", "font-size": 11, fill: "var(--ink)", "font-family": "IBM Plex Mono, monospace" },
      "+14.6 points in 2020",
    ),
  );

  cursor = node("line", {
    x1: xFor(0), x2: xFor(0), y1: frame.top, y2: frame.top + frame.height,
    stroke: "rgb(20 20 15 / 0.35)", "stroke-width": 1, "stroke-dasharray": "2 3", opacity: 0,
  });
  wideSvg.append(cursor);

  wideSvg.dataset.x0 = String(frame.left);
  wideSvg.dataset.x1 = String(frame.left + frame.width);
  wideSvg.dataset.y0 = String(frame.top);
  wideSvg.dataset.y1 = String(frame.top + frame.height);
}

/* ---------- GDP per capita: one bar a year ---------- */
function drawGdp() {
  const svg = svgFor("gdp");
  if (!svg) return;
  svg.replaceChildren();
  const frame = frameOf(svg, { left: 40, right: 10, top: 18, width: 0, height: 0, bottom: 22 });
  const max = 4600;
  const yFor = (v: number) => frame.top + frame.height - (v / max) * frame.height;
  const slot = frame.width / YEARS.length;
  const bar = slot * 0.62;

  grid(svg, frame, [0, 2000, 4000], yFor);
  yearTicks(svg, frame, (i) => frame.left + slot * i + slot / 2, 6);

  SERIES.gdp.values.forEach((value, i) => {
    const x = frame.left + slot * i + (slot - bar) / 2;
    const y = yFor(value);
    svg.append(
      node("rect", {
        x: x.toFixed(2), y: y.toFixed(2), width: bar.toFixed(2), height: (frame.top + frame.height - y).toFixed(2),
        fill: i === YEARS.length - 1 ? "var(--red)" : "rgb(20 20 15 / 0.62)",
      }),
    );
  });

  const last = SERIES.gdp.values[YEARS.length - 1];
  svg.append(
    node(
      "text",
      { x: frame.left + frame.width - 2, y: yFor(last) - 7, "text-anchor": "end", "font-size": 11, fill: "var(--ink)", "font-family": "IBM Plex Mono, monospace" },
      last.toLocaleString("en-US"),
    ),
  );
}

/* ---------- urban share: a flat line, which is the finding ---------- */
function drawUrban() {
  const svg = svgFor("urban");
  if (!svg) return;
  svg.replaceChildren();
  const frame = frameOf(svg, { left: 40, right: 52, top: 16, width: 0, height: 0, bottom: 20 });
  const min = 42.2;
  const max = 43.1;
  const yFor = (v: number) => frame.top + frame.height - ((v - min) / (max - min)) * frame.height;
  const xFor = (i: number) => frame.left + (i / (YEARS.length - 1)) * frame.width;

  grid(svg, frame, [42.5, 43.0], yFor);
  yearTicks(svg, frame, xFor, 6);

  const values = SERIES.urban.values;
  const d = values.map((v, i) => `${i === 0 ? "M" : "L"}${xFor(i).toFixed(2)},${yFor(v).toFixed(2)}`).join(" ");
  svg.append(node("path", { d, fill: "none", stroke: "var(--ink)", "stroke-width": 1.8, "stroke-linejoin": "round" }));
  const last = values[values.length - 1];
  svg.append(
    node("circle", { r: 3, fill: "var(--ink)", cx: xFor(YEARS.length - 1), cy: yFor(last) }),
    node(
      "text",
      { x: xFor(YEARS.length - 1) + 8, y: yFor(last) + 4, "font-size": 11, fill: "var(--ink)", "font-family": "IBM Plex Mono, monospace" },
      `${last.toFixed(1)}%`,
    ),
  );
}

/* ---------- the year under the pointer ---------- */
const readout = {
  year: document.querySelector<HTMLElement>('[data-readout="year"]'),
  internet: document.querySelector<HTMLElement>('[data-readout="internet"]'),
  mobile: document.querySelector<HTMLElement>('[data-readout="mobile"]'),
  gdp: document.querySelector<HTMLElement>('[data-readout="gdp"]'),
  urban: document.querySelector<HTMLElement>('[data-readout="urban"]'),
};

let shown = YEARS.length - 1;

function setYear(index: number) {
  const i = Math.max(0, Math.min(YEARS.length - 1, index));
  shown = i;
  const year = YEARS[i];
  if (readout.year) readout.year.textContent = String(year);
  if (readout.internet) readout.internet.textContent = `internet ${fmt.internet(SERIES.internet.values[i])}`;
  if (readout.mobile) readout.mobile.textContent = `mobile ${fmt.mobile(SERIES.mobile.values[i])}`;
  if (readout.gdp) readout.gdp.textContent = `GDP ${fmt.gdp(SERIES.gdp.values[i])}`;
  if (readout.urban) readout.urban.textContent = `urban ${fmt.urban(SERIES.urban.values[i])}`;

  if (wideSvg && cursor) {
    const x0 = Number(wideSvg.dataset.x0);
    const x1 = Number(wideSvg.dataset.x1);
    const frameTop = Number(wideSvg.dataset.y0);
    const frameBottom = Number(wideSvg.dataset.y1);
    const x = x0 + (i / (YEARS.length - 1)) * (x1 - x0);
    cursor.setAttribute("x1", String(x));
    cursor.setAttribute("x2", String(x));
    for (const key of ["internet", "mobile"] as const) {
      const dot = dots[key];
      if (!dot) continue;
      const value = SERIES[key].values[i];
      const y = frameBottom - (value / 110) * (frameBottom - frameTop);
      dot.setAttribute("cx", String(x));
      dot.setAttribute("cy", String(y));
    }
  }
}

function indexFromPointer(event: PointerEvent, element: HTMLElement) {
  const box = element.getBoundingClientRect();
  const ratio = (event.clientX - box.left) / box.width;
  return Math.round(ratio * (YEARS.length - 1));
}

for (const plot of document.querySelectorAll<HTMLElement>("[data-plot]")) {
  plot.addEventListener("pointermove", (event) => {
    setYear(indexFromPointer(event, plot));
    if (cursor) cursor.setAttribute("opacity", "1");
  });
  plot.addEventListener("pointerleave", () => {
    setYear(YEARS.length - 1);
    if (cursor) cursor.setAttribute("opacity", "0");
  });
}

const widePlot = document.querySelector<HTMLElement>('[data-plot="wide"]');
widePlot?.addEventListener("keydown", (event) => {
  const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
  if (step) {
    event.preventDefault();
    setYear(shown + step);
    if (cursor) cursor.setAttribute("opacity", "1");
  } else if (event.key === "Home") {
    event.preventDefault();
    setYear(0);
  } else if (event.key === "End") {
    event.preventDefault();
    setYear(YEARS.length - 1);
  }
});

drawWide();
drawGdp();
drawUrban();
setYear(YEARS.length - 1);

addEventListener("resize", () => setYear(shown));
