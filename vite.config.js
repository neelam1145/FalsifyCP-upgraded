import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [tanstackStart(), react()],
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
