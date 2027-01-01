"use client";

import { ArrowRight, ChevronDown } from "lucide-react";
import { m } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { PostAge } from "@/components/features/blog/post-age";
import type { BlogSummary } from "@/lib/blog";
import type { CmsPageCategory } from "@/lib/cms";
import { isActivePath, latestPostsOf, navItemClass, postTotalOf } from "@/lib/navbar-page-links";
import { cn } from "@/lib/utils";
import { useBlogMenu } from "./use-blog-menu";

interface DesktopDropdownProps {
	category: CmsPageCategory;
	/** The site's newest posts; the menu shows the ones under this category's topics. */
	latest: BlogSummary[];
}

/** Closing is delayed so moving the pointer across the gap to the panel does not dismiss it. */
const CLOSE_DELAY_MS = 140;
const LATEST_COUNT = 4;

const columnLabel =
	"text-muted-foreground px-2.5 pt-2 pb-1.5 text-[0.7rem] font-semibold tracking-[0.08em] uppercase";

/** A post in the menu: a small cover, the title, and when it came out under which topic. */
function LatestPost({ post, onNavigate }: Readonly<{ post: BlogSummary; onNavigate: () => void }>) {
	return (
		<Link
			role="menuitem"
			href={post.href}
			onClick={onNavigate}
			className="group/post hover:bg-secondary focus-visible:bg-secondary flex items-center gap-3 rounded-xl p-2 transition-colors"
		>
			<span className="bg-secondary relative aspect-[4/3] w-[4.5rem] shrink-0 overflow-hidden rounded-lg">
				{post.image ? (
					// Decorative: the title is right beside it.
					<Image src={post.image.url} alt="" fill sizes="72px" className="object-cover" />
				) : (
					<span
						aria-hidden="true"
						className="console font-display absolute inset-0 flex items-center justify-center text-xl font-extrabold text-white/40"
					>
						{post.title.trim().charAt(0).toLocaleUpperCase("tr-TR")}
					</span>
				)}
			</span>
			<span className="min-w-0">
				<span className="group-hover/post:text-primary line-clamp-2 text-sm leading-snug font-semibold transition-colors">
					{post.title}
				</span>
				<span className="text-muted-foreground mt-1 flex items-center gap-1.5 text-xs font-medium">
					<PostAge publishedAt={post.publishedAt} dateLabel={post.dateLabel} className="shrink-0" />
					{post.topic && (
						<>
							<span aria-hidden="true" className="bg-border size-1 shrink-0 rounded-full" />
							<span className="truncate">{post.topic.title}</span>
						</>
					)}
				</span>
			</span>
		</Link>
	);
}

