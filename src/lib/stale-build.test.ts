import { describe, expect, it, vi } from "vitest";
import { isStaleBuildError, reloadOnceForStaleBuild } from "./stale-build";

function memoryStorage() {
	const data = new Map<string, string>();
	return {
		getItem: (key: string) => data.get(key) ?? null,
		setItem: (key: string, value: string) => void data.set(key, value),
	};
}

const turbopack = new Error(
	"Module 81851 was instantiated because it was required from module 29074, but the module factory is not available.",
);

describe("isStaleBuildError", () => {
	it("knows the errors of a page left over from an earlier build", () => {
		expect(isStaleBuildError(turbopack)).toBe(true);
		expect(isStaleBuildError(Object.assign(new Error("x"), { name: "ChunkLoadError" }))).toBe(true);
		expect(isStaleBuildError(new Error("Loading chunk 123 failed."))).toBe(true);
		expect(
			isStaleBuildError(new TypeError("Failed to fetch dynamically imported module: /a.js")),
		).toBe(true);
	});

	it("leaves every other error alone", () => {
		expect(isStaleBuildError(new TypeError("c.toSorted is not a function"))).toBe(false);
		expect(isStaleBuildError(null)).toBe(false);
	});
});

describe("reloadOnceForStaleBuild", () => {
	it("reloads once, and lets a second failure on the same page through", () => {
		const storage = memoryStorage();
		const reload = vi.fn();
		const options = { storage, path: "/dersler/10-sinif-fizik", reload };
		expect(reloadOnceForStaleBuild(turbopack, { ...options, now: 1_000 })).toBe(true);
		expect(reloadOnceForStaleBuild(turbopack, { ...options, now: 5_000 })).toBe(false);
		expect(reload).toHaveBeenCalledTimes(1);
		// Later, or on another page, it is a new case.
		expect(reloadOnceForStaleBuild(turbopack, { ...options, now: 60_000 })).toBe(true);
		expect(reloadOnceForStaleBuild(turbopack, { ...options, path: "/", now: 61_000 })).toBe(true);
	});

	it("never reloads for other errors or without storage", () => {
		const reload = vi.fn();
		expect(
			reloadOnceForStaleBuild(new Error("boom"), {
				storage: memoryStorage(),
				path: "/",
				now: 0,
				reload,
			}),
		).toBe(false);
		expect(reloadOnceForStaleBuild(turbopack, { storage: null, path: "/", now: 0, reload })).toBe(
			false,
		);
		expect(reload).not.toHaveBeenCalled();
	});
});
