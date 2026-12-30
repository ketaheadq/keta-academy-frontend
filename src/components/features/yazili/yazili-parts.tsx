import { ArrowUpRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import { Children, type ReactNode } from "react";
import { CardReveal } from "@/components/motion/card-reveal";
import { Badge } from "@/components/ui/badge";
import { yaziliDonemi, yaziliLabel, yaziliPath } from "@/lib/yazili";
import type { YaziliGroup, YaziliKonu } from "@/lib/yazili-server";

/** A link card to one yazılı page: term and exam, topics, number of exams. */
export function YaziliCard({ group, title }: Readonly<{ group: YaziliGroup; title?: ReactNode }>) {
	const soru = group.denemeler.reduce((total, deneme) => total + deneme.soruSayisi, 0);
	return (
		<article className="interactive-card glass group relative flex h-full flex-col rounded-3xl p-5 transition-[translate,border-color,box-shadow] duration-500 hover:-translate-y-1 sm:p-6">
			<div className="mb-4 flex items-start justify-between gap-3">
				<Badge variant="secondary">{yaziliDonemi(group)}</Badge>
				<ArrowUpRight
					className="text-muted-foreground size-4 transition-transform group-hover:rotate-45"
					aria-hidden="true"
				/>
			</div>
			<h3 className="font-display text-foreground text-lg leading-[1.25] font-bold tracking-[-0.02em]">
				<Link href={yaziliPath(group)} className="after:absolute after:inset-0">
					{title ?? `${yaziliLabel(group)} Soruları`}
				</Link>
			</h3>
			{group.konular.length > 0 && (
				<p className="text-muted-foreground mt-3 line-clamp-3 text-sm leading-relaxed">
					{group.konular.map((konu) => konu.ad).join(" · ")}
				</p>
			)}
			<p className="text-muted-foreground mt-auto pt-4 text-xs font-medium">
				{group.denemeler.length > 1 ? `${group.denemeler.length} deneme · ` : ""}
				{soru} soru · online çöz, netin hemen
			</p>
		</article>
	);
}

/** Exam cards, each with a soft glow around it as it appears. `heading` names the grid for screen readers when it follows the page title directly. */
export function CardGrid({
	children,
	heading,
}: Readonly<{ children: ReactNode; heading?: string }>) {
	const grid = (
		<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{Children.map(children, (card, index) => (
				<CardReveal kind="glow" index={index}>
					{card}
				</CardReveal>
			))}
		</div>
	);
	if (!heading) return grid;
	return (
		<section>
			<h2 className="sr-only">{heading}</h2>
			{grid}
		</section>
	);
}

export function Section({
	title,
	children,
	id,
}: Readonly<{ title: string; children: ReactNode; id?: string }>) {
	return (
		<section className="mt-12" aria-labelledby={id}>
			<h2 id={id} className="mb-5 text-2xl font-semibold tracking-[-0.03em]">
				{title}
			</h2>
			{children}
		</section>
	);
}

/** Each topic with its number of questions and the lessons to watch for it. */
export function KonuDagilimi({ konular }: Readonly<{ konular: YaziliKonu[] }>) {
	return (
		<ul className="divide-border border-border divide-y rounded-2xl border">
			{konular.map((konu) => (
				<li key={konu.slug} className="p-5">
					<div className="flex items-baseline justify-between gap-4">
						<h3 className="font-semibold">{konu.ad}</h3>
						<span className="text-muted-foreground shrink-0 text-sm font-medium">
							{konu.soru} soru
						</span>
					</div>
					{konu.dersler.length > 0 && (
						<ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
							{konu.dersler.map((ders) => (
								<li key={ders.href}>
									<Link href={ders.href} className="text-foreground underline">
										{ders.title}
									</Link>
								</li>
							))}
						</ul>
					)}
				</li>
			))}
		</ul>
	);
}

/** Questions and answers, open by default for none: the answers are in the HTML either way. */
export function FaqList({ faq }: Readonly<{ faq: { question: string; answer: string }[] }>) {
	return (
		<div className="divide-border border-border divide-y rounded-2xl border">
			{faq.map((entry) => (
				<details key={entry.question} className="group p-5">
					<summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
						<h3>{entry.question}</h3>
						<ChevronDown
							className="text-muted-foreground size-4 shrink-0 transition-transform group-open:rotate-180"
							aria-hidden="true"
						/>
					</summary>
					<p className="text-muted-foreground mt-3 leading-relaxed">{entry.answer}</p>
				</details>
			))}
		</div>
	);
}
