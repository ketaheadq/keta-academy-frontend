"use client";

import Link from "next/link";
import { SectionHeader } from "@/components/shared/page-header";

interface ContinuableItem {
	id: string | number;
	progress: number;
}

interface DynamicContinueProps<T extends ContinuableItem> {
	items: T[];
	renderItem: (item: T) => React.ReactNode;
	title?: React.ReactNode;
	maxItems?: number;
	viewAllLink?: { href: string; label: string };
	className?: string;
	isLoading?: boolean;
}

export default function DynamicContinue<T extends ContinuableItem>({
	items,
	renderItem,
	title = "Kaldığın yerden devam et",
	maxItems = 2,
	viewAllLink = { href: "/derslerim", label: "Hepsini gör" },
	className = "",
	isLoading = false,
}: Readonly<DynamicContinueProps<T>>) {
	const continueItems = items.filter((item) => item.progress > 0);
	if (continueItems.length === 0) return null;
	const displayedItems = continueItems.slice(0, maxItems);
	const hasMoreItems = continueItems.length > maxItems;

	return (
		<section className={`mb-12 ${className}`}>
			<SectionHeader
				eyebrow="Öğrenme rotan"
				title={title}
				action={
					hasMoreItems && viewAllLink ? (
						<Link
							href={viewAllLink.href}
							className="border-primary border-b pb-1 text-sm font-semibold"
						>
							{viewAllLink.label} ({continueItems.length} ders)
						</Link>
					) : undefined
				}
			/>
			{isLoading && <p className="text-muted-foreground mb-4 text-sm">İlerleme yükleniyor…</p>}
			<div className={`grid ${displayedItems.length > 1 ? "md:grid-cols-2" : "grid-cols-1"} gap-5`}>
				{displayedItems.map((item) => renderItem(item))}
			</div>
		</section>
	);
}
