import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: "/personal-priorities/",
  server: {
    port: parseInt("3604", 10) || 5173,
  },
});
