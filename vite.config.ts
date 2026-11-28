/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // One SPA bundle (OpenUI + markdown + supabase) is ~250 kB gzipped; Leaflet and the mock layer are split out.
  build: { chunkSizeWarningLimit: 1000 },
  test: {
    environment: "jsdom",
  },
});
