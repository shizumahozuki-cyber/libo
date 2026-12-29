import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { cpSync, createReadStream, existsSync } from "node:fs";

/**
 * LIBO prototype build: the real LIBO screens (src/) bundled as a single-page app with a
 * local demo backend, for the Android APK. Next.js-only modules are swapped for small shims.
 */
const root = path.resolve(__dirname, "..");
const maps = path.join(root, "public/map");
/** The app and the prototype share one copy of the map files. */
const mapFiles = {
  name: "libo-map-files",
  configureServer: (server: import("vite").ViteDevServer) =>
    void server.middlewares.use("/map", (req, res, next) => {
      const file = path.join(maps, path.basename((req.url ?? "").split("?")[0]!));
      if (!file.endsWith(".pmtiles") || !existsSync(file)) return next();
      createReadStream(file).pipe(res);
    }),
  writeBundle: () => cpSync(maps, path.resolve(__dirname, "dist/map"), { recursive: true }),
};
export default defineConfig({
  root: __dirname,
  base: "/",
  plugins: [react(), tailwindcss(), mapFiles],
  resolve: {
    alias: [
      { find: "@/lib/api", replacement: path.resolve(__dirname, "src/mock/api.ts") },
      { find: "@/lib/save-file", replacement: path.resolve(__dirname, "src/shims/save-file.ts") },
      { find: "@/lib/public-url", replacement: path.resolve(__dirname, "src/shims/public-url.ts") },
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
  },
  server: { fs: { allow: [root] } },
  build: { target: "es2022", outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 2000 },
});
