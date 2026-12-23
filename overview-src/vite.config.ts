import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// Builds overview.js, overview.css and the font. The site's own pages load them, there is no page here.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    assetsInlineLimit: 0,
    cssCodeSplit: false,
    modulePreload: false,
    rolldownOptions: {
      input: "src/main.tsx",
      output: {
        format: "iife",
        entryFileNames: "overview.js",
        assetFileNames: (a) =>
          a.names[0]?.endsWith(".css") ? "overview.css" : "geist.woff2",
      },
    },
  },
  resolve: { alias: { "@": resolve(import.meta.dirname, "./src") } },
})
