import "server-only";
import type { PendingQuery, Row } from "postgres";
import { statusLabel } from "@/components/admin/status-pill";
import { contentType } from "@/server/content/repo";
import type { FieldDef } from "@/server/content/types";
import { db } from "@/server/db";
import { type AdminType, adminTypeByUid, fieldLabel } from "./catalog";

/**
 * The filters above each list of the panel. Most come from the content model: draft state, every
 * enumeration, yes/no field and relation of the type. A few follow a path the model does not
 * hold directly, such as a lesson's grade, which is known only through its courses.
 */

export type Fragment = PendingQuery<Row[]>;

type FilterOption = { value: string; label: string };
export type ListFilter = { name: string; label: string; options: FilterOption[] };

type Definition =
	| { kind: "published"; name: string; label: string }
	| { kind: "enum"; name: string; label: string; column: string; values: readonly string[] }
	| { kind: "boolean"; name: string; label: string; column: string }
	| { kind: "filled"; name: string; label: string; column: string }
	| {
			kind: "relation";
			name: string;
			label: string;
			target: string;
			/** A query giving each row's id (row_id) and the id of a document it belongs to (target_id). */
			pairs: () => Fragment;
	  };

/** Addresses in use for something else on the list page. */
const RESERVED = new Set(["q", "sayfa"]);
/** The value for rows that have nothing in a relation. */
const NONE = "yok";

const GRADE = "api::grade.grade";
const SUBJECT = "api::subject.subject";
const COURSE = "api::course.course";

/** Relations whose target is a short list; a menu of every lesson, quiz or member helps nobody. */
const RELATION_TARGETS = new Set([
	GRADE,
	SUBJECT,
	COURSE,
	"api::konu.konu",
	"api::deneme.deneme",
	"api::page.page",
	"api::page-category.page-category",
	"api::university.university",
	"api::department.department",
	"api::tutoring-profile.tutoring-profile",
]);

const HIDDEN_FIELDS = new Set(["kvkkOnayi"]);

const LABELS: Record<string, string> = {
	isPopular: "Popüler",
	siniflar: "Sınıf",
	grades: "Sınıf",
	konular: "Konu",
	subjects: "Branş",
	page: "Sayfa",
	pageType: "Sayfa türü",
	page_category: "Kategori",
	category: "Kategori",
	kategori: "Kategori",
	yakinlik: "Yakınlık",
	hedef: "Hedef",
	raporIzni: "Rapor izni",
	aramaIzni: "Arama izni",
	pazarlamaIzni: "Pazarlama izni",
	deneme: "Deneme",
	quiz_status: "Durum",
	course_status: "Durum",
	isCompleted: "Tamamlandı",
	university: "Üniversite",
	department: "Bölüm",
};

const VALUE_LABELS: Record<string, string> = {
	Ogrenci: "Öğrenci",
	Diger: "Diğer",
	Okul: "Okul (yazılı)",
	genel: "Genel",
	teknik_destek: "Teknik destek",
	ozel_ders: "Özel ders",
	is_birligi: "İş birliği",
	geri_bildirim: "Geri bildirim",
	yanlis_cevap: "Cevap yanlış",
	soru_metni: "Yazım ya da bilgi",
	gorsel: "Şekil",
	diger: "Başka",
	okul: "Okul",
	lgs: "LGS",
	yks: "YKS",
	not_started: "Başlamadı",
	in_progress: "Devam ediyor",
	completed: "Tamamlandı",
};

const relation = (
	name: string,
	label: string,
	target: string,
	pairs: () => Fragment,
): Definition => ({ kind: "relation", name, label, target, pairs });

/** Filters that follow a path through other tables, per content type. */
const EXTRA: Record<string, Definition[]> = {
	lesson: [
		relation(
			"sinif",
			"Sınıf",
			GRADE,
			() => db()`select cl.lesson_id as row_id, g.target_id from course_lessons cl
				join courses_grades g on g.source_id = cl.course_id`,
		),
		relation(
			"brans",
			"Branş",
			SUBJECT,
			() => db()`select cl.lesson_id as row_id, c.subject_id as target_id from course_lessons cl
				join courses c on c.id = cl.course_id`,
		),
		relation(
			"kurs",
			"Kurs",
			COURSE,
			() => db()`select lesson_id as row_id, course_id as target_id from course_lessons`,
		),
		{ kind: "filled", name: "video", label: "Video", column: "video_url" },
		{ kind: "filled", name: "quiz", label: "Quiz", column: "quiz_id" },
	],
	quiz: [
		relation(
			"sinif",
			"Sınıf",
			GRADE,
			() => db()`select l.quiz_id as row_id, g.target_id from lessons l
				join course_lessons cl on cl.lesson_id = l.id
				join courses_grades g on g.source_id = cl.course_id`,
		),
		relation(
			"brans",
			"Branş",
			SUBJECT,
			() => db()`select l.quiz_id as row_id, c.subject_id as target_id from lessons l
				join course_lessons cl on cl.lesson_id = l.id
				join courses c on c.id = cl.course_id`,
		),
		relation(
			"kurs",
			"Kurs",
			COURSE,
			() => db()`select l.quiz_id as row_id, cl.course_id as target_id from lessons l
				join course_lessons cl on cl.lesson_id = l.id`,
		),
	],
	"course-lesson": [
		relation(
			"sinif",
			"Sınıf",
			GRADE,
			() => db()`select cl.id as row_id, g.target_id from course_lessons cl
				join courses_grades g on g.source_id = cl.course_id`,
		),
	],
	"sinav-sonucu": [
		relation(
			"sinif",
			"Sınıf",
			GRADE,
			() => db()`select s.id as row_id, d.sinif_id as target_id from sinav_sonuclari s
				join denemeler d on d.id = s.deneme_id`,
		),
		relation(
			"ders",
			"Ders",
			SUBJECT,
			() => db()`select s.id as row_id, d.ders_id as target_id from sinav_sonuclari s
				join denemeler d on d.id = s.deneme_id`,
		),
	],
};

