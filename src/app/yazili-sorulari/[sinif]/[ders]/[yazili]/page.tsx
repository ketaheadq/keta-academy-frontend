import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DenemeCard } from "@/components/features/deneme/deneme-card";
import { SoruOnizleme } from "@/components/features/yazili/soru-onizleme";
import {
	CardGrid,
	FaqList,
	KonuDagilimi,
	Section,
	YaziliCard,
} from "@/components/features/yazili/yazili-parts";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { JsonLd } from "@/components/shared/json-ld";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { truncate } from "@/lib/blog";
import { readOr } from "@/lib/content-cache";
import { getDeneme } from "@/lib/deneme-server";
import { canonicalUrl } from "@/lib/seo";
import { SHARE_CARD } from "@/lib/share-card";
import { yaziliGraph } from "@/lib/structured-data";
import {
	dersPath,
	parseSinifSegment,
	parseYaziliSegment,
	schoolYear,
	sinifLabel,
	sinifPath,
	YAZILI_BASE_PATH,
	type Yazili,
	yaziliDonemi,
	yaziliFullLabel,
	yaziliLabel,
	yaziliPath,
} from "@/lib/yazili";
import {
	findCourse,
	findYazili,
	getYaziliCatalog,
	type YaziliGroup,
	yaziliKonulari,
} from "@/lib/yazili-server";

/** Questions shown on the page before the exam is started. */
const PREVIEW_COUNT = 3;

// Rendered on the first visit, then served from cache (see app/layout.tsx).
export function generateStaticParams() {
	return [];
}

type PageProps = Readonly<{ params: Promise<{ sinif: string; ders: string; yazili: string }> }>;

async function load(params: PageProps["params"]) {
	const raw = await params;
	const sinif = parseSinifSegment(raw.sinif);
	const term = parseYaziliSegment(raw.yazili);
	if (!sinif || !term) return null;
	return await findYazili({ sinif, dersSlug: raw.ders, ...term });
}

function metaTitle(group: Yazili) {
	return `${yaziliFullLabel(group)} Soruları (${schoolYear()}) – Online Çöz | KetaLearn`;
}

function metaDescription(group: YaziliGroup) {
	const konular = group.konular.slice(0, 3).map((konu) => konu.ad);
	const topics = konular.length ? `${konular.join(", ")} ve daha fazlası. ` : "";
	return truncate(
		`${yaziliFullLabel(group)} soruları: ${topics}Kayıt olmadan online çöz, netini ve eksik konularını hemen gör.`,
		160,
	);
}

/** Questions a parent or student asks about this yazılı, answered from the page's own data. */
function buildFaq(group: YaziliGroup) {
	const label = yaziliFullLabel(group);
	const first = group.denemeler[0];
	const examLength = first
		? ` Sınav ${first.soruSayisi} soru ve ${first.sureDakika} dakikadır.`
		: "";
	const faq = [
		{
			question: `${label} sınavında hangi konular çıkar?`,
			answer: group.konular.length
				? `Bu seviye tespit sınavı şu konuları kapsıyor: ${group.konular.map((k) => k.ad).join(", ")}. Yazılının kesin kapsamını okulunuzun ve öğretmeninizin açıkladığı konu soru dağılım tablosu belirler.`
				: "Yazılının kesin kapsamını okulunuzun ve öğretmeninizin açıkladığı konu soru dağılım tablosu belirler.",
		},
		{
			question: `${label} ne zaman yapılır?`,
			answer: `Okullar tarihleri kendileri belirler; ${yaziliLabel(group).toLocaleLowerCase("tr")} genellikle ${yaziliDonemi(group)} döneminde yapılır. Çalışmaya sınavdan en az iki hafta önce başlamanı öneririz.`,
		},
		{
			question: "Sınavı çözmek için kayıt olmam gerekiyor mu?",
			answer:
				"Hayır. Sınavı kayıt olmadan, ücretsiz çözebilirsin. Üye olursan sonuçların hesabına kaydedilir.",
		},
		{
			question: "Sınav bitince ne görürüm?",
			answer: `Doğru, yanlış, boş sayını, netini, soruların cevaplarını ve konu konu başarını hemen görürsün. Çözümleri ve çalışman gereken konuları içeren PDF raporun form doldurmadan, ücretsiz açılır; istersen WhatsApp'tan velinle paylaşırsın.${examLength}`,
		},
	];
	return faq;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
	const group = await load(params);
	if (!group) return { title: "Sayfa bulunamadı | KetaLearn" };
	const title = metaTitle(group);
	const description = metaDescription(group);
	const url = canonicalUrl(yaziliPath(group));
	return {
		title,
		description,
		alternates: { canonical: url },
		openGraph: {
			title,
			description,
			url,
			type: "website",
			siteName: "KetaLearn",
			locale: "tr_TR",
			images: [SHARE_CARD],
		},
	};
}

