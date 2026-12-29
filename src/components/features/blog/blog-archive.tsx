"use client";

import { ArrowUpRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { BlogCover } from "@/components/features/blog/blog-cover";
import { Button } from "@/components/ui/button";
import type { BlogSummary } from "@/lib/blog";

const STEP = 5;

/** Every post, newest first, behind a button: each click shows five more. */
export function BlogArchive({ posts }: Readonly<{ posts: BlogSummary[] }>) {
	const [visible, setVisible] = useState(0);
	const shown = posts.slice(0, visible);
	const remaining = posts.length - shown.length;

	if (!posts.length) return null;

	return (
		<section aria-label="Tüm yazılar" className="mt-10">
			{shown.length > 0 && (
				<>
					<h2 className="section-title mb-6">Tüm yazılar</h2>
					<ul className="grid gap-3">
						{shown.map((post) => (
							<li
								key={post.id}
								className="group bg-card hover:border-primary/50 relative flex items-center gap-4 rounded-2xl border p-3 transition-colors sm:gap-6 sm:p-4"
							>
								<div className="bg-secondary relative aspect-[16/10] w-28 shrink-0 overflow-hidden rounded-xl sm:w-44">
									<BlogCover
										image={post.image}
										title={post.title}
										sizes="(min-width: 640px) 176px, 112px"
									/>
								</div>
								<div className="min-w-0 flex-1">
									<h3 className="group-hover:text-electric line-clamp-2 leading-snug font-semibold tracking-[-0.02em] transition-colors sm:text-lg">
										<Link href={post.href} className="after:absolute after:inset-0">
											{post.title}
										</Link>
									</h3>
									<p className="text-muted-foreground mt-1.5 hidden text-sm leading-relaxed sm:line-clamp-2">
										{post.excerpt}
									</p>
									<p className="text-muted-foreground mt-2 flex flex-wrap gap-x-3 text-xs font-medium">
										<time dateTime={post.publishedAt}>{post.dateLabel}</time>
										<span>{post.minutes} dk okuma</span>
									</p>
								</div>
								<ArrowUpRight
									className="text-muted-foreground group-hover:text-electric mr-2 hidden size-4 shrink-0 transition-colors sm:block"
									aria-hidden="true"
								/>
							</li>
						))}
					</ul>
				</>
			)}

			<div className="mt-8 flex flex-col items-center gap-3">
				{remaining > 0 && (
					<Button variant="outline" size="lg" onClick={() => setVisible((count) => count + STEP)}>
						{shown.length === 0
							? "Tüm yazıları göster"
							: `${Math.min(STEP, remaining)} yazı daha göster`}
						<ChevronDown className="size-4" aria-hidden="true" />
					</Button>
				)}
				{shown.length > 0 && (
					<p className="text-muted-foreground text-sm" aria-live="polite">
						{shown.length} / {posts.length} yazı
					</p>
				)}
			</div>
		</section>
	);
}
