// Writes the real built sizes into the page, so the numbers section can never drift.
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";

const assets = "dist/assets";
const files = readdirSync(assets);
const css = files.find((f) => f.endsWith(".css"));
const jsFiles = files.filter((f) => f.endsWith(".js"));
const js = jsFiles.find((f) => /^index-/.test(f)) ?? jsFiles[0];
const motion = jsFiles.find((f) => /^motion-/.test(f));

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} kB`;
const size = (f) => statSync(`${assets}/${f}`).size;
const gz = (f) => gzipSync(readFileSync(`${assets}/${f}`)).length;

const cssRaw = kb(size(css));
const cssGz = kb(gz(css));
const jsRaw = kb(size(js));
const jsGz = kb(gz(js));
const motionRaw = motion ? kb(size(motion)) : "0 kB";
const motionGz = motion ? kb(gz(motion)) : "0 kB";

const path = "dist/index.html";
let html = readFileSync(path, "utf8");
html = html.replace(/<span data-metric="css">[^<]*<\/span>/g, `<span data-metric="css">${cssRaw}</span>`);
html = html.replace(/<span data-metric="css-detail">[^<]*<\/span>/g, `<span data-metric="css-detail">${cssRaw}, ${cssGz} gzipped</span>`);
html = html.replace(/<span data-metric="js-detail">[^<]*<\/span>/g, `<span data-metric="js-detail">${jsRaw} (${jsGz} gzipped) on load, then ${motionRaw} (${motionGz} gzipped) once the page is up</span>`);
writeFileSync(path, html);

console.log(`css ${cssRaw} (${cssGz} gz) · js ${jsRaw} (${jsGz} gz)`);
