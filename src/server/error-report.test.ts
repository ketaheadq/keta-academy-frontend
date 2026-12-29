import { expect, it } from "vitest";
import { maskPath, maskPrivate } from "./error-report";

it("masks what a visitor may have typed", () => {
	const masked = maskPrivate(
		'Bad value "Ayşe Yılmaz" for ayse@example.com, +90 532 000 00 00, key a1b2c3d4e5f6a7b8c9d0e1f2',
	);
	expect(masked).toBe('Bad value "…" for [e-posta] [sayı], key [anahtar]');
});

it("keeps a report's key and the query out of a page address", () => {
	expect(maskPath("/rapor/a1b2c3/veli?x=1")).toBe("/rapor/[key]/veli");
});
