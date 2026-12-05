import type { CapacitorConfig } from "@capacitor/cli";

export default {
  appId: "com.medhaneeka.obelisk",
  appName: "Obelisk",
  webDir: "dist",
  backgroundColor: "#0c1013",
  plugins: {
    StatusBar: { style: "DARK", overlaysWebView: true },
    SystemBars: { style: "DARK", initialViewportFitValueHint: "cover", insetsHandling: "css" },
  },
} satisfies CapacitorConfig;
