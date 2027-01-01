import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const { refreshed } = vi.hoisted(() => ({ refreshed: [] as string[] }));
vi.mock("next/cache", () => ({
	revalidatePath: (path: string, type?: string) => refreshed.push(type ? `${path} ${type}` : path),
	revalidateTag: (tag: string) => refreshed.push(tag),
	unstable_cache: vi.fn(),
}));
const { later } = vi.hoisted(() => ({ later: [] as (() => Promise<void>)[] }));
vi.mock("next/server", () => ({ after: (task: () => Promise<void>) => later.push(task) }));
vi.mock("node:timers/promises", () => ({ setTimeout: async () => {} }));

import { CONTENT_TYPES } from "./model";
import { afterSave, refreshPages, type State, stateOf } from "./refresh";
import { create, remove, update } from "./repo";

const state = (change: Partial<State> = {}): State => ({
	documentId: "x",
	live: true,
	shown: "same",
	courses: [1],
	...change,
});
/** What a change from `before` to `after` refreshes. */
function refresh(uid: string, before: State | null, after: State | null) {
	refreshed.length = 0;
	refreshPages(uid, before, after);
	return [...refreshed].sort();
}
const EVERY_PAGE = ["/ layout"];

describe("refreshPages", () => {
	it("leaves the pages alone for a draft and for what only members and the team see", () => {
		const draft = state({ live: false });
		expect(refresh("api::blog.blog", null, draft)).toEqual([]);
		expect(refresh("api::course.course", draft, draft)).toEqual([]);
		expect(refresh("plugin::users-permissions.user", state(), state())).toEqual([]);
	});

	it("keeps to the course of a lesson or a quiz", () => {
		const moved = state({ courses: [2] });
		expect(refresh("api::quiz.quiz", state(), moved)).toEqual(["course-1", "course-2"]);
		expect(refresh("api::lesson.lesson", state(), state())).toEqual(["/sitemap.xml", "course-1"]);
	});

	it("also refreshes the course lists when a lesson is added, renamed or removed", () => {
		const pages = ["/sitemap.xml", "course-1", "courses"];
		expect(refresh("api::lesson.lesson", null, state())).toEqual(pages);
		expect(refresh("api::lesson.lesson", state(), state({ shown: "new" }))).toEqual(pages);
		expect(refresh("api::course-lesson.course-lesson", state(), null)).toEqual(pages);
	});

	it("refreshes course pages for an exam only when what they show of it changed", () => {
		const pages = ["/deneme-sinavlari layout", "exams"];
		expect(refresh("api::deneme.deneme", state(), state())).toEqual(pages);
		expect(refresh("api::deneme.deneme", null, state())).toEqual([
			...pages.slice(0, 1),
			"course-1",
			"exams",
		]);
	});

	it("takes a post whose address stops working off every page", () => {
		expect(refresh("api::blog.blog", null, state())).not.toEqual(EVERY_PAGE);
		expect(refresh("api::blog.blog", state(), state())).not.toEqual(EVERY_PAGE);
		expect(refresh("api::blog.blog", state(), state({ shown: "new" }))).toEqual(EVERY_PAGE);
		expect(refresh("api::blog.blog", state(), state({ live: false }))).toEqual(EVERY_PAGE);
		expect(refresh("api::blog.blog", state(), null)).toEqual(EVERY_PAGE);
	});

	it("refreshes every page for what any page may show", () => {
		expect(refresh("api::setting.setting", state(), state())).toEqual(EVERY_PAGE);
		expect(refresh("api::course.course", state(), null)).toEqual(EVERY_PAGE);
	});
});

/** Runs only against a database on this computer: `TEST_DATABASE_URL`, with schema.sql loaded. */
const url = process.env.TEST_DATABASE_URL;
const local = Boolean(url) && ["localhost", "127.0.0.1"].includes(new URL(url as string).hostname);
if (url && !local) throw new Error("TEST_DATABASE_URL must be a database on this computer");

