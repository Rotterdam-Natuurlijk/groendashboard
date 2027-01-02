import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import path from "node:path";

// Single-file build: het hele dashboard (React + data + grafieken) in één HTML-bestand.
// Gebruik: npm run build:single  ->  app/dist-single/index.html
// Let op: alleen de hoofddashboard (index.html); kap-calculator.html zit hier niet in.
export default defineConfig({
  base: "./",
  plugins: [react(), viteSingleFile()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "dist-single",
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 5000,
    rollupOptions: {
      input: path.resolve(__dirname, "index.html"),
    },
  },
});
