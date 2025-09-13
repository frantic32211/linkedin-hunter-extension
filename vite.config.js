import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import { copyFileSync, cpSync } from "fs";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "copy-manifest-and-assets",
      closeBundle() {
        // Copy manifest.json
        copyFileSync("manifest.json", "dist/manifest.json");
        // Copy icons folder if exists
        try {
          cpSync("icons", "dist/icons", { recursive: true });
        } catch (err) {
          console.log("No icons folder found, skipping copy.");
        }
      },
    },
  ],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
      },
      output: {
        entryFileNames: `assets/[name].js`,
        chunkFileNames: `assets/[name].js`,
        assetFileNames: `assets/[name].[ext]`
      }
    }
  }
});
