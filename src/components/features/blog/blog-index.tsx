"use client";

import { ArrowUpRight, Clock, Search, SearchX } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { BlogCover } from "@/components/features/blog/blog-cover";
import { CardReveal } from "@/components/motion/card-reveal";
import BlogCard from "@/components/shared/cards/blog-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { BlogSummary } from "@/lib/blog";
import { DURATION } from "@/lib/motion";
import { cn, normalizeTurkish } from "@/lib/utils";

const PAGE_SIZE = 9;
const ALL = "Tümü";
const POPULAR = "Popüler";
/** The lead story folds away slowly, so the filters under it glide up instead of jumping. */
const FOLD = {
	height: { duration: 0.6, ease: "easeInOut" },
	opacity: { duration: 0.4, ease: "easeInOut" },
} as const;

/** The lead story: a wide card with the cover on one side and the pitch on the other. */
function FeaturedPost({
	post,
	label,
	group,
}: Readonly<{ post: BlogSummary; label: string; group: string | null }>) {
	return (
		<Card className="group gap-0 overflow-hidden rounded-[2rem] py-0">
			<article className="grid lg:grid-cols-[1.2fr_1fr]">
				<div className="bg-secondary relative aspect-[16/10] overflow-hidden lg:aspect-auto lg:min-h-[27rem]">
					<BlogCover
						image={post.image}
						title={post.title}
						priority
						sizes="(min-width: 1024px) 55vw, 100vw"
						className="transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
					/>
				</div>
				<div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
					<p className="text-electric flex items-center gap-2.5 text-xs font-semibold tracking-[0.08em] uppercase">
						<span className="signal-dot" aria-hidden="true" />
						<span>{label}</span>
					</p>
					<h2 className="font-display group-hover:text-electric mt-5 text-[clamp(1.7rem,3.2vw,2.6rem)] leading-[1.08] font-extrabold tracking-[-0.04em] text-balance transition-colors">
						<Link href={post.href} className="after:absolute after:inset-0 after:z-10">
							{post.title}
						</Link>
					</h2>
					<p className="text-muted-foreground mt-4 line-clamp-4 text-base leading-relaxed">
						{post.excerpt}
					</p>
					<p className="text-muted-foreground mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium">
						{group && <span className="text-foreground">{group}</span>}
						<time dateTime={post.publishedAt}>{post.dateLabel}</time>
						<span className="inline-flex items-center gap-1">
							<Clock className="size-3.5" aria-hidden="true" />
							{post.minutes} dk okuma
						</span>
					</p>
					<span
						aria-hidden="true"
						className="bg-primary text-primary-foreground mt-8 inline-flex h-11 w-fit items-center gap-2 rounded-full px-5 text-sm font-semibold"
					>
						Yazıyı oku
						<ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
					</span>
				</div>
			</article>
		</Card>
	);
}

interface BlogIndexProps {
	posts: BlogSummary[];
	/** What the filters are: a post's category within one topic, its topic where all posts are listed. */
	filterBy?: "category" | "topic";
	/** The story on top: the newest one marked popular, or simply the newest. */
	lead?: "popular" | "newest";
}

/**
 * A list of posts, newest first. A large one leads with one story and gets search and filters;
 * a handful of posts is simply shown as cards.
 */
