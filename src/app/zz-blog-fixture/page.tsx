// TEMPORARY visual fixture for the blog article. Deleted before commit.
import BlogPage from "@/components/features/blog/blog";
import { JsonLd } from "@/components/shared/json-ld";
import { blogToMarkdown, extractFaq, toBlogSummary } from "@/lib/blog";
import type { StrapiBlock, StrapiBlog } from "@/lib/strapi";
import { blogPostingGraph } from "@/lib/structured-data";

const t = (text: string, extra: object = {}) => ({ type: "text" as const, text, ...extra });
const p = (...children: unknown[]) => ({ type: "paragraph", children }) as unknown as StrapiBlock;
const h = (level: number, text: string) =>
	({ type: "heading", level, children: [t(text)] }) as unknown as StrapiBlock;
const li = (...children: unknown[]) => ({ type: "list-item", children });
const list = (format: string, ...children: unknown[]) =>
	({ type: "list", format, children }) as unknown as StrapiBlock;

const cover = {
	url: "https://res.cloudinary.com/dor3sssas/image/upload/v1795871173/yks_2027_haftalik_calisma_plani_db4e3886e0.jpg",
	alternativeText: "Çalışma planını defterine yazan lise öğrencisi",
	caption:
		"Fotoğraf: Generationbass.com / flickr — CC BY 2.0 (https://creativecommons.org/licenses/by/2.0/)",
	width: 1024,
	height: 683,
};

const content: StrapiBlock[] = [
	{ type: "image", image: cover, children: [t("")] } as unknown as StrapiBlock,
	p(
		t(
			"Haftalık çalışma planı, çalışmak istediğin dersleri yan yana yazmaktan ibaret değildir. Okul, ödev, yol ve uyku saatlerini hesaba katmadan hazırlanan bir plan, ilk gün bile uygulanamayabilir. İyi plan ise hem bugünkü gücüne uygun olur hem de haftanın ortasında yaşanan aksaklıkları karşılayacak alan bırakır.",
		),
	),
	p(t("")),
	p(
		t(
			"YKS 2027 için plan hazırlarken amacın, her günü doldurmak değil, sınırlı süreyi en çok ihtiyacın olan yerlere ayırmaktır. Ayrıntı için ",
		),
		{ type: "link", url: "/deneme-sinavlari", children: [t("deneme sınavlarına")] },
		t(" ya da "),
		{ type: "link", url: "https://www.osym.gov.tr", children: [t("ÖSYM duyurularına")] },
		t(" bakabilirsin."),
	),
	h(2, "Önce şu anki seviyeni belirle"),
	p(
		t(
			"Planın ilk adımı ders listesi değil, kısa bir durum tespitidir. Dersleri şu üç grupta ayır:",
		),
	),
	list(
		"unordered",
		li(t("Güçlü:", { bold: true }), t(" Soruyu çözebiliyorsun, kısa tekrar yeterli.")),
		li(t("Gelişiyor:", { bold: true }), t(" Bilgin var ama uygulamada hata yapıyorsun.")),
		{
			type: "list",
			format: "unordered",
			children: [
				li(t("Örnek: paragraf sorularında süre sorunu.")),
				li(t("Örnek: işlem hataları.")),
			],
		},
		li(t("Acil eşik:", { bold: true }), t(" Temel kavramı da eksikse bu derse öncelik ver.")),
	),
	{
		type: "quote",
		children: [
			t(
				"Planın başarısı, kaç saat çalıştığınla değil, hafta sonunda hangi eksiklerin azaldığıyla ölçülür.",
			),
		],
	} as unknown as StrapiBlock,
	h(2, "TYT ve AYT arasında nasıl denge kurulur?"),
	p(
		t(
			"Özellikle 11. ve 12. sınıflarda TYT temelleri ile AYT alan dersleri aynı hafta içinde ilerlemelidir. Ancak her derse eşit süre vermek doğru değildir.",
		),
		t(" Oranı "),
		t("%60 TYT / %40 AYT", { bold: true }),
		t(" olarak deneyebilirsin; "),
		t("eğik yazı", { italic: true }),
		t(" ve "),
		t("kod()", { code: true }),
		t(" örneği."),
	),
	h(3, "Sayısal öğrenciler için"),
	p(t("Matematik ve fen derslerine ayrılan süre haftalık toplamın yarısını geçmemelidir.")),
	h(3, "Eşit ağırlık öğrencileri için"),
	p(t("Türkçe–matematik dengesini koru, edebiyat için kısa günlük tekrar ekle.")),
	h(2, "Haftalık incelemede dört soruyu yanıtla"),
	list(
		"ordered",
		li(t("Hangi görevleri tamamladım?")),
		li(t("Hangi konuda hâlâ hata yapıyorum?")),
		li(t("Tampon süreyi neye harcadım?")),
		li(t("Gelecek hafta neyi değiştireceğim?")),
	),
	{
		type: "code",
		children: [t("Pazartesi  TYT Türkçe 40 dk\nSalı       TYT Fen 50 dk")],
	} as unknown as StrapiBlock,
	h(2, "Sık yapılan planlama hataları nelerdir?"),
	p(
		t(
			"En sık hata, boş bırakılmayan takvimdir. Tampon süre bırakmayan plan ilk aksaklıkta bozulur.",
		),
	),
	{
		type: "image",
		image: { ...cover, caption: "Örnek haftalık plan sayfası" },
		children: [t("")],
	} as unknown as StrapiBlock,
	p(t("Planı her pazar gözden geçir ve bir sonraki haftayı buna göre güncelle.")),
];

const blog = {
	id: 13,
	documentId: "fixture",
	title: "YKS 2027 Haftalık Çalışma Planı Nasıl Hazırlanır?",
	slug: "yks-2027-haftalik-calisma-plani",
	content,
	image: cover,
	category: "Lise",
	isPopular: true,
	createdAt: "2026-11-28T13:06:17.752Z",
	updatedAt: "2026-11-30T09:07:58.332Z",
	publishedAt: "2026-11-28T13:07:58.783Z",
	SEO: {
		id: 1,
		metaTitle: "YKS 2027 Haftalık Çalışma Planı | KetaLearn",
		metaDescription:
			"YKS 2027 haftalık çalışma planı hazırlama: seviyeni belirle, gerçek ders saatlerini hesapla, TYT ve AYT arasında denge kur ve planını her hafta gözden geçir.",
		keywords: "YKS 2027 çalışma planı",
	},
} as unknown as StrapiBlog;

export default function Fixture() {
	const page = { slug: "demo-yazilar", title: "Yükseköğretim Kurumları Sınavı" };
	const more = [1, 2, 3].map((n) => ({
		...toBlogSummary(blog, page.slug),
		id: n,
		image: n === 2 ? null : toBlogSummary(blog).image,
	}));
	return (
		<>
			<JsonLd data={blogPostingGraph(blog, page)} />
			<BlogPage blog={blog} page={page} more={more} />
			<pre id="fixture-debug" hidden>
				{JSON.stringify({ faq: extractFaq(blog), md: blogToMarkdown(blog, page.slug) })}
			</pre>
		</>
	);
}