describe.skipIf(!local)("stateOf", () => {
	const mark = `test-refresh-${Date.now()}`;
	const made: [uid: string, id: number][] = [];
	const add = async (uid: string, data: Record<string, unknown>) => {
		const document = await create(uid, data);
		made.push([uid, document.id]);
		return document;
	};
	const publishedAt = new Date();
	const question = (konu: string, text: string) => ({ metin: text, dogruSecenek: "A", konu });
	let byTopic = 0;
	let byGrade = 0;
	let lesson = 0;
	let quiz = 0;
	let topic = { id: 0, documentId: "" };
	let exam = 0;

	beforeAll(async () => {
		vi.stubEnv("DATABASE_URL", url);
		const subject = await add("api::subject.subject", { title: mark, slug: mark });
		const grade = await add("api::grade.grade", { title: mark, slug: mark });
		const course = (name: string, data: Record<string, unknown>) =>
			add("api::course.course", {
				title: `${mark} ${name}`,
				slug: `${mark}-${name}`,
				publishedAt,
				...data,
			});
		byTopic = (await course("topic", {})).id;
		byGrade = (await course("grade", { subject: subject.id, grades: [grade.id] })).id;
		quiz = (await add("api::quiz.quiz", { title: mark, publishedAt })).id;
		lesson = (await add("api::lesson.lesson", { title: mark, slug: mark, quiz, publishedAt })).id;
		await add("api::course-lesson.course-lesson", { course: byTopic, lesson, order: 1 });
		topic = await add("api::konu.konu", { ad: mark, slug: mark, dersVideolari: [lesson] });
		exam = (
			await add("api::deneme.deneme", {
				baslik: mark,
				slug: mark,
				sinif: grade.id,
				ders: subject.id,
				konular: [topic.id],
				sorular: [question(topic.documentId, "1 + 1?")],
				publishedAt,
			})
		).id;
	});
	afterAll(async () => {
		for (const [uid, id] of made.reverse()) await remove(uid, id);
	});

	it("reads every content type", async () => {
		for (const uid of Object.keys(CONTENT_TYPES)) expect(await stateOf(uid, -1), uid).toBeNull();
	});

	it("finds the courses whose pages show a document", async () => {
		const coursesOf = async (uid: string, id: number) => (await stateOf(uid, id))?.courses.sort();
		expect(await coursesOf("api::lesson.lesson", lesson)).toEqual([byTopic]);
		expect(await coursesOf("api::quiz.quiz", quiz)).toEqual([byTopic]);
		expect(await coursesOf("api::konu.konu", topic.id)).toEqual([byTopic, byGrade].sort());
		expect(await coursesOf("api::deneme.deneme", exam)).toEqual([byTopic, byGrade].sort());
	});

	it("tells a corrected question from a change that other pages show", async () => {
		const shown = async () => (await stateOf("api::deneme.deneme", exam))?.shown;
		const first = await shown();
		await update("api::deneme.deneme", exam, { sorular: [question(topic.documentId, "1 + 2?")] });
		expect(await shown()).toBe(first);
		await update("api::deneme.deneme", exam, {
			sorular: ["1 + 2?", "2 + 2?"].map((text) => question(topic.documentId, text)),
		});
		expect(await shown()).not.toBe(first);
	});

	it("refreshes again after the response, for a page that was being built during the save", async () => {
		refreshed.length = later.length = 0;
		await afterSave("api::lesson.lesson", lesson, await stateOf("api::lesson.lesson", lesson));
		const pages = ["/sitemap.xml", `course-${byTopic}`];
		expect([...refreshed].sort()).toEqual(pages);
		refreshed.length = 0;
		for (const task of later) await task();
		expect([...refreshed].sort()).toEqual(pages);
	});

	it("knows a draft from a published document", async () => {
		await update("api::lesson.lesson", lesson, { publishedAt: null });
		expect((await stateOf("api::lesson.lesson", lesson))?.live).toBe(false);
		expect((await stateOf("api::konu.konu", topic.id))?.live).toBe(true); // has no drafts
	});
});