export function BlogIndex({
	posts,
	filterBy = "category",
	lead = "popular",
}: Readonly<BlogIndexProps>) {
	const [query, setQuery] = useState("");
	const [filter, setFilter] = useState(ALL);
	const [visible, setVisible] = useState(PAGE_SIZE);
	const groupOf = useMemo(
		() => (post: BlogSummary) =>
			filterBy === "topic" ? (post.topic?.title ?? null) : post.category,
		[filterBy],
	);

	const filters = useMemo(() => {
		const categories = [...new Set(posts.flatMap((post) => groupOf(post) ?? []))];
		const popular = posts.filter((post) => post.isPopular).length;
		return [
			// A filter that matches every post, or none, would only add noise.
			...(popular > 0 && popular < posts.length ? [POPULAR] : []),
			...(categories.length > 1 ? categories : []),
		];
	}, [posts, groupOf]);

	const browsing = query.trim() !== "" || filter !== ALL;
	const showTools = posts.length > 4;
	// With one post, or enough to fill a row beneath it, one post leads.
	const popular = lead === "popular" ? posts.find((post) => post.isPopular) : undefined;
	const featured = posts.length === 1 || posts.length >= 4 ? (popular ?? posts[0]) : null;

	const matches = useMemo(() => {
		const needle = normalizeTurkish(query.trim());
		return posts.filter((post) => {
			if (filter === POPULAR && !post.isPopular) return false;
			if (filter !== ALL && filter !== POPULAR && groupOf(post) !== filter) return false;
			return (
				!needle ||
				normalizeTurkish(`${post.title} ${post.excerpt} ${post.topic?.title ?? ""}`).includes(
					needle,
				)
			);
		});
	}, [posts, query, filter, groupOf]);

	const listed = browsing ? matches : matches.filter((post) => post.id !== featured?.id);
	const shown = listed.slice(0, visible);

	const choose = (value: string) => {
		setFilter(value);
		setVisible(PAGE_SIZE);
	};

	return (
		<>
			<AnimatePresence initial={false}>
				{featured && !browsing && (
					<m.div
						key="featured"
						initial={{ height: 0, opacity: 0, overflow: "hidden" }}
						// Clipped only while it folds: the card's shadow reaches past its edges.
						animate={{ height: "auto", opacity: 1, transitionEnd: { overflow: "visible" } }}
						exit={{ height: 0, opacity: 0, overflow: "hidden" }}
						transition={FOLD}
					>
						<div className="pb-10 sm:pb-14">
							<FeaturedPost
								post={featured}
								label={popular ? "Öne çıkan yazı" : "En yeni yazı"}
								group={groupOf(featured)}
							/>
						</div>
					</m.div>
				)}
			</AnimatePresence>

			{showTools && (
				<div className="mb-8 grid gap-4">
					<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
						<h2 className="section-title shrink-0">Tüm yazılar</h2>
						<div className="relative sm:w-72">
							<Search
								className="text-muted-foreground absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
								aria-hidden="true"
							/>
							<Input
								type="search"
								value={query}
								onChange={(event) => {
									setQuery(event.target.value);
									setVisible(PAGE_SIZE);
								}}
								placeholder="Yazılarda ara…"
								aria-label="Yazılarda ara"
								className="pl-10"
							/>
						</div>
					</div>
					{/* A row of their own: on a phone they scroll sideways, on a wider screen they wrap,
					    so every topic is in sight however many there are. */}
					{filters.length > 0 && (
						<div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
							{[ALL, ...filters].map((option) => (
								<button
									key={option}
									type="button"
									aria-pressed={filter === option}
									onClick={() => choose(option)}
									className={cn(
										"h-9 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors duration-300",
										filter === option
											? "bg-foreground text-background border-transparent"
											: "bg-card text-muted-foreground hover:text-foreground hover:border-primary/50",
									)}
								>
									{option}
								</button>
							))}
						</div>
					)}
				</div>
			)}

			{/*
				Keyed on the filter, not the search text: a tapped filter fades the old posts out before
				the new ones unroll, while typing only adds and removes the cards that change.
			*/}
			<AnimatePresence mode="wait" initial={false}>
				<m.div
					key={filter}
					// Brings the posts back when their filter is tapped again before they are gone.
					animate={{ opacity: 1, y: 0 }}
					exit={{ opacity: 0, y: 12 }}
					transition={{ duration: DURATION.base, ease: "easeInOut" }}
				>
					{shown.length > 0 && (
						<div
							className={cn(
								"grid gap-5 md:grid-cols-2",
								// Two posts sit side by side at full size instead of leaving a third column empty.
								posts.length !== 2 && "lg:grid-cols-3",
							)}
						>
							<AnimatePresence initial={false} mode="popLayout">
								{shown.map((post, index) => (
									<m.div key={post.id} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
										<CardReveal kind="curtain" index={index}>
											<BlogCard
												post={post}
												badge={groupOf(post)}
												priority={!featured && index < 3}
											/>
										</CardReveal>
									</m.div>
								))}
							</AnimatePresence>
						</div>
					)}

					{browsing && matches.length === 0 && (
						<div className="bg-card rounded-3xl border px-6 py-14 text-center">
							<SearchX className="text-muted-foreground mx-auto size-10" aria-hidden="true" />
							<h3 className="font-display mt-4 text-xl font-bold tracking-[-0.02em]">
								Aradığın yazı bulunamadı
							</h3>
							<p className="text-muted-foreground mt-2">
								Başka bir kelime dene ya da filtreyi kaldır.
							</p>
							<Button
								variant="outline"
								className="mt-6"
								onClick={() => {
									setQuery("");
									choose(ALL);
								}}
							>
								Tüm yazıları göster
							</Button>
						</div>
					)}

					{listed.length > shown.length && (
						<div className="mt-10 flex flex-col items-center gap-3">
							<Button
								variant="outline"
								size="lg"
								onClick={() => setVisible((count) => count + PAGE_SIZE)}
							>
								Daha fazla yazı göster
							</Button>
							<p className="text-muted-foreground text-sm">
								{shown.length} / {listed.length} yazı
							</p>
						</div>
					)}
				</m.div>
			</AnimatePresence>
		</>
	);
}
