import { ArrowUpRight, Clock } from "lucide-react";
import Link from "next/link";
import { BlogCover } from "@/components/features/blog/blog-cover";
import { Card } from "@/components/ui/card";
import type { BlogSummary } from "@/lib/blog";
import { cn } from "@/lib/utils";

interface BlogCardProps {
	post: BlogSummary;
	/** The label on the cover; the post's category unless the list groups its posts another way. */
	badge?: string | null;
	className?: string;
	/** Loads the cover eagerly; for cards that are on screen when the page opens. */
	priority?: boolean;
}

/** One post in a grid. The whole card is the link; the title carries it for screen readers. */
export default function BlogCard({
	post,
	badge = post.category,
	className,
	priority,
}: Readonly<BlogCardProps>) {
	return (
		<Card className={cn("group h-full gap-0 overflow-hidden py-0", className)}>
			<article className="flex h-full flex-col">
				<div className="bg-secondary relative aspect-[16/10] overflow-hidden">
					<BlogCover
						image={post.image}
						title={post.title}
						priority={priority}
						sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
						className="transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
					/>
					{badge && (
						<span className="glass-dark absolute top-3 left-3 rounded-full px-3 py-1 text-[0.7rem] font-semibold tracking-wide">
							{badge}
						</span>
					)}
				</div>

				<div className="flex flex-1 flex-col p-5 sm:p-6">
					<p className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
						<time dateTime={post.publishedAt}>{post.dateLabel}</time>
						<span aria-hidden="true" className="bg-border size-1 rounded-full" />
						<span className="inline-flex items-center gap-1">
							<Clock className="size-3.5" aria-hidden="true" />
							{post.minutes} dk okuma
						</span>
					</p>
					<h3 className="font-display group-hover:text-electric mt-3 text-xl leading-[1.2] font-bold tracking-[-0.03em] text-balance transition-colors">
						<Link href={post.href} className="after:absolute after:inset-0 after:z-10">
							{post.title}
						</Link>
					</h3>
					<p className="text-muted-foreground mt-3 line-clamp-3 text-sm leading-relaxed">
						{post.excerpt}
					</p>
					<span
						aria-hidden="true"
						className="text-electric mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold"
					>
						Yazıyı oku
						<ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
					</span>
				</div>
			</article>
		</Card>
	);
}
