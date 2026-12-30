import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { lookSaver } from "./scripts/look-saver.ts";

export default defineConfig({ plugins: [react(), lookSaver()] });
