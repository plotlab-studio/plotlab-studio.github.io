import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// For the repository named YOUR_GITHUB_USERNAME.github.io, keep base as "/".
export default defineConfig({
  plugins: [react()],
  base: "/",
});