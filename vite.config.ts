import { defineConfig } from "vite";
import { readFileSync } from "node:fs";

// One place for the place name: edit site.json and both the page and the OG card follow.
const { place } = JSON.parse(readFileSync("site.json", "utf8")) as { place: string };

export default defineConfig({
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
