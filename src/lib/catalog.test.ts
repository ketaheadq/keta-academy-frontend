import { describe, expect, it } from "vitest";
import { catalogPath, parseCatalogFilters } from "./catalog";

describe("catalogPath", () => {
	it("gives a grade, and a grade with a subject, a page of their own", () => {
		expect(catalogPath({})).toBe("/dersler");
		expect(catalogPath({ sinif: 9 })).toBe("/dersler/9-sinif");
		expect(catalogPath({ sinif: 9, ders: "fen-bilimleri" })).toBe("/dersler/9-sinif/fen-bilimleri");
	});

	it("keeps a search, and a subject without a grade, as a query", () => {
		expect(catalogPath({ ders: "matematik" })).toBe("/dersler?ders=matematik");
		expect(catalogPath({ sinif: 9, ders: "matematik", q: "üslü" })).toBe(
			"/dersler?sinif=9&ders=matematik&q=%C3%BCsl%C3%BC",
		);
	});
});

describe("parseCatalogFilters", () => {
	it("ignores a grade outside 5–12", () => {
		expect(parseCatalogFilters({ sinif: "4" }).sinif).toBeNull();
		expect(parseCatalogFilters({ sinif: "12", ders: " kimya " })).toEqual({
			sinif: 12,
			ders: "kimya",
			q: "",
		});
	});
});
