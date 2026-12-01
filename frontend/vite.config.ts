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
    // Proxies `/api` to the standalone `backend/` server in dev so session cookies stay same-origin.
    proxy: {
      "/api": {
        target:
          process.env["VITE_API_PROXY_TARGET"] ||
          process.env["BACKEND_API_URL"] ||
          "http://127.0.0.1:3001",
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
      "@": path.resolve(process.cwd()),
      "@frontend": path.resolve(process.cwd(), "src"),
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
      srcDirectory: ".",
      router: {
        routesDirectory: "./src/routes",
        generatedRouteTree: "./routeTree.gen.ts",
      },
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
