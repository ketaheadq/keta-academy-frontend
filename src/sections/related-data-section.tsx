import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { SectionHeader } from "@/components/shared/page-header";
import { cn } from "@/lib/utils";

interface RelatedItem {
	title: string;
	href: string;
}

interface RelatedDataSectionProps {
	title?: string;
	items: RelatedItem[];
	className?: string;
}

export default function RelatedDataSection({
	title = "İlgili sayfalar",
	items,
	className,
}: Readonly<RelatedDataSectionProps>) {
	if (!items?.length) return null;

	return (
		<section className={cn("border-border mt-12 border-t pt-10", className)}>
			<SectionHeader eyebrow="Keşfetmeye devam et" title={title} />
			<div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
				{items.map((item) => (
					<Link
						key={item.href}
						href={item.href}
						className="group bg-card hover:bg-accent/20 hover:border-primary/40 flex items-center justify-between gap-4 rounded-xl border p-4 transition-colors"
					>
						<span className="truncate text-sm font-semibold">{item.title}</span>
						<ArrowUpRight
							className="text-electric size-4 shrink-0 transition-transform group-hover:rotate-45"
							aria-hidden="true"
						/>
					</Link>
				))}
			</div>
		</section>
	);
}
