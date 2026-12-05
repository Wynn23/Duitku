import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.duitku.app",
  appName: "Duitku",
  webDir: "dist",
  android: {
    allowMixedContent: false,
  },
};

export default config;
