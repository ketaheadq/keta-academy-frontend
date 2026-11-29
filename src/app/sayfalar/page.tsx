import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { PageHeader } from "@/components/shared/page-header";
import { canonicalUrl } from "@/lib/seo";
import { getPageCategories } from "@/lib/strapi";

export const metadata: Metadata = {
	title: "Tüm Sayfalar | KetaLearn",
	description:
		"Üniversite taban puanları, bölüm tanıtımları, videolar ve blog yazıları — tüm KetaLearn içerikleri.",
	alternates: { canonical: canonicalUrl("/sayfalar") },
};

export default async function SayfalarPage() {
	const pageCategories = await getPageCategories();

	return (
		<>
			<BreadcrumbNav breadcrumbs={[{ label: "Sayfalar", href: "/sayfalar" }]} />
			<PageHeader
				eyebrow="İçerik haritası"
				title={
					<>
						Bilgiye açılan <span className="text-electric">tüm kapılar.</span>
					</>
				}
				description="Taban puanları, bölüm tanıtımları, videolar ve yazılar. Aradığın içeriğe doğrudan ulaş."
			/>
			<div className="grid gap-5 md:grid-cols-2">
				{pageCategories.map((category, categoryIndex) => (
					<section key={category.id} className="bg-card rounded-2xl border p-6 sm:p-7">
						<div className="border-border mb-6 flex items-start justify-between gap-4 border-b pb-5">
							<div>
								<p className="text-muted-foreground font-mono text-[0.6rem] tracking-[0.15em] uppercase">
									Arşiv / {String(categoryIndex + 1).padStart(2, "0")}
								</p>
								<h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em]">{category.title}</h2>
							</div>
							<span className="bg-accent flex size-9 items-center justify-center rounded-full text-[#171a15]">
								<ArrowUpRight className="size-4" aria-hidden="true" />
							</span>
						</div>
						<div className="grid gap-2">
							{category.pages.map((page) => (
								<Link
									key={page.id}
									href={`/sayfalar/${page.slug}`}
									className="group hover:bg-secondary hover:border-border flex items-center justify-between gap-4 rounded-xl border border-transparent px-3 py-3 transition-colors"
								>
									<div>
										<h3 className="font-medium">{page.title}</h3>
										{page.pageType && (
											<p className="text-muted-foreground mt-1 font-mono text-[0.6rem] uppercase">
												{page.pageType}
											</p>
										)}
									</div>
									<ArrowUpRight
										className="text-muted-foreground group-hover:text-electric size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
										aria-hidden="true"
									/>
								</Link>
							))}
						</div>
					</section>
				))}
			</div>
		</>
	);
}
