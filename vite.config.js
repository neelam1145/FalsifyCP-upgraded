import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
const vercelPlugins = process.env.VERCEL ? [nitro()] : [];
export default defineConfig({
  plugins: [tanstackStart(), ...vercelPlugins, react()],
  environments: {
    client: {
      build: {
        rolldownOptions: {
          output: {
            manualChunks(id) {
              if (
                id.includes("@codemirror") ||
                id.includes("@uiw/react-codemirror") ||
                id.includes("@lezer")
              ) {
                return "codemirror";
              }
            },
          },
        },
      },
    },
  },
});
