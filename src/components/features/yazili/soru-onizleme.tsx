import Image from "next/image";
import RichTextRenderer from "@/components/shared/content/rich-text-renderer";
import type { DenemeDetail, Media } from "@/lib/deneme";

function MediaImage({ media, className }: Readonly<{ media: Media; className?: string }>) {
	if (!media?.url) return null;
	return (
		<Image
			src={media.url}
			alt={media.alt}
			width={media.width ?? 800}
			height={media.height ?? 450}
			className={className ?? "mt-3 h-auto max-w-full rounded-lg"}
			unoptimized
		/>
	);
}

/**
 * The first questions of an exam, as plain readable HTML (no answers): what the yazılı page
 * shows so a parent sees the level and a search engine sees real questions, not only a button.
 */
export function SoruOnizleme({ sorular }: Readonly<{ sorular: DenemeDetail["sorular"] }>) {
	return (
		<ol className="space-y-4">
			{sorular.map((soru) => (
				<li key={soru.no} className="bg-card rounded-2xl border p-4 shadow-sm sm:p-6">
					<h3 className="text-muted-foreground mb-3 text-sm font-semibold">{soru.no}. soru</h3>
					<div className="text-foreground">
						<RichTextRenderer content={soru.metin} />
					</div>
					<MediaImage media={soru.gorsel} />
					<ul className="mt-4 grid gap-2 sm:grid-cols-2">
						{soru.secenekler.map((secenek) => (
							<li key={secenek.harf} className="flex items-start gap-3 rounded-xl border p-3">
								<span className="bg-secondary text-foreground flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold">
									{secenek.harf}
								</span>
								<span className="min-w-0 pt-0.5">
									{secenek.metin}
									<MediaImage
										media={secenek.gorsel}
										className="mt-2 max-h-28 w-auto max-w-[min(100%,14rem)] object-contain"
									/>
								</span>
							</li>
						))}
					</ul>
				</li>
			))}
		</ol>
	);
}
