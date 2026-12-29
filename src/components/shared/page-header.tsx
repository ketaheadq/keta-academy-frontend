import type { ReactNode } from "react";
import { FlyingText } from "@/components/motion/flying-text";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
	/** Kept for callers; no longer shown, the title says enough. */
	eyebrow?: string;
	title: ReactNode;
	description?: ReactNode;
	actions?: ReactNode;
	align?: "left" | "center";
}

/**
 * The top of an inner page: a title, one line of context and optional actions.
 * Deliberately small, so the page's own content starts above the fold.
 */
export function PageHeader({
	title,
	description,
	actions,
	align = "left",
}: Readonly<PageHeaderProps>) {
	return (
		<header
			className={cn(
				"mb-8 flex flex-col gap-5 sm:mb-10",
				actions && "lg:flex-row lg:items-end lg:justify-between",
				align === "center" && "items-center text-center",
			)}
		>
			<div className={cn("max-w-3xl", align === "center" && "mx-auto")}>
				<h1 className="font-display text-3xl leading-tight font-extrabold tracking-[-0.03em] text-balance sm:text-4xl">
					{typeof title === "string" ? <FlyingText text={title} trigger="load" /> : title}
				</h1>
				{description && (
					<p
						className={cn(
							"text-muted-foreground mt-2 max-w-2xl text-base leading-relaxed text-pretty sm:text-lg",
							align === "center" && "mx-auto",
						)}
					>
						{description}
					</p>
				)}
			</div>
			{actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
		</header>
	);
}

interface SectionHeaderProps {
	id?: string;
	eyebrow?: string;
	title: ReactNode;
	description?: ReactNode;
	action?: ReactNode;
	className?: string;
}

export function SectionHeader({
	id,
	eyebrow,
	title,
	description,
	action,
	className,
}: Readonly<SectionHeaderProps>) {
	return (
		<div
			className={cn(
				"mb-7 flex flex-col gap-5 sm:mb-10 sm:flex-row sm:items-end sm:justify-between",
				className,
			)}
		>
			<div className="max-w-2xl">
				{eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
				<h2 id={id} className="section-title">
					{typeof title === "string" ? <FlyingText text={title} /> : title}
				</h2>
				{description && (
					<p className="text-muted-foreground mt-3 max-w-xl text-sm leading-relaxed sm:text-base">
						{description}
					</p>
				)}
			</div>
			{action && <div className="shrink-0">{action}</div>}
		</div>
	);
}

/** Pill-shaped "see all" link used as a SectionHeader action. */
export const sectionActionClass =
	"group glass hover:border-electric/50 inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-[border-color,box-shadow] hover:shadow-[0_10px_30px_-12px_var(--glow-electric)]";
