import { defineConfig } from "vite";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

/* One place for the place name: edit site.json and both the page and the OG card follow. */
const { place } = JSON.parse(readFileSync("site.json", "utf8")) as { place: string };

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/* Every folder under work/ that carries an index.html is a page of its own, so a new piece
   is a new folder and nothing else: no list to keep in step with the directory. Each entry
   gets its own bundle, and the fonts are shared by content hash. */
const workPages = Object.fromEntries(
  readdirSync(new URL("./work", import.meta.url), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => [`work-${entry.name}`, page(`./work/${entry.name}/index.html`)])
    .filter(([, file]) => existsSync(file as string)),
);

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: page("./index.html"),
        notfound: page("./404.html"),
        ...workPages,
      },
    },
  },
  plugins: [
    {
      name: "place-token",
      transformIndexHtml(html: string) {
        return html
          .replaceAll("%PLACE%", place)
          .replaceAll("%PLACE_LC%", place.toLowerCase());
      },
    },
  ],
});
