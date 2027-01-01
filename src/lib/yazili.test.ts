import { describe, expect, it } from "vitest";
import { schoolYear, siradakiYazili, sonrakiDegisim } from "./yazili";

const answer = (date: Date) => JSON.stringify([schoolYear(date), siradakiYazili(date)]);

describe("sonrakiDegisim", () => {
	it("is the day the school year or the next yazılı changes, all year round", () => {
		for (let day = 0; day < 730; day++) {
			const date = new Date(2026, 0, 1 + day, 12);
			const next = sonrakiDegisim(date);
			expect(next > date, `${date}`).toBe(true);
			expect(answer(new Date(next.getTime() - 1)), `until ${next}`).toBe(answer(date));
			expect(answer(next), `from ${next}`).not.toBe(answer(date));
		}
	});
});
