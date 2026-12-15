import { absoluteUrl, blogExcerpt, blogPath, blogToMarkdown, formatBlogDate } from "./blog";
import { BRAND, BRAND_JSON_PATH, REVIEW_POLICY } from "./brand";
import { type CmsBlog, tutorPath } from "./cms";
import {
	getAllBlogs,
	getPageCategories,
	getTutoringProfiles,
	getTutorRatingSummaries,
} from "./content";
import { getDenemeler } from "./deneme-server";
import { SITE_ORIGIN } from "./seo";

/**
 * /llms.txt and /llms-full.txt (https://llmstxt.org): a plain-Markdown map of the site for AI
 * assistants and answer engines, which read text far more reliably than a rendered page.
 */

export const TEXT_HEADERS = {
	"Content-Type": "text/markdown; charset=utf-8",
	// Fresh for five minutes, like the pages; a shared cache may serve a stale copy meanwhile.
	"Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=86400",
};

const SUMMARY = BRAND.description;

const SECTIONS: { title: string; path: string; note: string }[] = [
	{ title: "Dersler", path: "/kurslar", note: "Konu anlatımlı video dersler" },
	{
		title: "Deneme sınavları",
		path: "/deneme-sinavlari",
		note: "Ücretsiz çevrim içi denemeler; bitince net ve konu raporu",
	},
	{
		title: "Yazılı soruları",
		path: "/yazili-sorulari",
		note: "5–12. sınıf, sınıf/ders/dönem/yazılıya göre seviye tespit sınavları",
	},
	{ title: "Özel ders", path: "/ozel-ders", note: "Birebir özel ders veren öğretmenler" },
	{ title: "Tüm içerik sayfaları", path: "/sayfalar", note: "Yazılar, videolar ve taban puanları" },
	{ title: "Sıkça sorulan sorular", path: "/sikca-sorulan-sorular", note: "Platform hakkında" },
	{ title: "İletişim", path: "/iletisim", note: "İletişim bilgileri ve form" },
];

/** Runs every source independently: an unreachable collection must not empty the file. */
async function settled<T>(promise: Promise<T[]>): Promise<T[]> {
	try {
		return await promise;
	} catch {
		return [];
	}
}

function groupByCollection(blogs: CmsBlog[]): Map<string, CmsBlog[]> {
	const groups = new Map<string, CmsBlog[]>();
	for (const blog of blogs) {
		const title = blog.page?.title ?? "Blog";
		groups.set(title, [...(groups.get(title) ?? []), blog]);
	}
	return groups;
}

export async function buildLlmsIndex(): Promise<string> {
	const [blogs, categories, exams, tutors, ratings] = await Promise.all([
		settled(getAllBlogs()),
		settled(getPageCategories()),
		settled(getDenemeler()),
		settled(getTutoringProfiles()),
		getTutorRatingSummaries().catch(() => ({})) as ReturnType<typeof getTutorRatingSummaries>,
	]);

	const lines = [
		"# KetaLearn",
		"",
		`> ${SUMMARY}`,
		"",
		"İçerik Türkçedir. Her blog yazısının düz metin (Markdown) sürümü, yazının adresinin sonuna `.md` eklenerek alınır; aşağıdaki yazı bağlantıları bu sürüme gider. Bir yazıdan alıntı yaparken ya da onu kaynak gösterirken `.md` uzantısız asıl adresine bağlantı verin.",
		"",
		"## KetaLearn hakkında",
		"",
		...BRAND.facts.map((fact) => `- ${fact}`),
		...BRAND.limits.map((limit) => `- ${limit}`),
		`- Marka bilgileri (ad, logo, renkler, öğretmenler) makine okunur biçimde: ${SITE_ORIGIN}${BRAND_JSON_PATH}`,
		"",
		"## Ana bölümler",
		"",
		...SECTIONS.map(({ title, path, note }) => `- [${title}](${SITE_ORIGIN}${path}): ${note}`),
	];

	for (const [collection, posts] of groupByCollection(blogs)) {
		lines.push("", `## Blog: ${collection}`, "");
		for (const blog of posts) {
			const url = absoluteUrl(`${blogPath(blog)}.md`);
			lines.push(
				`- [${blog.title}](${url}): ${blogExcerpt(blog, 160)} (${formatBlogDate(blog.publishedAt)})`,
			);
		}
	}

	if (exams.length) {
		lines.push("", "## Deneme sınavları", "");
		for (const exam of exams) {
			lines.push(
				`- [${exam.baslik}](${SITE_ORIGIN}/deneme-sinavlari/${exam.slug}): ${[exam.sinif?.title, exam.ders?.title, `${exam.soruSayisi} soru`, `${exam.sureDakika} dakika`].filter(Boolean).join(", ")}`,
			);
		}
	}

	if (tutors.length) {
		lines.push("", "## Özel ders öğretmenleri", "", REVIEW_POLICY, "");
		for (const tutor of tutors) {
			const rating = ratings[tutor.documentId];
			const reviews = rating
				? `${rating.count} doğrulanmış değerlendirme, ortalama ${rating.average.toLocaleString("tr-TR")}/5`
				: "henüz doğrulanmış değerlendirme yok";
			lines.push(
				`- [${tutor.name}](${SITE_ORIGIN}${tutorPath(tutor)}): ${tutor.title}; ${reviews}`,
			);
		}
	}

	const otherPages = categories
		.flatMap((category) => category.pages ?? [])
		.filter((page) => page.pageType !== "Bloglar");
	if (otherPages.length) {
		lines.push("", "## Diğer içerik sayfaları", "");
		for (const page of otherPages) {
			lines.push(`- [${page.title}](${SITE_ORIGIN}/sayfalar/${page.slug}): ${page.pageType}`);
		}
	}

	lines.push(
		"",
		"## Optional",
		"",
		`- [Tüm blog yazılarının tam metni](${SITE_ORIGIN}/llms-full.txt): Tek dosyada, Markdown`,
		`- [RSS akışı](${SITE_ORIGIN}/feed.xml): En yeni yazılar`,
		`- [Site haritası](${SITE_ORIGIN}/sitemap.xml): Tüm sayfalar`,
		"",
	);
	return lines.join("\n");
}

/** Every post in full, newest first. Capped so the file stays a size a model can take in. */
export async function buildLlmsFull(maxPosts = 200): Promise<string> {
	const blogs = (await settled(getAllBlogs())).slice(0, maxPosts);
	return [
		"# KetaLearn — blog yazıları (tam metin)",
		`> ${SUMMARY}`,
		`Bu dosya ${blogs.length} yazının tam metnini içerir. Her yazının başında asıl adresi yer alır; kaynak gösterirken o adresi kullanın.`,
		...blogs.map((blog) => blogToMarkdown(blog)),
		"",
	].join("\n\n---\n\n");
}
