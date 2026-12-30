import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { KonuAnalizi } from "@/components/features/deneme/konu-analizi";

/**
 * Methods some visitors' browsers lack (Safari before 16, older Android WebViews, in-app
 * browsers) and Next.js does not polyfill. A page that calls one breaks for them with
 * "x.toSorted is not a function". Use `slice().sort()`, `slice().reverse()` and friends.
 */
const MISSING_IN_OLDER_BROWSERS =
	/\.(toSorted|toReversed|toSpliced|findLast|findLastIndex|groupBy|withResolvers|fromAsync)\(/;

const SRC = fileURLToPath(new URL("..", import.meta.url));

function sourceFiles(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) return sourceFiles(path);
		return /\.(ts|tsx)$/.test(name) && !/\.test\.ts$/.test(name) ? [path] : [];
	});
}

describe("code that can reach the browser", () => {
	it("uses no array or object methods that older browsers lack", () => {
		const offenders = sourceFiles(SRC)
			.filter((path) => !relative(SRC, path).startsWith("server/"))
			.filter((path) => {
				const code = readFileSync(path, "utf8");
				return !code.includes('import "server-only"') && MISSING_IN_OLDER_BROWSERS.test(code);
			})
			.map((path) => relative(SRC, path));
		expect(offenders).toEqual([]);
	});
});

describe("KonuAnalizi in a browser without toSorted", () => {
	const saved = Object.getOwnPropertyDescriptor(Array.prototype, "toSorted");

	beforeEach(() => {
		delete (Array.prototype as { toSorted?: unknown }).toSorted;
	});
	afterEach(() => {
		if (saved) Object.defineProperty(Array.prototype, "toSorted", saved);
	});

	it("renders the weakest topic first", () => {
		const html = renderToStaticMarkup(
			createElement(KonuAnalizi, {
				konular: [
					{ slug: "uslu", ad: "Üslü ifadeler", toplam: 4, dogru: 3, oran: 75 },
					{ slug: "karekok", ad: "Kareköklü ifadeler", toplam: 4, dogru: 1, oran: 25 },
					{ slug: "diger", ad: "Diğer", toplam: 2, dogru: 0, oran: 0 },
				],
			}),
		);
		expect(html.indexOf("Kareköklü ifadeler")).toBeLessThan(html.indexOf("Üslü ifadeler"));
		expect(html).not.toContain("Diğer");
	});
});
