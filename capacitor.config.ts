import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.biztrack.app",
  appName: "BizTrack",
  webDir: "public",
  server: {
    url: "https://biztrack-kr3o.vercel.app",
    cleartext: false,
  },
};

export default config;