export default function DesktopDropdown(props: Readonly<DesktopDropdownProps>) {
	const [open, setOpen] = useState(false);
	const menu = useBlogMenu(open);
	const category = menu?.categories.find((item) => item.id === props.category.id) ?? props.category;
	const posts = latestPostsOf(category, menu?.latest ?? props.latest, LATEST_COUNT);
	const postTotal = postTotalOf(category);
	const close = () => setOpen(false);
	const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const menuId = useId();
	const pathname = usePathname();
	const hasCurrentPage = category.pages.some((page) =>
		isActivePath(pathname, `/blog/${page.slug}`),
	);

	const keepOpen = () => {
		clearTimeout(closeTimer.current);
		setOpen(true);
	};
	const scheduleClose = () => {
		closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
	};

	useEffect(() => () => clearTimeout(closeTimer.current), []);

	useEffect(() => {
		if (!open) return;
		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			setOpen(false);
			triggerRef.current?.focus();
		};
		document.addEventListener("keydown", closeOnEscape);
		return () => document.removeEventListener("keydown", closeOnEscape);
	}, [open]);

	return (
		<div className="relative">
			<button
				ref={triggerRef}
				type="button"
				aria-expanded={open}
				aria-haspopup="menu"
				aria-controls={menuId}
				// Hover and focus open the menu too, so a toggling click would shut it again at once
				// (and a tap, which focuses and then clicks, would never open it). Escape, moving
				// away or focusing elsewhere closes it.
				onClick={keepOpen}
				onMouseEnter={keepOpen}
				onMouseLeave={scheduleClose}
				onFocus={keepOpen}
				onBlur={scheduleClose}
				data-active={hasCurrentPage}
				className={`${navItemClass} aria-expanded:bg-secondary aria-expanded:text-foreground`}
			>
				<span>{category.title}</span>
				<m.span
					animate={{ rotate: open ? 180 : 0 }}
					transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
					aria-hidden="true"
					className="flex"
				>
					<ChevronDown className="size-4 opacity-70" />
				</m.span>
			</button>
			{/* Always rendered, so the links are in the server HTML for crawlers; closed, the panel is
			    invisible and inert. The visibility transition keeps it shown while it fades out. */}
			<div
				id={menuId}
				role="menu"
				tabIndex={-1}
				inert={!open}
				data-open={open}
				onMouseEnter={keepOpen}
				onMouseLeave={scheduleClose}
				onFocus={keepOpen}
				onBlur={(e) => {
					if (!e.currentTarget.contains(e.relatedTarget as Node | null)) scheduleClose();
				}}
				onKeyDown={(e) => {
					if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
					const items = Array.from(
						e.currentTarget.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]'),
					);
					if (items.length === 0) return;
					e.preventDefault();
					const currentIndex = items.indexOf(document.activeElement as HTMLAnchorElement);
					let nextIndex: number;
					if (e.key === "Home") nextIndex = 0;
					else if (e.key === "End") nextIndex = items.length - 1;
					else if (e.key === "ArrowDown") nextIndex = (currentIndex + 1) % items.length;
					else nextIndex = (currentIndex - 1 + items.length) % items.length;
					items[nextIndex]?.focus();
				}}
				className={cn(
					"bg-popover text-popover-foreground invisible absolute top-full z-50 mt-2 -translate-y-2 overflow-hidden rounded-2xl border opacity-0 shadow-[var(--shadow-float)] transition-[opacity,translate,visibility] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] data-[open=true]:visible data-[open=true]:translate-y-0 data-[open=true]:opacity-100 motion-reduce:transition-none",
					// With posts beside the topics the panel is wide, so it is centred under its trigger
					// instead of running off the right edge of a small laptop.
					posts.length > 0
						? "left-1/2 grid w-[min(41rem,calc(100vw-2rem))] -translate-x-1/2 grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
						: "left-0 w-64",
				)}
			>
				{posts.length > 0 && (
					<div className="p-1.5">
						<p className={columnLabel}>Son yazılar</p>
						{posts.map((post) => (
							<LatestPost key={post.id} post={post} onNavigate={close} />
						))}
					</div>
				)}
				<div className={cn("p-1.5", posts.length > 0 && "border-l")}>
					{posts.length > 0 && <p className={columnLabel}>Konular</p>}
					{category.pages.map((page) => (
						<Link
							key={`page-${page.id}`}
							role="menuitem"
							href={`/blog/${page.slug}`}
							aria-current={isActivePath(pathname, `/blog/${page.slug}`) ? "page" : undefined}
							onClick={close}
							className="dropdown-item aria-[current=page]:text-primary flex items-baseline justify-between gap-3 rounded-lg px-3 py-2 text-[0.95rem] leading-snug font-medium"
						>
							<span>{page.title}</span>
							{page.postCount ? (
								<>
									<span
										aria-hidden="true"
										className="text-muted-foreground text-xs font-medium tabular-nums"
									>
										{page.postCount}
									</span>
									<span className="sr-only">, {page.postCount} yazı</span>
								</>
							) : null}
						</Link>
					))}
				</div>
				<div className="col-span-full border-t p-1.5">
					<Link
						role="menuitem"
						href="/blog"
						onClick={close}
						className="dropdown-item text-primary flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-semibold"
					>
						<span className="inline-flex items-center gap-1.5">
							{postTotal > 0 ? "Tüm yazılar" : "Tümünü gör"}
							<ArrowRight className="size-4" aria-hidden="true" />
						</span>
						{postTotal > 0 && (
							<span className="text-muted-foreground text-xs font-medium tabular-nums">
								{postTotal} yazı
							</span>
						)}
					</Link>
				</div>
			</div>
		</div>
	);
}
