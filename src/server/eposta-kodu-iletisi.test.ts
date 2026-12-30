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
			expect(html).not.toMatch(/<a\b|<link\b|<script\b|<style\b|url\(|https?:/i);
			expect(text).not.toMatch(/https?:/i);
		}
	});

	it("carries its only picture, the logo, inside the e-mail", () => {
		const { html, attachments } = codeEmail("042917", false);
		const pictures = html.match(/<img\b[^>]*>/g) ?? [];
		expect(pictures).toHaveLength(1);
		expect(pictures[0]).toContain(`src="cid:${attachments[0].cid}"`);
		expect(Buffer.from(attachments[0].content, "base64").subarray(1, 4).toString()).toBe("PNG");
	});

	it("has no dark areas for a mail app's dark mode to turn grey", () => {
		const { html } = codeEmail("042917", false);
		const fills = [...html.matchAll(/background-color:(#[0-9a-f]{6})/g)].map((match) => match[1]);
		expect(fills.length).toBeGreaterThan(0);
		for (const fill of fills) expect(Number.parseInt(fill.slice(1, 3), 16)).toBeGreaterThan(0xe0);
	});

	it("says which of the two things the code does", () => {
		expect(codeEmail("042917", false).subject).toContain("doğrulama");
		expect(codeEmail("042917", true).subject).toContain("değişikliği");
		expect(codeEmail("042917", true).text).toContain("taşımak");
	});
});
