import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

// GitHub Pages project site: https://<org>.github.io/groendashboard/
// Override with VITE_BASE when building for another location.
const base = process.env.VITE_BASE ?? "/groendashboard/";

export default defineConfig({
  base,
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // The dashboard embeds ~350 KB of council data; keep chunks readable.
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.html"),
        "kap-calculator": path.resolve(__dirname, "kap-calculator.html"),
      },
    },
  },
});
