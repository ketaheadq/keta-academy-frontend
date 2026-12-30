import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Section } from "@/components/features/yazili/yazili-parts";
import { catalogPath } from "@/lib/catalog";
import { getPublishedCourses } from "@/lib/content";
import type { DenemeSummary } from "@/lib/deneme";
import { getDenemeler } from "@/lib/deneme-server";
import { courseGradeNumbers, gradeNumber } from "@/lib/subject-style";

const MAX_EXAMS = 6;

type Row = { href: string; title: string; note: string };

/** Where to go from an exam: its grade and subject's course, and more exams of the same kind. */
export async function DenemeRelated({ deneme }: Readonly<{ deneme: DenemeSummary }>) {
	const sinif = deneme.sinif ? gradeNumber(deneme.sinif.title) : null;
	const [courses, exams] = await Promise.all([
		getPublishedCourses().catch(() => []),
		getDenemeler(),
	]);

	const lessons: Row[] = courses
		.filter(
			(course) =>
				sinif !== null &&
				courseGradeNumbers(course).includes(sinif) &&
				course.subject?.slug === deneme.ders?.slug,
		)
		.map((course) => ({
			href: `/dersler/${course.slug}`,
			title: course.title,
			note: "Konu anlatımı videoları",
		}));
	if (sinif !== null) {
		lessons.push({
			href: catalogPath({ sinif }),
			title: `${sinif}. sınıfın bütün dersleri`,
			note: "Ücretsiz konu anlatımları",
		});
	}

	const others: Row[] = exams
		.filter(
			(exam) =>
				exam.slug !== deneme.slug &&
				exam.sinif?.slug === deneme.sinif?.slug &&
				exam.ders?.slug === deneme.ders?.slug,
		)
		// The same kind of exam first (another LGS exam after an LGS exam).
		.sort(
			(a, b) => Number(b.sinavTuru === deneme.sinavTuru) - Number(a.sinavTuru === deneme.sinavTuru),
		)
		.slice(0, MAX_EXAMS)
		.map((exam) => ({
			href: `/deneme-sinavlari/${exam.slug}`,
			title: exam.baslik,
			note: `${exam.soruSayisi} soru · ${exam.sureDakika} dk`,
		}));

	if (lessons.length === 0 && others.length === 0) return null;
	const name = [deneme.sinif?.title, deneme.ders?.title].filter(Boolean).join(" ");
	return (
		<>
			{lessons.length > 0 && (
				<Section title={`${name} konularını tekrar et`} id="ilgili-dersler">
					<Rows rows={lessons} />
				</Section>
			)}
			{others.length > 0 && (
				<Section title={`Diğer ${name} denemeleri`} id="diger-denemeler">
					<Rows rows={others} />
				</Section>
			)}
		</>
	);
}

function Rows({ rows }: Readonly<{ rows: Row[] }>) {
	return (
		<ul className="grid gap-3 sm:grid-cols-2">
			{rows.map((row) => (
				<li key={row.href}>
					<Link
						href={row.href}
						className="bg-card hover:border-primary/60 group flex h-full items-center gap-4 rounded-2xl border p-4 transition-colors"
					>
						<span className="flex min-w-0 grow flex-col gap-0.5">
							<span className="font-semibold text-pretty">{row.title}</span>
							<span className="text-muted-foreground text-sm">{row.note}</span>
						</span>
						<ArrowRight
							className="text-muted-foreground size-5 shrink-0 transition-transform group-hover:translate-x-1"
							aria-hidden="true"
						/>
					</Link>
				</li>
			))}
		</ul>
	);
}
