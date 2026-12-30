import { ArrowRight, Calculator, ClipboardCheck, FileText, PlayCircle } from "lucide-react";
import Link from "next/link";
import type { BlogLink } from "@/lib/blog-links";

const ICONS = { hesaplama: Calculator, ders: PlayCircle, deneme: ClipboardCheck, yazili: FileText };

/** Under a post: the site's own calculator, course, exam and written-exam page on its subject. */
export function BlogLinks({ links }: Readonly<{ links: BlogLink[] }>) {
	return (
		<section aria-labelledby="blog-links" className="mb-10">
			<h2 id="blog-links" className="font-display text-2xl font-bold tracking-[-0.03em]">
				Okuduğunu uygula
			</h2>
			<ul className="bg-card mt-5 divide-y overflow-hidden rounded-3xl border">
				{links.map((link) => {
					const Icon = ICONS[link.tur];
					return (
						<li key={link.tur}>
							<Link
								href={link.href}
								className="group hover:bg-secondary/60 focus-visible:bg-secondary/60 flex items-center gap-4 p-4 transition-colors sm:gap-5 sm:p-5"
							>
								<span className="bg-secondary text-electric grid size-11 shrink-0 place-items-center rounded-2xl">
									<Icon className="size-5" aria-hidden="true" />
								</span>
								<span className="min-w-0 flex-1">
									<span className="text-muted-foreground block text-xs font-semibold">
										{link.etiket}
									</span>
									<span className="font-display mt-0.5 block text-lg leading-snug font-bold tracking-[-0.02em]">
										{link.baslik}
									</span>
									<span className="text-muted-foreground mt-1 block text-sm leading-relaxed">
										{link.aciklama}
									</span>
								</span>
								<ArrowRight
									className="text-muted-foreground size-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
									aria-hidden="true"
								/>
							</Link>
						</li>
					);
				})}
			</ul>
		</section>
	);
}
