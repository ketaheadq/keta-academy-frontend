import { describe, expect, it } from "vitest";
import { denemeSayilir, haftaDurumu } from "./puan";

// 2026-12-28 is a Monday.
const TODAY = "2026-12-30";

describe("haftaDurumu", () => {
	it("is empty for a new member", () => {
		expect(haftaDurumu([], TODAY)).toEqual({ gunler: Array(7).fill(false), bugun: 2, seri: 0 });
	});

	it("marks this week's days, Monday first, and leaves last Sunday out", () => {
		const { gunler } = haftaDurumu(["2026-12-27", "2026-12-28", "2026-12-30"], TODAY);
		expect(gunler).toEqual([true, false, true, false, false, false, false]);
	});

	it("keeps the streak of full weeks while this week is still short", () => {
		const twoWeeks = ["14", "15", "20", "21", "23", "27"].map((d) => `2026-12-${d}`);
		expect(haftaDurumu([...twoWeeks, "2026-12-28"], TODAY).seri).toBe(2);
	});

	it("adds this week once it reaches the goal, across the new year", () => {
		const days = [
			"2026-12-22",
			"2026-12-24",
			"2026-12-26",
			"2026-12-28",
			"2026-12-31",
			"2027-01-01",
		];
		expect(haftaDurumu(days, "2027-01-02").seri).toBe(2);
	});

	it("breaks on a week below the goal and counts a repeated day once", () => {
		const days = [
			"2026-12-14",
			"2026-12-15",
			"2026-12-16",
			"2026-12-22",
			"2026-12-22",
			"2026-12-23",
		];
		expect(haftaDurumu(days, TODAY).seri).toBe(0);
	});
});

describe("denemeSayilir", () => {
	it("needs 80% of the questions answered", () => {
		expect(denemeSayilir(16, 20)).toBe(true);
		expect(denemeSayilir(15, 20)).toBe(false);
		expect(denemeSayilir(0, 0)).toBe(false);
	});
});
