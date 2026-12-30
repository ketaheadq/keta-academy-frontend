import { describe, expect, it } from "vitest";
import { codeEmail } from "./eposta-kodu-iletisi";

describe("codeEmail", () => {
	it("carries the code in both versions", () => {
		const { text, html } = codeEmail("042917", false);
		expect(text.split("\n")).toContain("042917");
		expect(html).toContain(">042917<");
	});

	it("has nothing to click or to load from elsewhere", () => {
		for (const moving of [false, true]) {
			const { html, text } = codeEmail("042917", moving);
			expect(html).not.toMatch(/<a\b|<img\b|<link\b|<script\b|url\(|https?:/i);
			expect(text).not.toMatch(/https?:/i);
		}
	});

	it("says which of the two things the code does", () => {
		expect(codeEmail("042917", false).subject).toContain("doğrulama");
		expect(codeEmail("042917", true).subject).toContain("değişikliği");
		expect(codeEmail("042917", true).text).toContain("taşımak");
	});
});
