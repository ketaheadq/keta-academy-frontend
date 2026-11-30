"use client";

import { ChevronDown, ListTree } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { BlogHeading } from "@/lib/blog";
import { cn } from "@/lib/utils";

/** How far below the top of the window a heading counts as "being read" (clears the sticky bar). */
const READING_LINE = 140;

/**
 * Table of contents for a post. A sticky rail beside the article on wide screens, a fold-out
 * panel above it on narrow ones. The links are in the server HTML either way; the script only
 * adds the highlight for the section on screen.
 */
export function BlogToc({ headings }: Readonly<{ headings: BlogHeading[] }>) {
	const [activeId, setActiveId] = useState<string | null>(headings[0]?.id ?? null);
	const [open, setOpen] = useState(false);
	const listRef = useRef<HTMLOListElement>(null);
	const [marker, setMarker] = useState<{ top: number; height: number } | null>(null);

	useEffect(() => {
		let frame = 0;
		const update = () => {
			frame = 0;
			let current = headings[0]?.id ?? null;
			for (const heading of headings) {
				const element = document.getElementById(heading.id);
				if (element && element.getBoundingClientRect().top <= READING_LINE) current = heading.id;
			}
			setActiveId(current);
		};
		const onScroll = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};
		update();
		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onScroll);
		return () => {
			window.removeEventListener("scroll", onScroll);
			window.removeEventListener("resize", onScroll);
			if (frame) cancelAnimationFrame(frame);
		};
	}, [headings]);

	// The marker slides to the active link. It is measured, not computed, because titles wrap;
	// the observer re-measures when the panel opens or the column changes width.
	useEffect(() => {
		const list = listRef.current;
		if (!list) return;
		const measure = () => {
			const link = list.querySelector<HTMLElement>(`[data-toc-id="${activeId}"]`);
			setMarker(link?.offsetHeight ? { top: link.offsetTop, height: link.offsetHeight } : null);
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(list);
		return () => observer.disconnect();
	}, [activeId]);

	if (headings.length < 2) return null;

	return (
		<nav aria-label="İçindekiler" className="bg-card rounded-2xl border lg:rounded-3xl">
			<button
				type="button"
				onClick={() => setOpen((value) => !value)}
				aria-expanded={open}
				aria-controls="blog-toc-list"
				className="flex w-full items-center gap-3 px-5 py-4 text-left lg:hidden"
			>
				<ListTree className="text-electric size-4 shrink-0" aria-hidden="true" />
				<span className="font-display text-base font-bold tracking-[-0.02em]">İçindekiler</span>
				<span className="text-muted-foreground text-sm">{headings.length} bölüm</span>
				<ChevronDown
					aria-hidden="true"
					className={cn(
						"text-muted-foreground ml-auto size-4 transition-transform duration-300",
						open && "rotate-180",
					)}
				/>
			</button>

			<div className="hidden items-center justify-between px-6 pt-6 lg:flex">
				<p className="text-muted-foreground text-xs font-semibold tracking-[0.08em] uppercase">
					İçindekiler
				</p>
				<svg viewBox="0 0 36 36" className="reading-ring size-6 -rotate-90" aria-hidden="true">
					<circle cx="18" cy="18" r="15" pathLength="100" className="reading-ring-track" />
					<circle cx="18" cy="18" r="15" pathLength="100" className="reading-ring-value" />
				</svg>
			</div>

			<div
				id="blog-toc-list"
				className={cn("px-5 pb-5 lg:block lg:px-6 lg:pb-6", !open && "hidden")}
			>
				<ol ref={listRef} className="relative border-l lg:mt-4">
					{marker && (
						<span
							aria-hidden="true"
							className="bg-electric absolute -left-px w-0.5 rounded-full transition-[transform,height] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
							style={{ height: marker.height, transform: `translateY(${marker.top}px)` }}
						/>
					)}
					{headings.map((heading) => (
						<li key={heading.id}>
							<a
								href={`#${heading.id}`}
								data-toc-id={heading.id}
								aria-current={activeId === heading.id ? "location" : undefined}
								onClick={() => setOpen(false)}
								className={cn(
									"block py-1.5 pr-1 text-sm leading-snug transition-colors",
									heading.level > 2 ? "pl-8" : "pl-4",
									activeId === heading.id
										? "text-foreground font-semibold"
										: "text-muted-foreground hover:text-foreground",
								)}
							>
								{heading.text}
							</a>
						</li>
					))}
				</ol>
			</div>
		</nav>
	);
}
