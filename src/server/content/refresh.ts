import "server-only";
import { setTimeout as wait } from "node:timers/promises";
import { revalidatePath, revalidateTag } from "next/cache";
import { after as afterResponse } from "next/server";
import { COURSES_TAG, courseTag, EXAMS_TAG } from "@/lib/content-cache";
import { db } from "@/server/db";
import { forgetPdf } from "@/server/printable-pdf/cache";
import { contentType, type Uid } from "./repo";

/**
 * Pages are served from cache for up to 30 days (app/layout.tsx), so each write to the content
 * has to refresh the pages that show it. Refreshing all of them is always right, but there are
 * over a thousand, and building one again costs writes to Vercel's cache, which are metered. So
 * the types that are saved most often name their own pages here, and the rest refresh them all.
 *
 *   const before = await stateOf(uid, id);
 *   // create, update or remove it
 *   await afterSave(uid, id, before);
 */

/** What the site shows of a document at one moment. */
export type State = {
	documentId: string;
	/** Published, or of a type that has no drafts. */
	live: boolean;
	/** What pages other than its own show of it, as text to compare. */
	shown: string | null;
	/** The courses whose pages show it. */
	courses: number[];
};

/** The document's state now; null when there is no such document (`id` null: one to be created). */
export async function stateOf(uid: string, id: number | null): Promise<State | null> {
	if (!id) return null;
	const sql = db();
	const type = contentType(uid);
	const live = type.draftAndPublish ? sql`t.published_at is not null` : sql`true`;
	const { shown = sql`null`, courses = sql`select null::int` } = tracked(uid);
	const [row] = await sql`
		select t.document_id as "documentId", ${live} as live, (${shown})::text as shown,
			array(select id from (${courses}) as found(id) where id is not null) as courses
		from ${sql(type.table)} t where t.id = ${id}`;
	return (row as State | undefined) ?? null;
}

/** The SQL for `shown` and `courses`, for the types whose rule below looks at them. */
function tracked(uid: string) {
	const sql = db();
	switch (uid) {
		case "api::blog.blog": // its address
			return { shown: sql`jsonb_build_array(t.slug, t.page_id)` };
		case "api::lesson.lesson":
			return {
				shown: sql`jsonb_build_array(t.title, t.slug, t.published_at)`,
				courses: sql`select course_id from course_lessons where lesson_id = t.id`,
			};
		case "api::course-lesson.course-lesson":
			return {
				shown: sql`jsonb_build_array(t.course_id, t.lesson_id, t."order")`,
				courses: sql`select t.course_id`,
			};
		case "api::quiz.quiz":
			return {
				courses: sql`select cl.course_id from lessons l join course_lessons cl on cl.lesson_id = l.id
					where l.quiz_id = t.id`,
			};
		case "api::konu.konu":
			return {
				shown: sql`jsonb_build_array(t.ad, t.slug, (select jsonb_agg(target_id order by position, target_id)
					from konular_ders_videolari where source_id = t.id))`,
				// Lessons on it link to its exams; courses of those exams' grade and subject name it.
				courses: sql`select cl.course_id from konular_ders_videolari kv
						join course_lessons cl on cl.lesson_id = kv.target_id where kv.source_id = t.id
					union select c.id from denemeler_konular dk join denemeler d on d.id = dk.source_id
						join courses c on c.subject_id = d.ders_id
						join courses_grades cg on cg.source_id = c.id and cg.target_id = d.sinif_id
						where dk.target_id = t.id`,
			};
		case "api::deneme.deneme":
			return {
				// All of it but the questions, which only the exam's own pages show.
				shown: sql`(to_jsonb(t) - '{sorular,duzeltmeler,updated_at}'::text[]) || jsonb_build_object(
					'soruSayisi', case jsonb_typeof(t.sorular) when 'array' then jsonb_array_length(t.sorular) end,
					'konular', (select jsonb_agg(target_id order by position) from denemeler_konular
						where source_id = t.id))`,
				// Lessons on one of its topics link to it; courses of its grade and subject list it.
				courses: sql`select cl.course_id from denemeler_konular dk
						join konular_ders_videolari kv on kv.source_id = dk.target_id
						join course_lessons cl on cl.lesson_id = kv.target_id where dk.source_id = t.id
					union select c.id from courses c join courses_grades cg on cg.source_id = c.id
						where c.subject_id = t.ders_id and cg.target_id = t.sinif_id`,
			};
		default:
			return {};
	}
}

