import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

export default defineConfig(({ mode }) => ({
  plugins: [react()],

  // Replaced at build time; read through src/config/appConfig.js.
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version)
  },

  // In development, calls to /api are forwarded to the Express server,
  // so the browser never needs to know the backend's port (and no CORS issues).
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5000"
    }
  },

  // Production only: remove console.log/debug calls but keep console.error/warn.
  esbuild: mode === "production" ? { pure: ["console.log", "console.debug"] } : {},

  build: {
    target: "es2020",
    chunkSizeWarningLimit: 300,
    rollupOptions: {
      output: {
        // Code splitting, part 2: libraries change far less often than our code.
        // Putting them in their own files lets the browser keep them cached
        // across deployments (each page is already its own chunk via React.lazy).
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          redux: ["@reduxjs/toolkit", "react-redux"],
          http: ["axios"]
        }
      }
    }
  }
}));
