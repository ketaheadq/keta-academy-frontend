import { ChevronRight, Search, X } from "lucide-react";
import Link from "next/link";
import { CatalogResults } from "@/components/features/course/catalog-results";
import CoursesError from "@/components/features/home/courses-error";
import { CardReveal } from "@/components/motion/card-reveal";
import CourseCard from "@/components/shared/cards/course-card";
import { getPublishedCourses } from "@/lib/content";
import { type CourseCardData, toCourseCardData } from "@/lib/course-card";
import { LESSON_HIT_LIMIT, type LessonHit, searchLessons } from "@/lib/lesson-search";
import { courseGradeNumbers, GRADE_CHOICES, subjectColor } from "@/lib/subject-style";
import { cn } from "@/lib/utils";

type CatalogFilters = {
	/** Grade number, 5–12. */
	sinif: number | null;
	/** Subject slug. */
	ders: string | null;
	/** Free-text search over title and description. */
	q: string;
};

/** Reads the catalog's filters from the URL, ignoring anything malformed. */
export function parseCatalogFilters(
	params: Record<string, string | string[] | undefined>,
): CatalogFilters {
	const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
	const grade = Number(first(params.sinif));
	return {
		sinif: (GRADE_CHOICES as readonly number[]).includes(grade) ? grade : null,
		ders: first(params.ders)?.trim() || null,
		q: (first(params.q) ?? "").trim().slice(0, 80),
	};
}

function catalogHref(filters: CatalogFilters, change: Partial<CatalogFilters>) {
	const next = { ...filters, ...change };
	const query = new URLSearchParams();
	if (next.sinif) query.set("sinif", String(next.sinif));
	if (next.ders) query.set("ders", next.ders);
	if (next.q) query.set("q", next.q);
	const text = query.toString();
	return text ? `/kurslar?${text}` : "/kurslar";
}

const normalize = (text: string) => text.toLocaleLowerCase("tr");

type Section = {
	key: string;
	title: string;
	slug: string | null;
	color: string;
	courses: CourseCardData[];
	grades: number[];
};

function groupBySubject(courses: CourseCardData[]): Section[] {
	const sections = new Map<string, Section>();
	for (const course of courses) {
		const key = course.subject?.slug ?? "diger";
		const section = sections.get(key) ?? {
			key,
			title: course.subject?.title ?? "Diğer",
			slug: course.subject?.slug ?? null,
			color: subjectColor(course.subject),
			courses: [],
			grades: [],
		};
		section.courses.push(course);
		section.grades.push(...courseGradeNumbers(course));
		sections.set(key, section);
	}
	const firstGrade = (course: CourseCardData) => courseGradeNumbers(course)[0] ?? 99;
	return [...sections.values()]
		.map((section) => ({
			...section,
			grades: [...new Set(section.grades)].sort((a, b) => a - b),
			courses: section.courses.toSorted(
				(a, b) => firstGrade(a) - firstGrade(b) || a.title.localeCompare(b.title, "tr"),
			),
		}))
		.sort(compareSections);
}

/** Subjects alphabetically, with the "no subject" group last. */
function compareSections(a: Section, b: Section) {
	if (a.slug === null) return 1;
	if (b.slug === null) return -1;
	return a.title.localeCompare(b.title, "tr");
}

function gradeRange(grades: number[]) {
	if (!grades.length) return null;
	const low = grades[0];
	const high = grades.at(-1);
	return low === high ? `${low}. sınıf` : `${low}–${high}. sınıf`;
}

