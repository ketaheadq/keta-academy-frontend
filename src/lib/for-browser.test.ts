import { describe, expect, it } from "vitest";
import { forBrowser } from "./for-browser";

describe("forBrowser", () => {
	it("drops storage details and edit dates at any depth, and keeps the rest", () => {
		const lesson = {
			title: "Üslü ifadeler",
			publishedAt: "2026-01-01",
			updatedAt: "2026-01-02",
			SEO: { metaTitle: "x" },
			attachments: [{ name: "a.pdf", url: "/a.pdf", ext: ".pdf", size: 12, hash: "h", mime: "m" }],
			content: [{ type: "image", image: { url: "/i.png", width: 1, formats: {} }, children: [] }],
		};
		expect(forBrowser([lesson])).toEqual([
			{
				title: "Üslü ifadeler",
				publishedAt: "2026-01-01",
				attachments: [{ name: "a.pdf", url: "/a.pdf", ext: ".pdf", size: 12 }],
				content: [{ type: "image", image: { url: "/i.png", width: 1 }, children: [] }],
			},
		]);
	});

	it("leaves plain values alone", () => {
		expect(forBrowser(null)).toBeNull();
		expect(forBrowser("a")).toBe("a");
	});
});
