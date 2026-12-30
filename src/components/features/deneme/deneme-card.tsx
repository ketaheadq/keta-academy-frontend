import { ArrowUpRight, Clock, FileQuestion, Users } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { type DenemeCardData, SINAV_TURU_LABEL } from "@/lib/deneme";

export function DenemeCard({ deneme }: Readonly<{ deneme: DenemeCardData }>) {
	return (
		<article className="interactive-card glass group relative flex h-full flex-col rounded-3xl p-5 transition-[translate,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 sm:p-6">
			<div className="mb-5 flex items-start justify-between gap-3">
				<div className="flex flex-wrap gap-1.5">
					<Badge>{SINAV_TURU_LABEL[deneme.sinavTuru]}</Badge>
					{deneme.sinif && <Badge variant="secondary">{deneme.sinif.title}</Badge>}
				</div>
				<span className="bg-foreground/[0.06] text-muted-foreground group-hover:bg-lime group-hover:text-ink flex size-9 shrink-0 items-center justify-center rounded-full transition-[background-color,color,box-shadow] group-hover:shadow-[0_0_24px_-4px_rgb(245_165_36/0.8)]">
					<ArrowUpRight
						className="size-4 transition-transform group-hover:rotate-45"
						aria-hidden="true"
					/>
				</span>
			</div>
			<h3 className="font-display text-foreground text-lg leading-[1.25] font-bold tracking-[-0.02em]">
				<Link href={`/deneme-sinavlari/${deneme.slug}`} className="after:absolute after:inset-0">
					{deneme.baslik}
				</Link>
			</h3>
			{deneme.aciklama && (
				<p className="text-muted-foreground mt-3 line-clamp-2 text-sm leading-relaxed">
					{deneme.aciklama}
				</p>
			)}
			<div className="text-muted-foreground mt-5 mb-5 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium">
				<span className="flex items-center gap-1.5">
					<FileQuestion className="size-4" aria-hidden="true" /> {deneme.soruSayisi} soru
				</span>
				<span className="flex items-center gap-1.5">
					<Clock className="size-4" aria-hidden="true" /> {deneme.sureDakika} dk
				</span>
				{deneme.cozenSayisi !== null && (
					<span className="flex items-center gap-1.5">
						<Users className="size-4" aria-hidden="true" />
						{deneme.cozenSayisi.toLocaleString("tr-TR")} kişi
					</span>
				)}
			</div>
			<div className="border-border mt-auto flex items-center justify-between border-t pt-4">
				<span className="text-sm font-semibold">Ücretsiz çöz</span>
				<span className="text-primary text-sm font-semibold transition-transform group-hover:translate-x-0.5">
					Başla →
				</span>
			</div>
		</article>
	);
}
