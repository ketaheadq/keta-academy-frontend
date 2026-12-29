import { describe, expect, it } from "vitest";
import { usernameProblem } from "./account";

describe("usernameProblem", () => {
	it("accepts an ordinary name, spaces and Turkish letters included", () => {
		expect(usernameProblem("Ayşe Yılmaz")).toBeNull();
		expect(usernameProblem("  ali  ")).toBeNull();
	});

	it("counts the length without the spaces around it", () => {
		expect(usernameProblem("  ab  ")).toMatch(/en az 3/);
		expect(usernameProblem("a".repeat(31))).toMatch(/en fazla 30/);
		expect(usernameProblem("a".repeat(30))).toBeNull();
	});

	it("refuses a name shaped like an e-mail address", () => {
		expect(usernameProblem("ali@example.com")).toMatch(/@/);
	});
});
