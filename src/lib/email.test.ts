import { describe, expect, it } from "vitest";
import { isEmail, isGmail } from "./email";

describe("isEmail", () => {
	it("takes an address with a name, a domain and an ending", () => {
		expect(isEmail("ada@example.com")).toBe(true);
		expect(isEmail("ada@example")).toBe(false);
		expect(isEmail("ada example@x.com")).toBe(false);
		expect(isEmail("a@b@example.com")).toBe(false);
	});
});

describe("isGmail", () => {
	it("knows Gmail's two domains, whatever the case", () => {
		expect(isGmail("ada@gmail.com")).toBe(true);
		expect(isGmail(" Ada@Googlemail.COM ")).toBe(true);
	});

	it("leaves other addresses alone", () => {
		expect(isGmail("ada@outlook.com")).toBe(false);
		expect(isGmail("ada@gmail.com.tr")).toBe(false);
		expect(isGmail("gmail.com@example.com")).toBe(false);
	});
});
