import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig(({ command }) => ({
  server: {
    host: "::",
    port: 8080,
    // The standalone API lives in `backend/`. Proxying keeps `/api` same-origin in
    // the browser, so the admin session cookie is sent without CORS exceptions.
    proxy: {
      "/api": {
        target: process.env["BACKEND_API_URL"] || "http://127.0.0.1:3001",
        changeOrigin: false,
      },
    },
  },
  css: {
    transformer: "lightningcss",
  },
  resolve: {
    tsconfigPaths: true,
    alias: {
      "@": path.resolve(process.cwd(), "frontend"),
      "@frontend": path.resolve(process.cwd(), "frontend"),
      "@backend": path.resolve(process.cwd(), "backend"),
    },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      // All UI source (routes, router, start, SSR entry, styles) lives in `frontend/`.
      srcDirectory: "frontend",
      server: { entry: "server" },
    }),
    ...(command === "build"
      ? [
          nitro({
            defaultPreset: process.env["VERCEL"] ? "vercel" : "node-server",
          }),
        ]
      : []),
    viteReact(),
  ],
}));
