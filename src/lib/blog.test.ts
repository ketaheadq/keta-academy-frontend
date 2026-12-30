import { describe, expect, it } from "vitest";
import { istanbulDay, postAge } from "./blog";

describe("postAge", () => {
	// 30 December 2026, 10:00 in Turkey.
	const today = istanbulDay(Date.parse("2026-12-30T07:00:00Z"));

	it("says Bugün for a post of the same day in Turkey", () => {
		expect(postAge("2026-12-30T05:00:00Z", today)).toBe("Bugün");
		// 00:30 in Turkey is still the day before in UTC.
		expect(postAge("2026-12-29T21:30:00Z", today)).toBe("Bugün");
	});

	it("says Dün for the day before, however few hours ago", () => {
		expect(postAge("2026-12-29T20:30:00Z", today)).toBe("Dün");
	});

	it("counts days for a week, then gives the date", () => {
		expect(postAge("2026-12-24T09:00:00Z", today)).toBe("6 gün önce");
		expect(postAge("2026-12-23T09:00:00Z", today)).toBe("23 Aralık 2026");
	});

	it("never calls a post from the future anything but Bugün", () => {
		expect(postAge("2026-12-31T09:00:00Z", today)).toBe("Bugün");
	});

	it("gives nothing for a date that can't be read", () => {
		expect(postAge("yok", today)).toBe("");
	});
});