/** Search results among lessons: each row opens that lesson inside its course. */
function LessonResults({ query, lessons }: Readonly<{ query: string; lessons: LessonHit[] }>) {
	return (
		<section aria-labelledby="konu-sonuclari" className="flex flex-col gap-5">
			<div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
				<h2 id="konu-sonuclari" className="font-display text-2xl font-extrabold tracking-[-0.02em]">
					Konu anlatımları
				</h2>
				<span className="text-muted-foreground text-sm">
					“{query}” için {lessons.length}
					{lessons.length >= LESSON_HIT_LIMIT ? "+" : ""} ders
				</span>
			</div>
			<ul className="bg-card divide-y overflow-hidden rounded-2xl border">
				{lessons.map((hit) => {
					const grade = hit.grades[0] ?? null;
					return (
						<li key={hit.key}>
							<Link
								href={`/kurslar/${hit.courseSlug}?ders_ismi=${encodeURIComponent(hit.lessonSlug)}`}
								className="hover:bg-secondary/60 flex items-center gap-4 px-4 py-3.5 transition-colors sm:px-5"
							>
								<span
									className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl text-white"
									style={{ backgroundColor: subjectColor(hit.subject) }}
								>
									<span className="font-display text-lg leading-none font-extrabold">
										{grade ?? hit.subject?.title.charAt(0) ?? "•"}
									</span>
									{grade ? <span className="text-[0.65rem] font-semibold">sınıf</span> : null}
								</span>
								<span className="flex min-w-0 grow flex-col gap-0.5">
									<span className="font-semibold">{hit.lessonTitle}</span>
									<span className="text-muted-foreground truncate text-sm">{hit.courseTitle}</span>
								</span>
								<ChevronRight
									className="text-muted-foreground size-5 shrink-0"
									aria-hidden="true"
								/>
							</Link>
						</li>
					);
				})}
			</ul>
		</section>
	);
}

const filterHeading =
	"text-muted-foreground mb-3 text-xs font-semibold tracking-[0.08em] uppercase";

