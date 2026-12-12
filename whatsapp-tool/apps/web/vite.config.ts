import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Where the built dashboard lives. Behind a forwarding website it is opened at
 * /whatsapp-automation-tool/ (the website forwards that path to the tool), so every built asset
 * and API call is prefixed with it. The tool's own address serves the same prefix too (and its
 * root keeps working), so one build fits both.
 */
const PRODUCTION_BASE = "/whatsapp-automation-tool/";

// The dashboard talks to the API on :4000 in development; /api and /ws are
// proxied so the browser sees a single origin. Development stays at the root.
export default defineConfig(({ command }) => ({
  base: command === "build" ? PRODUCTION_BASE : "/",
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": { target: "http://localhost:4000", changeOrigin: true, rewrite: (p) => p.replace(/^\/api/, "") },
      "/ws": { target: "ws://localhost:4000", ws: true },
    },
  },
}));