type Rule = (before: State | null, after: State | null) => void;

const everyPage = () => revalidatePath("/", "layout");
/** For what the public pages never show. */
const noPage = () => {};

/** Pages that carry a tag, and what was kept for them under it (lib/content-cache.ts). */
const tagged = (tag: string) => revalidateTag(tag, { expire: 0 });

const itsCourses: Rule = (before, after) => {
	for (const id of new Set([...(before?.courses ?? []), ...(after?.courses ?? [])]))
		tagged(courseTag(id));
};

const lessonPages: Rule = (before, after) => {
	itsCourses(before, after);
	revalidatePath("/sitemap.xml"); // each lesson's last edit
	// Course cards count the lessons, and the yazılı pages link to them by name.
	if (before?.shown !== after?.shown) tagged(COURSES_TAG);
};

const examPages: Rule = (before, after) => {
	tagged(EXAMS_TAG);
	revalidatePath("/deneme-sinavlari", "layout"); // also an address that was a 404 until now
	if (before?.shown !== after?.shown) itsCourses(before, after);
};

const RULES: Record<Uid, Rule> = {
	"api::blog.blog": (before, after) => {
		// Any page's menu can link to it, so an address that stops working is taken off all of them.
		if (before?.live && (!after?.live || after.shown !== before.shown)) return everyPage();
		revalidatePath("/blog", "layout");
		revalidatePath("/api", "layout"); // the menu's own copy, and what the mobile app reads
		for (const path of ["/", "/sitemap.xml", "/feed.xml", "/llms.txt", "/llms-full.txt"])
			revalidatePath(path);
	},
	"api::lesson.lesson": lessonPages,
	"api::course-lesson.course-lesson": lessonPages,
	"api::quiz.quiz": itsCourses,
	"api::deneme.deneme": examPages,
	"api::konu.konu": examPages,
	"api::tutor-review.tutor-review": () => revalidatePath("/ozel-ders", "layout"),

	"api::iletisim-mesaji.iletisim-mesaji": noPage,
	"api::lesson-progress.lesson-progress": noPage,
	"api::quiz-progress.quiz-progress": noPage,
	"api::rapor-talebi.rapor-talebi": noPage,
	"api::sinav-sonucu.sinav-sonucu": noPage,
	"api::soru-bildirimi.soru-bildirimi": noPage,
	"api::user-course-progress.user-course-progress": noPage,
	"plugin::users-permissions.user": noPage,

	"api::admission-score.admission-score": everyPage,
	"api::anasayfa-slayti.anasayfa-slayti": everyPage,
	"api::contact-page.contact-page": everyPage,
	"api::course.course": everyPage,
	"api::department.department": everyPage,
	"api::grade.grade": everyPage,
	"api::page.page": everyPage,
	"api::page-category.page-category": everyPage,
	"api::privacy-policy.privacy-policy": everyPage,
	"api::setting.setting": everyPage,
	"api::subject.subject": everyPage,
	"api::term-and-condition.term-and-condition": everyPage,
	"api::tutoring-profile.tutoring-profile": everyPage,
	"api::university.university": everyPage,
	"api::video.video": everyPage,
};

/** The refresh for a change from `before` to `after`; a draft that stays a draft needs none. */
export function refreshPages(uid: string, before: State | null, after: State | null) {
	if (before?.live || after?.live) RULES[uid as Uid](before, after);
}

/** Longer than a page takes to build, in milliseconds. */
const BUILD_TIME = 5000;

/**
 * To be called after a write, with the document's state from before it: refreshes the pages, and
 * has the printable PDF of a changed quiz or exam made again.
 */
export async function afterSave(uid: string, id: number, before: State | null) {
	// The write is done, so if the database fails right now every page is refreshed instead.
	const after = await stateOf(uid, id).catch(() => undefined);
	const refresh = () => (after === undefined ? everyPage() : refreshPages(uid, before, after));
	refresh();
	// Once more a little later: a page that was being built during the write may have read the old
	// content, and is stored after the refresh above as if it were new.
	afterResponse(async () => {
		await wait(BUILD_TIME);
		refresh();
	});

	const documentId = (after ?? before)?.documentId;
	if (documentId && uid === "api::quiz.quiz") await forgetPdf("quiz", documentId);
	if (documentId && uid === "api::deneme.deneme") await forgetPdf("deneme", documentId);
}
