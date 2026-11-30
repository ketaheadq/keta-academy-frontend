"use client";

import { ChevronRight, HouseIcon } from "lucide-react";
import type { Variants } from "motion/react";
import { m } from "motion/react";
import Link from "next/link";
import { Fragment } from "react";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useIsClientNavigation } from "@/hooks/useIsClientNavigation";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface BreadcrumbNavProps {
	breadcrumbs: {
		label: string;
		href: string;
	}[];
}

const containerVariants: Variants = {
	hidden: { opacity: 0, y: -6 },
	shown: {
		opacity: 1,
		y: 0,
		transition: {
			duration: DURATION.base,
			ease: EASE_OUT,
			staggerChildren: 0.04,
			delayChildren: 0.03,
		},
	},
};

const crumbVariants: Variants = {
	hidden: { opacity: 0, x: -6 },
	shown: { opacity: 1, x: 0, transition: { duration: DURATION.base, ease: EASE_OUT } },
};

export function BreadcrumbNav({ breadcrumbs }: Readonly<BreadcrumbNavProps>) {
	const isNavigation = useIsClientNavigation();
	return (
		<div className="border-border bg-muted/35 relative mb-7 border-y">
			<m.div
				className="mx-auto flex min-h-12 w-full items-center px-1 py-2"
				variants={containerVariants}
				initial={isNavigation ? "hidden" : false}
				animate="shown"
			>
				<Breadcrumb className="w-full min-w-0">
					<BreadcrumbList className="no-scrollbar w-full flex-nowrap gap-1 overflow-x-auto sm:gap-1.5">
						<BreadcrumbItem className="shrink-0">
							<m.span variants={crumbVariants} className="inline-flex">
								<BreadcrumbLink
									asChild
									className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex items-center gap-2 rounded-md px-2 py-1.5 font-mono text-[0.62rem] tracking-[0.08em] uppercase focus-visible:ring-2 focus-visible:outline-none"
								>
									<Link href="/" aria-label="Anasayfa">
										<HouseIcon className="size-3.5" />
										<span className="hidden sm:inline">Anasayfa</span>
									</Link>
								</BreadcrumbLink>
							</m.span>
						</BreadcrumbItem>

						{breadcrumbs.map((breadcrumb, index) => {
							const isCurrent = index === breadcrumbs.length - 1;
							return (
								<Fragment key={breadcrumb.href}>
									<BreadcrumbSeparator className="text-muted-foreground/40 shrink-0 px-0.5">
										<m.span variants={crumbVariants} className="inline-flex">
											<ChevronRight className="size-3" />
										</m.span>
									</BreadcrumbSeparator>
									<BreadcrumbItem className={cn(isCurrent ? "min-w-0 flex-1" : "shrink-0")}>
										<m.span
											variants={crumbVariants}
											className={cn("inline-flex", isCurrent && "block min-w-0")}
										>
											{isCurrent ? (
												<BreadcrumbPage className="text-foreground inline-flex max-w-full items-center gap-2 px-2 py-1.5 font-mono text-[0.62rem] tracking-[0.06em] uppercase">
													<span className="bg-accent size-1.5 shrink-0" aria-hidden="true" />
													<span className="truncate">{breadcrumb.label}</span>
												</BreadcrumbPage>
											) : (
												<BreadcrumbLink
													asChild
													className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex items-center rounded-md px-2 py-1.5 font-mono text-[0.62rem] tracking-[0.06em] uppercase focus-visible:ring-2 focus-visible:outline-none"
												>
													<Link
														href={breadcrumb.href}
														className="block max-w-[38vw] truncate sm:max-w-56"
													>
														{breadcrumb.label}
													</Link>
												</BreadcrumbLink>
											)}
										</m.span>
									</BreadcrumbItem>
								</Fragment>
							);
						})}
					</BreadcrumbList>
				</Breadcrumb>
			</m.div>
		</div>
	);
}
