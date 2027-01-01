import { Section } from "@/components/features/yazili/yazili-parts";
import { type LinkRow, LinkRows } from "@/components/shared/link-rows";
import { catalogPath } from "@/lib/catalog";
import { getPublishedCourses } from "@/lib/content";
import { readOr } from "@/lib/content-cache";
import type { DenemeSummary } from "@/lib/deneme";
import { getDenemeler } from "@/lib/deneme-server";
import { courseGradeNumbers, gradeNumber } from "@/lib/subject-style";

const MAX_EXAMS = 6;

/** Where to go from an exam: its grade and subject's course, and more exams of the same kind. */
export async function DenemeRelated({ deneme }: Readonly<{ deneme: DenemeSummary }>) {
	const sinif = deneme.sinif ? gradeNumber(deneme.sinif.title) : null;
	const [courses, exams] = await Promise.all([
		readOr(getPublishedCourses(), []),
		readOr(getDenemeler(), []),
	]);

	const lessons: LinkRow[] = courses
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

	const others: LinkRow[] = exams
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
					<LinkRows rows={lessons} />
				</Section>
			)}
			{others.length > 0 && (
				<Section title={`Diğer ${name} denemeleri`} id="diger-denemeler">
					<LinkRows rows={others} />
				</Section>
			)}
		</>
	);
}
