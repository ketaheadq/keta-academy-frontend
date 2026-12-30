import { describe, expect, it } from "vitest";
import { catalogPath, lessonPath, parseCatalogFilters, sameCourse } from "./catalog";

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

describe("lessonPath", () => {
	it("puts a lesson under its course", () => {
		expect(lessonPath("9-sinif-fizik", "vektörler")).toBe("/dersler/9-sinif-fizik/vekt%C3%B6rler");
	});

	it("knows a course's pages from a grade's", () => {
		expect(sameCourse("/dersler/9-sinif-fizik", "/dersler/9-sinif-fizik/vektorler")).toBe(true);
		expect(sameCourse("/dersler/9-sinif-fizik/a", "/dersler/9-sinif-fizik/b")).toBe(true);
		expect(sameCourse("/dersler/9-sinif-fizik/a", "/dersler/9-sinif-kimya/a")).toBe(false);
		expect(sameCourse("/dersler/9-sinif", "/dersler/9-sinif/fizik")).toBe(false);
		expect(sameCourse("/dersler", "/dersler")).toBe(false);
	});
});