/** The courses page: a filter sidebar (grade, subject, search) and courses grouped by subject. */
export default async function CourseCatalog({ filters }: Readonly<{ filters: CatalogFilters }>) {
	const [all, lessonHits] = await Promise.all([
		getPublishedCourses()
			.then((list) => list.map(toCourseCardData))
			.catch(() => null),
		filters.q ? searchLessons(filters.q).catch(() => []) : Promise.resolve([]),
	]);

	if (all === null) return <CoursesError />;

	const lessons = lessonHits.filter(
		(hit) =>
			(!filters.sinif || hit.grades.includes(filters.sinif)) &&
			(!filters.ders || (hit.subject?.slug ?? "diger") === filters.ders),
	);

	const query = normalize(filters.q);
	const matchesGradeAndText = all.filter((course) => {
		if (filters.sinif && !courseGradeNumbers(course).includes(filters.sinif)) return false;
		if (query && !normalize(`${course.title} ${course.description ?? ""}`).includes(query))
			return false;
		return true;
	});
	const subjectCounts = groupBySubject([...matchesGradeAndText]);
	const visible = filters.ders
		? matchesGradeAndText.filter((course) => (course.subject?.slug ?? "diger") === filters.ders)
		: matchesGradeAndText;
	const sections = groupBySubject([...visible]);
	const hasFilters = Boolean(filters.sinif || filters.ders || filters.q);

	return (
		<div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-12">
			<aside
				aria-label="Filtreler"
				className="flex flex-col gap-7 lg:sticky lg:top-24 lg:w-64 lg:shrink-0"
			>
				<search>
					<form action="/kurslar" className="relative">
						{filters.sinif ? <input type="hidden" name="sinif" value={filters.sinif} /> : null}
						{filters.ders ? <input type="hidden" name="ders" value={filters.ders} /> : null}
						<label htmlFor="catalog-search" className="sr-only">
							Ders veya konu ara
						</label>
						<Search
							className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 z-10 size-4 -translate-y-1/2"
							aria-hidden="true"
						/>
						<input
							id="catalog-search"
							name="q"
							type="search"
							defaultValue={filters.q}
							placeholder="Ders veya konu ara…"
							className="bg-card focus-visible:border-primary focus-visible:ring-primary/20 h-12 w-full rounded-xl border pr-4 pl-11 text-[0.95rem] outline-none focus-visible:ring-[3px]"
						/>
					</form>
				</search>

				<nav aria-labelledby="filter-grade">
					<h2 id="filter-grade" className={filterHeading}>
						Sınıf
					</h2>
					<ul className="grid grid-cols-4 gap-2">
						{GRADE_CHOICES.map((grade) => {
							const active = filters.sinif === grade;
							return (
								<li key={grade}>
									<Link
										href={catalogHref(filters, { sinif: active ? null : grade })}
										aria-current={active ? "true" : undefined}
										className={cn(
											"flex h-11 items-center justify-center rounded-xl border text-[0.95rem] font-semibold transition-[translate,scale,color,background-color,border-color] duration-200 hover:-translate-y-0.5 active:scale-90",
											active
												? "bg-primary text-primary-foreground border-primary"
												: "bg-card hover:border-primary/60",
										)}
									>
										{grade}
									</Link>
								</li>
							);
						})}
					</ul>
				</nav>

				<nav aria-labelledby="filter-subject">
					<h2 id="filter-subject" className={filterHeading}>
						Ders
					</h2>
					<ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
						{subjectCounts.map((section) => {
							const slug = section.slug ?? "diger";
							const active = filters.ders === slug;
							return (
								<li key={section.key}>
									<Link
										href={catalogHref(filters, { ders: active ? null : slug })}
										aria-current={active ? "true" : undefined}
										className={cn(
											"flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-[0.95rem] transition-colors",
											active
												? "bg-secondary font-semibold"
												: "hover:bg-secondary/70 max-lg:border-border max-lg:bg-card border border-transparent",
										)}
									>
										<span
											aria-hidden="true"
											className="size-2.5 shrink-0 rounded-[3px]"
											style={{ backgroundColor: section.color }}
										/>
										<span className="grow">{section.title}</span>
										<span className="text-muted-foreground text-sm">{section.courses.length}</span>
									</Link>
								</li>
							);
						})}
					</ul>
				</nav>

				{hasFilters ? (
					<Link
						href="/kurslar"
						className="text-primary inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold hover:underline"
					>
						<X className="size-4" aria-hidden="true" />
						Filtreleri temizle
					</Link>
				) : null}
			</aside>

			<CatalogResults>
				{filters.q && lessons.length > 0 ? (
					<LessonResults query={filters.q} lessons={lessons} />
				) : null}
				{sections.length === 0 && lessons.length === 0 ? (
					<div className="bg-card rounded-2xl border p-8">
						<p className="font-display text-lg font-bold">Bu filtrelere uyan ders yok.</p>
						<p className="text-muted-foreground mt-2">
							Başka bir sınıf ya da ders seçmeyi dene.{" "}
							<Link href="/kurslar" className="text-primary font-semibold hover:underline">
								Tüm derslere dön
							</Link>
						</p>
					</div>
				) : null}
				{sections.map((section, sectionIndex) => (
					<section
						key={section.key}
						aria-labelledby={`ders-${section.key}`}
						className="flex flex-col gap-5"
					>
						<div className="flex flex-wrap items-center gap-x-3 gap-y-1">
							<span
								aria-hidden="true"
								className="h-7 w-1.5 rounded-full"
								style={{ backgroundColor: section.color }}
							/>
							<h2
								id={`ders-${section.key}`}
								className="font-display text-2xl font-extrabold tracking-[-0.02em]"
							>
								{section.title}
							</h2>
							<span className="text-muted-foreground text-sm">
								{section.courses.length} ders
								{gradeRange(section.grades) ? ` · ${gradeRange(section.grades)}` : ""}
							</span>
						</div>
						<div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
							{section.courses.map((course, index) => (
								<CardReveal key={course.documentId} kind="curtain" index={index}>
									<CourseCard
										course={course}
										// Only the first group is above the fold: its covers load first, the rest lazily.
										index={sectionIndex === 0 ? index : undefined}
									/>
								</CardReveal>
							))}
						</div>
					</section>
				))}
			</CatalogResults>
		</div>
	);
}