export default async function YaziliPage({ params }: PageProps) {
	const group = await load(params);
	if (!group) notFound();

	const label = yaziliFullLabel(group);
	const [catalog, course, detail] = await Promise.all([
		getYaziliCatalog(),
		findCourse(group.sinif, group.dersSlug),
		readOr(getDeneme(group.denemeler[0].slug), null),
	]);
	const konular = await yaziliKonulari(group, course);
	const faq = buildFaq(group);
	const sameSubject = catalog.filter(
		(other) => other.sinif === group.sinif && other.dersSlug === group.dersSlug && other !== group,
	);
	const sameTerm = catalog.filter(
		(other) =>
			other.sinif === group.sinif &&
			other.donem === group.donem &&
			other.yazili === group.yazili &&
			other.dersSlug !== group.dersSlug,
	);
	const first = group.denemeler[0];

	return (
		<>
			<JsonLd
				data={yaziliGraph({
					path: yaziliPath(group),
					name: `${label} Soruları`,
					description: metaDescription(group),
					crumbs: [
						{ name: "Yazılı Soruları", url: canonicalUrl(YAZILI_BASE_PATH) },
						{ name: sinifLabel(group.sinif), url: canonicalUrl(sinifPath(group.sinif)) },
						{ name: group.ders, url: canonicalUrl(dersPath(group)) },
						{ name: yaziliLabel(group), url: canonicalUrl(yaziliPath(group)) },
					],
					items: group.denemeler.map((deneme) => ({
						name: deneme.baslik,
						path: `/deneme-sinavlari/${deneme.slug}`,
					})),
					faq,
					dateModified: group.lastModified,
				})}
			/>
			<BreadcrumbNav
				breadcrumbs={[
					{ label: "Yazılı Soruları", href: YAZILI_BASE_PATH },
					{ label: sinifLabel(group.sinif), href: sinifPath(group.sinif) },
					{ label: group.ders, href: dersPath(group) },
					{ label: yaziliLabel(group), href: yaziliPath(group) },
				]}
			/>
			<PageHeader
				title={`${label} soruları`}
				description={`${schoolYear()} eğitim yılı ${label.toLocaleLowerCase("tr")} sınavına hazırlan. Öğretmenlerimizin hazırladığı ${first.soruSayisi} soruluk seviye tespit sınavını kayıt olmadan online çöz; bitince netini ve hangi konularda eksik olduğunu hemen gör.`}
				actions={
					<Button asChild size="lg">
						<Link href={`/deneme-sinavlari/${first.slug}`}>
							Sınavı başlat <ArrowRight className="size-4" aria-hidden="true" />
						</Link>
					</Button>
				}
			/>

			<CardGrid heading="Sınavlar">
				{group.denemeler.map((deneme) => (
					<DenemeCard key={deneme.slug} deneme={deneme} />
				))}
			</CardGrid>

			{konular.length > 0 ? (
				<Section title="Konulara göre soru dağılımı" id="konular">
					<p className="text-muted-foreground mb-5 max-w-3xl">
						Seviye tespit {group.denemeler.length > 1 ? "sınavlarındaki" : "sınavındaki"}{" "}
						{konular.reduce((total, konu) => total + konu.soru, 0)} sorunun konulara dağılımı ve
						çalışırken izleyebileceğin ücretsiz dersler. Bu, KetaLearn sınavının dağılımıdır; kesin
						kapsam için okulunun konu soru dağılım tablosuna da bak.
					</p>
					<KonuDagilimi konular={konular} />
				</Section>
			) : (
				group.konular.length > 0 && (
					<Section title="Bu yazılıda çıkan konular" id="konular">
						<ul className="text-muted-foreground grid list-disc gap-x-8 gap-y-1 pl-5 sm:grid-cols-2">
							{group.konular.map((konu) => (
								<li key={konu.slug}>{konu.ad}</li>
							))}
						</ul>
						<p className="text-muted-foreground mt-3 text-sm">
							Kesin kapsam için okulunun konu soru dağılım tablosuna da bak.
						</p>
					</Section>
				)
			)}

			{detail && detail.sorular.length > 0 && (
				<Section
					title={`Sınavdan ilk ${Math.min(PREVIEW_COUNT, detail.sorular.length)} soru`}
					id="ornek-sorular"
				>
					<SoruOnizleme sorular={detail.sorular.slice(0, PREVIEW_COUNT)} />
					<p className="text-muted-foreground mt-4">
						Cevaplar ve konu raporu sınavı bitirince açılır.{" "}
						<Link
							href={`/deneme-sinavlari/${first.slug}`}
							className="text-foreground font-semibold underline"
						>
							Tüm {detail.sorular.length} soruyu çöz
						</Link>
					</p>
				</Section>
			)}

			<Section title="Nasıl çalışır?" id="nasil">
				<ol className="grid gap-4 sm:grid-cols-3">
					{[
						[
							"Kayıt olmadan çöz",
							`${first.sureDakika} dakikalık sınavı telefondan ya da bilgisayardan çöz.`,
						],
						["Netini hemen gör", "Doğru, yanlış, boş sayın ve netin sınav biter bitmez ekranda."],
						[
							"Eksiklerini kapat",
							"Konu konu başarın ve çalışman gereken konular ücretsiz raporunda. Form doldurman gerekmez.",
						],
					].map(([title, text], index) => (
						<li key={title} className="bg-card rounded-2xl border p-5">
							<span className="text-muted-foreground font-mono text-xs">{index + 1}</span>
							<h3 className="mt-2 font-semibold">{title}</h3>
							<p className="text-muted-foreground mt-1 text-sm leading-relaxed">{text}</p>
						</li>
					))}
				</ol>
			</Section>

			<Section title="Sıkça sorulan sorular" id="sss">
				<FaqList faq={faq} />
			</Section>

			{(course || sameSubject.length > 0) && (
				<Section title={`${sinifLabel(group.sinif)} ${group.ders}: diğer yazılılar`} id="diger">
					{sameSubject.length > 0 && (
						<CardGrid>
							{sameSubject.map((other) => (
								<YaziliCard key={yaziliPath(other)} group={other} />
							))}
						</CardGrid>
					)}
					{course && (
						<p className="text-muted-foreground mt-4">
							Eksik konular için{" "}
							<Link
								href={`/dersler/${course.slug}`}
								className="text-foreground font-semibold underline"
							>
								{course.title} konu anlatımı videoları
							</Link>{" "}
							ücretsiz.
						</p>
					)}
				</Section>
			)}

			{sameTerm.length > 0 && (
				<Section
					title={`${sinifLabel(group.sinif)} ${yaziliLabel(group)}: diğer dersler`}
					id="diger-dersler"
				>
					<ul className="flex flex-wrap gap-2">
						{sameTerm.map((other) => (
							<li key={yaziliPath(other)}>
								<Link
									href={yaziliPath(other)}
									className="border-border hover:bg-secondary inline-flex rounded-full border px-4 py-2 text-sm font-medium transition-colors"
								>
									{yaziliFullLabel(other)}
								</Link>
							</li>
						))}
					</ul>
				</Section>
			)}

			<Section title="Birebir destek" id="ozel-ders">
				<p className="text-muted-foreground">
					Raporda eksik çıkan konuları bir öğretmenle çalışmak istersen{" "}
					<Link href="/ozel-ders" className="text-foreground font-semibold underline">
						özel ders veren öğretmenleri
					</Link>{" "}
					incele; raporunu öğretmene gönderirsen ilk görüşmede birlikte değerlendirebilirsiniz.
				</p>
			</Section>
		</>
	);
}