function fromField(type: AdminType, field: FieldDef): Definition | null {
	if (field.private || HIDDEN_FIELDS.has(field.name) || RESERVED.has(field.name)) return null;
	const { name } = field;
	const label = LABELS[name] ?? fieldLabel(name);
	const column = field.column as string;
	if (field.type === "enumeration" && field.enum)
		return { kind: "enum", name, label, column, values: field.enum };
	if (field.type === "boolean") return { kind: "boolean", name, label, column };
	if (field.type !== "relation" || !field.target) return null;
	if (field.target === type.uid || !RELATION_TARGETS.has(field.target)) return null;
	if (field.storage === "column") {
		const { table } = contentType(type.uid);
		return relation(name, label, field.target, () => {
			const sql = db();
			return sql`select id as row_id, ${sql(column)} as target_id from ${sql(table)}`;
		});
	}
	if (field.storage === "join" && field.joinTable) {
		const { joinTable } = field;
		return relation(name, label, field.target, () => {
			const sql = db();
			return sql`select source_id as row_id, target_id from ${sql(joinTable)}`;
		});
	}
	return null;
}

const ORDER = ["relation", "enum", "published", "boolean", "filled"];

function definitionsOf(type: AdminType): Definition[] {
	const own = type.fields.map((f) => fromField(type, f)).filter((d) => d !== null);
	const all: Definition[] = [...(EXTRA[type.key] ?? []), ...own];
	if (type.draftAndPublish) all.push({ kind: "published", name: "yayin", label: "Yayın durumu" });
	return all.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
}

/** The documents a relation filter offers: only those some row of the list belongs to. */
async function relationChoices(def: Extract<Definition, { kind: "relation" }>) {
	const target = adminTypeByUid(def.target);
	if (!target?.titleField) return [];
	const title = target.fields.find((f) => f.name === target.titleField)?.column as string;
	const sql = db();
	const rows =
		await sql`select id, ${sql(title)} as title from ${sql(contentType(def.target).table)}
		where id in (select p.target_id from (${def.pairs()}) p where p.row_id is not null)`;
	return rows
		.map((r) => ({ value: String(r.id), label: String(r.title || `#${r.id}`) }))
		.sort((a, b) => a.label.localeCompare(b.label, "tr", { numeric: true }));
}

async function optionsOf(def: Definition): Promise<FilterOption[]> {
	switch (def.kind) {
		case "published":
			return [
				{ value: "yayinda", label: "Yayında" },
				{ value: "taslak", label: "Taslak" },
			];
		case "enum":
			return def.values.map((value) => ({
				value,
				label: VALUE_LABELS[value] ?? statusLabel(value),
			}));
		case "boolean":
			return [
				{ value: "evet", label: "Evet" },
				{ value: "hayir", label: "Hayır" },
			];
		case "filled":
			return [
				{ value: "var", label: "Var" },
				{ value: NONE, label: "Yok" },
			];
		case "relation": {
			const choices = await relationChoices(def);
			return choices.length ? [...choices, { value: NONE, label: "Belirtilmemiş" }] : [];
		}
	}
}

function conditionOf(def: Definition, value: string): Fragment {
	const sql = db();
	switch (def.kind) {
		case "published":
			return value === "taslak" ? sql`published_at is null` : sql`published_at is not null`;
		case "enum":
			return sql`${sql(def.column)} = ${value}`;
		case "boolean":
			return sql`coalesce(${sql(def.column)}, false) = ${value === "evet"}`;
		case "filled": {
			const filled = sql`coalesce(${sql(def.column)}::text, '') <> ''`;
			return value === NONE ? sql`not (${filled})` : filled;
		}
		case "relation":
			return value === NONE
				? sql`id not in (select p.row_id from (${def.pairs()}) p
					where p.row_id is not null and p.target_id is not null)`
				: sql`id in (select p.row_id from (${def.pairs()}) p where p.target_id = ${Number(value)})`;
	}
}

/**
 * The filters of a type with their choices, the ones the address asks for (values that are not
 * among the choices are ignored) and the matching SQL condition.
 */
export async function listFilters(
	type: AdminType,
	params: Record<string, string | string[] | undefined>,
) {
	const definitions = definitionsOf(type);
	const options = await Promise.all(definitions.map(optionsOf));
	const sql = db();
	const values: Record<string, string> = {};
	let condition = sql`true`;
	const filters: ListFilter[] = [];
	definitions.forEach((def, i) => {
		if (!options[i].length) return;
		filters.push({ name: def.name, label: def.label, options: options[i] });
		const value = params[def.name];
		if (typeof value !== "string" || !options[i].some((o) => o.value === value)) return;
		values[def.name] = value;
		condition = sql`${condition} and ${conditionOf(def, value)}`;
	});
	return { filters, values, condition };
}
