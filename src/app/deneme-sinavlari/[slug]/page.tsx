import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DenemeRunner } from "@/components/features/deneme/deneme-runner";
import { SoruOnizleme } from "@/components/features/yazili/soru-onizleme";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { Badge } from "@/components/ui/badge";
import { SINAV_TURU_LABEL } from "@/lib/deneme";
import { getDeneme } from "@/lib/deneme-server";
import { aracPath } from "@/lib/hesaplama/araclar";
import { decodeSlug } from "@/lib/utils";
import { yaziliFullLabel, yaziliPath } from "@/lib/yazili";
import { yaziliOfDeneme } from "@/lib/yazili-server";
import { getRaporOgretmeni } from "@/server/deneme/rapor-ogretmeni";

const FRONTEND_URL = process.env.NEXT_PUBLIC_FRONTEND_URL || "https://ketalearn.cloud";

type PageProps = Readonly<{ params: Promise<{ slug: string }> }>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
	const slug = decodeSlug((await params).slug);
	const deneme = await getDeneme(slug);
	if (!deneme) return { title: "Deneme bulunamadı | KetaLearn" };
	const title = deneme.SEO?.metaTitle || `${deneme.baslik} – Ücretsiz Çöz | KetaLearn`;
	const description =
		deneme.SEO?.metaDescription ||
		`${deneme.baslik}: ${deneme.soruSayisi} soru, ${deneme.sureDakika} dakika. Kayıt olmadan ücretsiz çöz, netini hemen gör.`;
	const url = `${FRONTEND_URL}/deneme-sinavlari/${deneme.slug}`;
	return {
		title,
		description: description.slice(0, 160),
		keywords: deneme.SEO?.keywords ?? undefined,
		alternates: { canonical: url },
		openGraph: {
			title,
			description: description.slice(0, 160),
			url,
			type: "website",
			siteName: "KetaLearn",
			locale: "tr_TR",
			...(deneme.SEO?.metaImage?.url && { images: [{ url: deneme.SEO.metaImage.url }] }),
		},
	};
}

export default async function DenemePage({ params }: PageProps) {
	const slug = decodeSlug((await params).slug);
	const deneme = await getDeneme(slug);
	if (!deneme) notFound();
	// An exam for a school yazılı sits under its yazılı page, which links all its siblings.
	const [yazili, raporOgretmeni] = await Promise.all([
		yaziliOfDeneme(deneme).catch(() => null),
		getRaporOgretmeni(),
	]);

	return (
		<>
			<BreadcrumbNav
				breadcrumbs={[
					yazili
						? { label: yaziliFullLabel(yazili), href: yaziliPath(yazili) }
						: { label: "Deneme Sınavları", href: "/deneme-sinavlari" },
					{ label: deneme.baslik, href: `/deneme-sinavlari/${deneme.slug}` },
				]}
			/>
			<header className="border-border mb-6 border-b pb-6">
				<div className="flex flex-wrap items-center gap-2">
					<Badge>{SINAV_TURU_LABEL[deneme.sinavTuru]}</Badge>
					{deneme.sinif && <Badge variant="secondary">{deneme.sinif.title}</Badge>}
					{deneme.ders && <Badge variant="outline">{deneme.ders.title}</Badge>}
				</div>
				<h1 className="mt-4 max-w-4xl text-3xl leading-tight font-semibold tracking-[-0.045em] sm:text-4xl">
					{deneme.baslik}
				</h1>
				{deneme.aciklama && (
					<p className="text-muted-foreground mt-3 max-w-3xl leading-relaxed">{deneme.aciklama}</p>
				)}
			</header>
			<DenemeRunner deneme={deneme} raporOgretmeni={raporOgretmeni} />
			{deneme.duzeltmeler.length > 0 && (
				<section
					aria-labelledby="duzeltmeler"
					className="border-border mt-8 rounded-2xl border p-5"
				>
					<h2 id="duzeltmeler" className="font-semibold">
						Düzeltmeler
					</h2>
					<ul className="mt-2 space-y-1.5 text-sm">
						{deneme.duzeltmeler.map((d) => (
							<li key={`${d.tarih}-${d.soruNo}-${d.aciklama}`}>
								<time dateTime={d.tarih} className="text-muted-foreground">
									{new Date(d.tarih).toLocaleDateString("tr-TR", {
										timeZone: "UTC",
										day: "numeric",
										month: "long",
										year: "numeric",
									})}
								</time>
								{": "}
								{d.soruNo && <strong className="font-semibold">{d.soruNo}. soru. </strong>}
								{d.aciklama}
							</li>
						))}
					</ul>
				</section>
			)}
			{yazili && (
				<p className="text-muted-foreground mt-6 text-sm">
					Hangi konudan kaç soru geldiğini ve konuların derslerini görmek için{" "}
					<Link href={yaziliPath(yazili)} className="text-foreground font-semibold underline">
						{yaziliFullLabel(yazili)} soruları
					</Link>{" "}
					sayfasına bak.
				</p>
			)}
			{deneme.sinavTuru === "LGS" && (
				<p className="text-muted-foreground mt-6 text-sm">
					Netlerinle tahmini puanını görmek için{" "}
					<Link
						href={aracPath("lgs-puan-hesaplama")}
						className="text-foreground font-semibold underline"
					>
						LGS puan hesaplama
					</Link>{" "}
					aracını kullanabilirsin.
				</p>
			)}
			{(deneme.sinavTuru === "TYT" || deneme.sinavTuru === "AYT") && (
				<p className="text-muted-foreground mt-6 text-sm">
					Netlerinle tahmini puanını ve sıralamanı görmek için{" "}
					<Link
						href={aracPath("yks-puan-hesaplama")}
						className="text-foreground font-semibold underline"
					>
						YKS puan hesaplama
					</Link>{" "}
					aracını kullanabilirsin.
				</p>
			)}
			{/*
			 * Every question as plain HTML, without answers: search engines and answer engines read
			 * the exam's real content instead of an empty start screen. Closed by default so it does
			 * not stand between the student and the start button. Answers stay on the server.
			 */}
			{deneme.sorular.length > 0 && (
				<details className="group border-border mt-10 rounded-2xl border">
					<summary className="hover:bg-secondary/50 flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl p-5">
						<h2 className="text-lg font-semibold tracking-[-0.02em]">
							Bu sınavdaki {deneme.sorular.length} soru (cevapsız)
						</h2>
						<span className="text-muted-foreground text-sm group-open:hidden">Göster</span>
						<span className="text-muted-foreground hidden text-sm group-open:inline">Gizle</span>
					</summary>
					<div className="border-border border-t p-4 sm:p-6">
						<p className="text-muted-foreground mb-5 text-sm">
							Netin sınavı bitirince hemen görünür. Yanlış ve boş sorularının doğru cevapları,
							çözümleri ve konu konu sonucun ücretsiz raporunda yer alır; raporu açmak için ad ve
							telefon numarası istenir. Sorular KetaLearn'de yayımlanmıştır; paylaşırken
							ketalearn.cloud'u kaynak göster.
						</p>
						<SoruOnizleme sorular={deneme.sorular} />
					</div>
				</details>
			)}
		</>
	);
}
