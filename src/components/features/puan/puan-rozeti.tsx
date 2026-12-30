"use client";

import { Flame, Sparkles } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { usePuan } from "@/stores/puan-store";

/** The member's points and streak in the menu; a link to the page that explains them. */
export function PuanRozeti({
	className,
	onNavigate,
}: Readonly<{ className?: string; onNavigate?: () => void }>) {
	const { ozet } = usePuan();
	if (!ozet) return null;
	const toplam = ozet.toplam.toLocaleString("tr-TR");
	const seri = ozet.seri ? `, ${ozet.seri} haftalık seri` : "";
	return (
		<Link
			href="/derslerim#puanlarim"
			onClick={onNavigate}
			aria-label={`${toplam} puan${seri}`}
			className={cn(
				"bg-accent/15 text-foreground hover:bg-accent/25 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-bold whitespace-nowrap tabular-nums transition-colors",
				className,
			)}
		>
			<Sparkles className="text-accent size-4" aria-hidden="true" />
			{toplam}
			{ozet.seri > 0 && (
				<>
					<Flame className="text-accent ml-1 size-4" aria-hidden="true" />
					{ozet.seri}
				</>
			)}
		</Link>
	);
}
