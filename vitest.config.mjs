import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** @param {string} relative */
const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
	resolve: {
		alias: {
			"@": path("./src"),
			// The real package throws outside a React server build.
			"server-only": path("./node_modules/server-only/empty.js"),
		},
	},
	test: { include: ["src/**/*.test.ts"] },
});
