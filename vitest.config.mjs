import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { transformWithEsbuild } from "vite";
import path from "node:path";

function jsAsJsxPlugin() {
  return {
    name: "treat-js-files-as-jsx",
    async transform(code, id) {
      if (!id.match(/\/(app|components|lib|tests)\/.*\.js$/)) return null;
      return transformWithEsbuild(code, id, {
        loader: "jsx",
        jsx: "automatic",
      });
    },
  };
}

export default defineConfig({
  plugins: [jsAsJsxPlugin(), react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.js"],
    globals: true,
    include: ["tests/**/*.test.{js,jsx}"],
  },
});
