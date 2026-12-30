"use client";

import { Check, ChevronDown, Minus, X } from "lucide-react";
import { useRef, useState } from "react";
import {
	CEVAP_DURUMU,
	cevapDurumu,
	SoruOnizleme,
} from "@/components/features/yazili/soru-onizleme";
import type { DenemeDetail, SonucOzeti } from "@/lib/deneme";
import { cn } from "@/lib/utils";

const ICON = { dogru: Check, yanlis: X, bos: Minus };

/**
 * The finished exam, question by question: which were right, wrong or blank at a glance, and
 * every question with the student's answer, the right one and its solution. A number opens its question.
 */
export function Cevaplarin({
	deneme,
	cevaplar,
	cozumler,
}: Readonly<{
	deneme: DenemeDetail;
	cevaplar: NonNullable<SonucOzeti["cevaplar"]>;
	cozumler?: NonNullable<SonucOzeti["cozumler"]>;
}>) {
	const [open, setOpen] = useState(false);
	const list = useRef<HTMLDivElement>(null);

	const show = (no: number) => {
		setOpen(true);
		// After the list is on the page.
		requestAnimationFrame(() => {
			const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
			list.current
				?.querySelector(`#cevap-${no}`)
				?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
		});
	};

	return (
		<section
			aria-labelledby="cevaplarin-baslik"
			className="bg-card rounded-2xl border p-5 shadow-sm sm:p-6"
		>
			<h2 id="cevaplarin-baslik" className="text-foreground text-xl font-bold">
				Bu sınavdaki {cevaplar.length} soru ve cevapların
			</h2>
			<p className="text-muted-foreground mt-1 text-sm">
				{cozumler?.length
					? "Soruyu, doğru cevabını ve çözümünü görmek için numarasına dokun."
					: "Soruyu ve doğru cevabını görmek için numarasına dokun."}
			</p>
			<ul className="mt-4 flex flex-wrap gap-2">
				{cevaplar.map((cevap) => {
					const durum = cevapDurumu(cevap);
					const Icon = ICON[durum];
					return (
						<li key={cevap.no}>
							<button
								type="button"
								onClick={() => show(cevap.no)}
								aria-label={`${cevap.no}. soru: ${CEVAP_DURUMU[durum].label}`}
								className={cn(
									"flex h-11 min-w-14 items-center justify-center gap-1 rounded-lg border px-2 text-sm font-semibold",
									CEVAP_DURUMU[durum].className,
								)}
							>
								{cevap.no}
								<Icon className="h-4 w-4" aria-hidden="true" />
							</button>
						</li>
					);
				})}
			</ul>
			<button
				type="button"
				aria-expanded={open}
				aria-controls="cevaplarin-liste"
				onClick={() => setOpen(!open)}
				className="text-primary mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold"
			>
				{open ? "Soruları gizle" : "Bütün soruları cevaplarıyla göster"}
				<ChevronDown
					className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
					aria-hidden="true"
				/>
			</button>
			<div id="cevaplarin-liste" ref={list} hidden={!open} className="mt-3">
				{open && <SoruOnizleme sorular={deneme.sorular} cevaplar={cevaplar} cozumler={cozumler} />}
			</div>
		</section>
	);
}
