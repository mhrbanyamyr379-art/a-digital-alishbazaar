import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests exercise mocked handlers, not TanStack's generated RPC transport.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: { maxWorkers: 2 },
});