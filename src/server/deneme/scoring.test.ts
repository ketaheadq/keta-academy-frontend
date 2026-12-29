import { describe, expect, it } from "vitest";
import { parseAnswers, type QuestionForScoring, scoreExam, weakestTopics } from "./scoring";

const questions = (count: number, options: number, konu?: QuestionForScoring["konu"]) =>
	Array.from({ length: count }, () => ({
		dogruSecenek: "A" as const,
		secenekler: Array.from({ length: options }),
		konu,
	}));
/** The first `right` answers are right, the next `wrong` ones wrong, the rest blank. */
const answers = (right: number, wrong: number) =>
	Object.fromEntries(
		Array.from({ length: right + wrong }, (_, i) => [i, i < right ? "A" : "B"] as const),
	);

describe("net", () => {
	it("takes one right answer for three wrong ones with four options (LGS)", () => {
		const score = scoreExam(questions(20, 4), answers(12, 6));
		expect(score).toMatchObject({ dogru: 12, yanlis: 6, bos: 2, net: 10, soruSayisi: 20 });
	});

	it("takes one right answer for four wrong ones with five options (TYT)", () => {
		expect(scoreExam(questions(40, 5), answers(30, 8)).net).toBe(28);
	});

	it("is rounded to two decimals", () => {
		expect(scoreExam(questions(20, 4), answers(10, 1)).net).toBe(9.67);
	});

	it("can go below zero, and a blank costs nothing", () => {
		expect(scoreExam(questions(10, 4), answers(0, 6)).net).toBe(-2);
		expect(scoreExam(questions(10, 4), {})).toMatchObject({ bos: 10, net: 0 });
	});

	it("counts an option the question does not have as blank", () => {
		expect(scoreExam(questions(1, 4), { 0: "E" })).toMatchObject({ yanlis: 0, bos: 1, net: 0 });
	});
});

describe("topics", () => {
	const kare = { id: 1, ad: "Kareköklü İfadeler", slug: "karekoklu" };
	const us = { id: 2, ad: "Üslü İfadeler", slug: "uslu" };
	const { konular } = scoreExam(
		[...questions(3, 4, kare), ...questions(2, 4, us), ...questions(1, 4)],
		{ 0: "A", 1: "B", 3: "A", 4: "A" },
	);

	it("counts the right answers of each topic", () => {
		expect(konular).toEqual([
			{ slug: "karekoklu", ad: kare.ad, toplam: 3, dogru: 1, oran: 33 },
			{ slug: "uslu", ad: us.ad, toplam: 2, dogru: 2, oran: 100 },
			{ slug: "diger", ad: "Diğer", toplam: 1, dogru: 0, oran: 0 },
		]);
	});

	it("lists only named topics with a mistake as weak", () => {
		expect(weakestTopics(konular, 3).map((topic) => topic.slug)).toEqual(["karekoklu"]);
	});
});

describe("parseAnswers", () => {
	it("reads letters and blanks, and drops answers to questions the exam no longer has", () => {
		expect(parseAnswers({ 0: "A", 1: null, 2: "", 9: "C" }, 3)).toEqual({
			0: "A",
			1: null,
			2: null,
		});
	});

	it.each([null, [], "A", { 0: "F" }, { x: "A" }, { "-1": "A" }])("refuses %j", (raw) => {
		expect(parseAnswers(raw, 3)).toBeNull();
	});
});
