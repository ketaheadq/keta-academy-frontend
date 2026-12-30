import { describe, expect, it } from "vitest";
import { codeEmail } from "./eposta-kodu-iletisi";

describe("codeEmail", () => {
	it("carries the code in both versions", () => {
		const { text, html } = codeEmail("042917", "verify");
		expect(text.split("\n")).toContain("042917");
		expect(html).toContain(">042917<");
	});

	it("has nothing to click or to load from elsewhere", () => {
		for (const use of ["verify", "move", "reset"] as const) {
			const { html, text } = codeEmail("042917", use);
			expect(html).not.toMatch(/<a\b|<link\b|<script\b|<style\b|url\(|https?:/i);
			expect(text).not.toMatch(/https?:/i);
		}
	});

	it("carries its only picture, the logo, inside the e-mail", () => {
		const { html, attachments } = codeEmail("042917", "verify");
		const pictures = html.match(/<img\b[^>]*>/g) ?? [];
		expect(pictures).toHaveLength(1);
		expect(pictures[0]).toContain(`src="cid:${attachments[0].cid}"`);
		expect(Buffer.from(attachments[0].content, "base64").subarray(1, 4).toString()).toBe("PNG");
	});

	it("has no dark areas for a mail app's dark mode to turn grey", () => {
		const { html } = codeEmail("042917", "verify");
		const fills = [...html.matchAll(/background-color:(#[0-9a-f]{6})/g)].map((match) => match[1]);
		expect(fills.length).toBeGreaterThan(0);
		for (const fill of fills) expect(Number.parseInt(fill.slice(1, 3), 16)).toBeGreaterThan(0xe0);
	});

	it("says which of the three things the code does", () => {
		expect(codeEmail("042917", "verify").subject).toContain("doğrulama");
		expect(codeEmail("042917", "move").subject).toContain("değişikliği");
		expect(codeEmail("042917", "move").text).toContain("taşımak");
		expect(codeEmail("042917", "reset").subject).toContain("şifre");
		expect(codeEmail("042917", "reset").text).toContain("şifren değişmez");
	});
});
