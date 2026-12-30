import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

// https://vitejs.dev/config/
export default defineConfig({
  // Relative URLs so the built demo runs from any folder (e.g. a hosted artifact).
  base: "./",
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        bottle: resolve(__dirname, "bottle.html"),
        portal: resolve(__dirname, "portal.html"),
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
  },
})
