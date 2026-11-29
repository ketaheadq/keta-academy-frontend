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
				"border-border relative mb-8 border-b pb-8 sm:mb-10 sm:pb-10",
				align === "center" && "text-center",
			)}
		>
			<div
				className={cn(
					"flex flex-col gap-7",
					actions && "lg:flex-row lg:items-end lg:justify-between",
					align === "center" && "items-center text-center",
				)}
			>
				<div className={cn("max-w-4xl", align === "center" && "mx-auto")}>
					<p className="eyebrow flex items-center gap-2.5">
						<span className="bg-accent size-2 shrink-0" aria-hidden="true" />
						{eyebrow}
					</p>
					<h1 className="display-title mt-5">{title}</h1>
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
				"mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between",
				className,
			)}
		>
			<div>
				{eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
				<h2 id={id} className="section-title">
					{title}
				</h2>
				{description && (
					<p className="text-muted-foreground mt-2 max-w-xl text-sm leading-relaxed sm:text-base">
						{description}
					</p>
				)}
			</div>
			{action && <div className="shrink-0">{action}</div>}
		</div>
	);
}
