import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const revision = process.env.GITHUB_SHA?.slice(0, 7) ?? "local";
const buildDate = new Date().toISOString().slice(0, 10);

export default defineConfig({
  base: "./",
  plugins: [react()],
  define: {
    __BUILD__: JSON.stringify(`${revision} · ${buildDate}`),
  },
});
