"use client";

import { AnimatePresence, m } from "motion/react";
import { useState } from "react";
import { type DenemeSummary, SINAV_TURU_LABEL } from "@/lib/deneme";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { DenemeCard } from "./deneme-card";

type Option = { value: string; label: string };
type Filters = { sinav: string; sinif: string; ders: string };

const NO_FILTER: Filters = { sinav: "", sinif: "", ders: "" };

/** Offered once a type has an exam. YKS stands for its two sessions together. */
const EXAMS: (Option & { types: DenemeSummary["sinavTuru"][] })[] = [
	{ value: "okul", label: SINAV_TURU_LABEL.Okul, types: ["Okul"] },
	{ value: "lgs", label: SINAV_TURU_LABEL.LGS, types: ["LGS"] },
	{ value: "yks", label: "YKS (TYT + AYT)", types: ["TYT", "AYT"] },
	{ value: "tyt", label: SINAV_TURU_LABEL.TYT, types: ["TYT"] },
	{ value: "ayt", label: SINAV_TURU_LABEL.AYT, types: ["AYT"] },
];

/** The grades or subjects the exams have, in natural order (5. Sınıf before 10. Sınıf). */
function optionsFrom(items: ({ title: string; slug: string } | null)[]): Option[] {
	const titles = new Map(items.filter((i) => i !== null).map((i) => [i.slug, i.title]));
	return [...titles]
		.map(([value, label]) => ({ value, label }))
		.sort((a, b) => a.label.localeCompare(b.label, "tr", { numeric: true }));
}

function FilterRow({
	label,
	options,
	value,
	onChange,
}: Readonly<{
	label: string;
	options: Option[];
	value: string;
	onChange: (value: string) => void;
}>) {
	return (
		<fieldset className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
			<legend className="sr-only">{label}</legend>
			<span
				aria-hidden="true"
				className="text-muted-foreground w-12 shrink-0 text-sm font-semibold sm:pt-2.5"
			>
				{label}
			</span>
			<div className="flex flex-wrap gap-2">
				{[{ value: "", label: "Tümü" }, ...options].map((option) => (
					<button
						key={option.value}
						type="button"
						aria-pressed={option.value === value}
						onClick={() => onChange(option.value)}
						className={cn(
							"rounded-lg border px-4 py-2 text-sm font-semibold transition-all duration-200",
							option.value === value
								? "border-primary bg-primary text-primary-foreground"
								: "bg-secondary text-muted-foreground hover:border-border hover:text-foreground border-transparent",
						)}
					>
						{option.label}
					</button>
				))}
			</div>
		</fieldset>
	);
}

/** Exam list with one-tap filters by exam type, grade and subject, which work together. */
export function DenemeList({ denemeler }: Readonly<{ denemeler: DenemeSummary[] }>) {
	const [filters, setFilters] = useState(NO_FILTER);
	const exams = EXAMS.filter((exam) => denemeler.some((d) => exam.types.includes(d.sinavTuru)));
	const choose = (change: Partial<Filters>) => setFilters((now) => ({ ...now, ...change }));

	const types = EXAMS.find((exam) => exam.value === filters.sinav)?.types;
	const visible = denemeler.filter(
		(deneme) =>
			(!types || types.includes(deneme.sinavTuru)) &&
			(!filters.sinif || deneme.sinif?.slug === filters.sinif) &&
			(!filters.ders || deneme.ders?.slug === filters.ders),
	);

	return (
		<div>
			<div className="bg-card mb-8 space-y-4 rounded-2xl border p-3 sm:p-4">
				<FilterRow
					label="Sınav"
					options={exams}
					value={filters.sinav}
					onChange={(sinav) => choose({ sinav })}
				/>
				<FilterRow
					label="Sınıf"
					options={optionsFrom(denemeler.map((d) => d.sinif))}
					value={filters.sinif}
					onChange={(sinif) => choose({ sinif })}
				/>
				<FilterRow
					label="Ders"
					options={optionsFrom(denemeler.map((d) => d.ders))}
					value={filters.ders}
					onChange={(ders) => choose({ ders })}
				/>
			</div>
			<p className="sr-only" aria-live="polite">
				{visible.length} deneme
			</p>
			{/*
				Keyed on the filters so a new result set replaces the old one as a whole:
				the cards that were already there fade out, the survivors settle back in.
				Per-card layout animation would be smoother but needs the `layout` feature,
				which measures and reflows — not worth it for a grid this size.
			*/}
			<AnimatePresence mode="wait" initial={false}>
				<m.div
					key={JSON.stringify(filters)}
					initial={{ opacity: 0, y: 10 }}
					animate={{
						opacity: 1,
						y: 0,
						transition: {
							duration: DURATION.base,
							ease: EASE_OUT,
							staggerChildren: 0.045,
							delayChildren: 0.04,
						},
					}}
					exit={{ opacity: 0, y: -6, transition: { duration: 0.12, ease: EASE_OUT } }}
					className="card-stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
				>
					{visible.length ? (
						visible.map((deneme) => (
							<m.div
								key={deneme.documentId}
								variants={{
									initial: { opacity: 0, y: 12 },
									animate: { opacity: 1, y: 0 },
								}}
							>
								<DenemeCard deneme={deneme} />
							</m.div>
						))
					) : (
						<m.div
							variants={{
								initial: { opacity: 0, y: 12 },
								animate: { opacity: 1, y: 0 },
							}}
							className="text-muted-foreground bg-card col-span-full rounded-xl border p-8 text-center"
						>
							<p>Bu seçime uyan deneme henüz yok.</p>
							<button
								type="button"
								onClick={() => setFilters(NO_FILTER)}
								className="text-foreground mt-3 font-semibold underline underline-offset-4"
							>
								Tüm denemeleri göster
							</button>
						</m.div>
					)}
				</m.div>
			</AnimatePresence>
		</div>
	);
}
