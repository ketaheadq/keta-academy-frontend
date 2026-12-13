import { ArrowLeft, FileText } from "lucide-react";
import Link from "next/link";
import RichTextRenderer from "@/components/shared/content/rich-text-renderer";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import type { CmsBlock } from "@/lib/cms";

type LegalDocument = { text?: CmsBlock[] | null; updatedAt?: string } | null;

/**
 * Privacy policy, terms of service and similar pages: the text comes from a single type in the panel
 * (headings, lists and links kept), the contact e-mail from the contact page.
 */
export function LegalPage({
	title,
	document,
	email,
}: Readonly<{ title: string; document: LegalDocument; email: string | null }>) {
	const blocks = Array.isArray(document?.text) ? document.text : [];
	const updatedAt = document?.updatedAt
		? new Date(document.updatedAt).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" })
		: null;

	return (
		<div className="mx-auto max-w-3xl">
			<Button asChild variant="outline" className="mb-6 w-fit rounded-xl">
				<Link href="/">
					<ArrowLeft className="size-4" aria-hidden="true" />
					<span>Ana sayfaya dön</span>
				</Link>
			</Button>

			<PageHeader
				eyebrow="Yasal bilgilendirme"
				title={title}
				description={updatedAt ? `Son güncelleme: ${updatedAt}` : undefined}
			/>

			<article className="bg-card border-border rounded-2xl border p-6 sm:p-10 lg:p-12">
				{blocks.length > 0 ? (
					<div
						className="[&_h2]:border-border [&_a]:text-electric [&_li]:marker:text-electric [&_blockquote]:border-accent [&_blockquote]:bg-muted wrap-break-word [&_blockquote]:rounded-r-xl [&_h1]:mt-0 [&_h1]:text-3xl [&_h1]:tracking-[-0.045em] [&_h2]:mt-10 [&_h2]:border-t [&_h2]:pt-8 [&_h2]:text-2xl [&_h2]:tracking-[-0.04em] [&_h3]:mt-8 [&_h3]:text-xl [&_h3]:tracking-[-0.03em] [&_img]:rounded-xl [&_p]:leading-relaxed [&_pre]:rounded-xl"
						style={{ hyphens: "auto" }}
					>
						<RichTextRenderer content={blocks} />
					</div>
				) : (
					<div className="bg-muted/50 border-border rounded-xl border border-dashed px-6 py-12 text-center">
						<FileText className="text-muted-foreground mx-auto mb-4 size-10" aria-hidden="true" />
						<p className="text-muted-foreground text-sm">Bu metin henüz yayınlanmadı.</p>
					</div>
				)}
			</article>

			<p className="bg-muted/50 border-border text-muted-foreground mt-6 rounded-2xl border p-5 text-sm leading-relaxed">
				Sorularınız için{" "}
				{email ? (
					<>
						<a
							href={`mailto:${email}`}
							className="accent-link text-electric inline-block font-medium"
						>
							{email}
						</a>{" "}
						adresinden
					</>
				) : (
					<Link href="/iletisim" className="accent-link text-electric inline-block font-medium">
						iletişim sayfamızdan
					</Link>
				)}{" "}
				bize ulaşabilirsiniz.
			</p>
		</div>
	);
}
