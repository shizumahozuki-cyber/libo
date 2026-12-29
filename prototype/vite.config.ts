import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

/**
 * LIBO prototype build: the real LIBO screens (src/) bundled as a single-page app with a
 * local demo backend, for the Android APK. Next.js-only modules are swapped for small shims.
 */
const root = path.resolve(__dirname, "..");
export default defineConfig({
  root: __dirname,
  base: "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: "@/lib/api", replacement: path.resolve(__dirname, "src/mock/api.ts") },
      { find: "@/lib/analytics-client", replacement: path.resolve(__dirname, "src/mock/analytics-client.ts") },
      { find: "@", replacement: path.resolve(root, "src") },
      { find: /^next\/link$/, replacement: path.resolve(__dirname, "src/shims/next-link.tsx") },
      { find: /^next\/navigation$/, replacement: path.resolve(__dirname, "src/shims/next-navigation.ts") },
      { find: /^next\/dynamic$/, replacement: path.resolve(__dirname, "src/shims/next-dynamic.tsx") },
      { find: /^server-only$/, replacement: path.resolve(root, "tests/support/server-only.ts") },
    ],
    dedupe: ["react", "react-dom"],
  },
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
    "process.env.NEXT_PUBLIC_MAP_PROVIDER": JSON.stringify("leaflet-raster"),
    "process.env.NEXT_PUBLIC_MAP_TILE_URL": JSON.stringify(""),
    "process.env.NEXT_PUBLIC_MAP_ATTRIBUTION": JSON.stringify(""),
  },
  server: { fs: { allow: [root] } },
  build: { outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 2000 },
});
