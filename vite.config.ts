import { defineConfig } from "vite";
import { cfg } from "./src/config";
export default defineConfig({
  base: new URL(cfg.url).pathname,
  plugins: [
    {
      name: "card",
      transformIndexHtml(html) {
        return html
          .replaceAll("@title", cfg.title)
          .replaceAll("@share", cfg.share)
          .replaceAll("@desc", cfg.description)
          .replaceAll("@url", cfg.url);
      },
    },
  ],
});
