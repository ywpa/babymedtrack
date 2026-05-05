import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.js",
      registerType: "autoUpdate",
      injectRegister: "auto",
      includeAssets: ["favicon.svg", "apple-touch-icon.png"],
      manifest: {
        id: "/",
        name: "BabyMedTrack",
        short_name: "BabyMedTrack",
        description:
          "A calm medication and feeding tracker for infants with complex medical needs.",
        theme_color: "#dceadf",
        background_color: "#f7f4ec",
        display: "standalone",
        display_override: ["standalone", "minimal-ui"],
        orientation: "any",
        start_url: "/",
        scope: "/",
        categories: ["medical", "health", "productivity"],
        prefer_related_applications: false,
        shortcuts: [
          {
            name: "Today dashboard",
            short_name: "Today",
            url: "/",
            description: "Open today's medications and feeds"
          },
          {
            name: "Reminders",
            short_name: "Reminders",
            url: "/reminders",
            description: "Open reminder and Android tablet setup"
          },
          {
            name: "Caregiver handoff",
            short_name: "Handoff",
            url: "/handoff",
            description: "Open the caregiver handoff summary"
          }
        ],
        icons: [
          {
            src: "/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any maskable"
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable"
          }
        ]
      },
      devOptions: {
        enabled: true
      }
    })
  ],
  server: {
    proxy: {
      "/api": "http://localhost:4000"
    }
  }
});
