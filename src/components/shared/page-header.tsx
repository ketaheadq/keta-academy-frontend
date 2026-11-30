import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
	eyebrow: string;
	title: ReactNode;
	description?: ReactNode;
	actions?: ReactNode;
	align?: "left" | "center";
}

export function PageHeader({
	eyebrow,
	title,
	description,
	actions,
	align = "left",
}: Readonly<PageHeaderProps>) {
	return (
		<section
			className={cn(
				"glass holo-edge hud-corners relative mb-10 overflow-hidden rounded-[2rem] px-6 py-10 sm:mb-14 sm:px-10 sm:py-14 lg:px-14",
				align === "center" && "text-center",
			)}
		>
			{/* Ambient light inside the header panel. */}
			<div
				aria-hidden="true"
				className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-[radial-gradient(circle,var(--glow-electric),transparent_70%)] blur-2xl"
			/>
			<div
				aria-hidden="true"
				className="pointer-events-none absolute -bottom-28 -left-10 size-72 rounded-full bg-[radial-gradient(circle,var(--glow-lime),transparent_70%)] blur-2xl"
			/>
			<div
				className={cn(
					"relative flex flex-col gap-8",
					actions && "lg:flex-row lg:items-end lg:justify-between",
					align === "center" && "items-center text-center",
				)}
			>
				<div className={cn("max-w-4xl", align === "center" && "mx-auto")}>
					<p className="eyebrow">{eyebrow}</p>
					<h1 className="display-title text-holo mt-5">{title}</h1>
					{description && (
						<p
							className={cn(
								"text-muted-foreground mt-5 max-w-2xl text-base leading-relaxed text-pretty sm:text-lg",
								align === "center" && "mx-auto",
							)}
						>
							{description}
						</p>
					)}
				</div>
				{actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
			</div>
		</section>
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
					{title}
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
