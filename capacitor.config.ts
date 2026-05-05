import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.babymedtrack.app",
  appName: "BabyMedTrack",
  webDir: "dist",
  bundledWebRuntime: false,
  server: {
    cleartext: true
  },
  android: {
    backgroundColor: "#f7f4ec",
    allowMixedContent: true
  }
};

export default config;
