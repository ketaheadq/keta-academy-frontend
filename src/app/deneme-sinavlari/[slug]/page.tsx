import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DenemeRunner } from "@/components/features/deneme/deneme-runner";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { Badge } from "@/components/ui/badge";
import { SINAV_TURU_LABEL } from "@/lib/deneme";
import { getDeneme } from "@/lib/deneme-server";
import { decodeSlug } from "@/lib/utils";
import { yaziliFullLabel, yaziliPath } from "@/lib/yazili";
import { yaziliOfDeneme } from "@/lib/yazili-server";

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
	const yazili = await yaziliOfDeneme(deneme).catch(() => null);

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
			<DenemeRunner deneme={deneme} />
		</>
	);
}
