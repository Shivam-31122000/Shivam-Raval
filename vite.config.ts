import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";


// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: "/Shivam-Raval/",
  server: {
    host: "::",
    port: 8080,
    strictPort: true,
    hmr: {
      overlay: true,
    },
  },
  plugins: [react()].filter(Boolean),
  build: {
    chunkSizeWarningLimit: 1100,
    rollupOptions: {
      output: {
        // Long-lived vendor chunks; the 3D engine is only fetched by the lazy Experience.
        manualChunks(id) {
          if (id.includes("preload-helper") || id.includes("commonjsHelpers")) return "react";
          if (!id.includes("node_modules")) return undefined;
          if (/node_modules[\/](three|@react-three[\/](?:fiber|drei)|three-stdlib|three-mesh-bvh|troika-[^\/]+|maath|camera-controls|meshline|detect-gpu|suspend-react|its-fine|zustand|react-reconciler)[\/]/.test(id)) return "three";
          if (/node_modules[\/](react|react-dom|react-router|react-router-dom|@remix-run|scheduler)[\/]/.test(id)) return "react";
          if (/node_modules[\/](framer-motion|motion-dom|motion-utils|gsap|lenis)[\/]/.test(id)) return "motion";
          return undefined;
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
