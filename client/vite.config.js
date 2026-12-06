import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Vite dev server config. Runs the React app on port 5173.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});
