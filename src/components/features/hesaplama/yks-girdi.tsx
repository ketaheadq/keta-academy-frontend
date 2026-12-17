"use client";

import { RotateCcw } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { net, sayi } from "@/lib/hesaplama/lgs";
import { YKS_YANLIS_BOLEN, type YksTest } from "@/lib/hesaplama/yks";
import { cn } from "@/lib/utils";
import { adetOku, KartKutusu, SayiAlani } from "./alanlar";

/** What the student typed: correct and wrong counts per subject, as raw text. */
export type YksGirdi = Record<string, { dogru: string; yanlis: string }>;

/** The typed answers, a setter for one box, and a way to clear them all. */
export function useYksGirdi() {
	const [girdi, setGirdi] = useState<YksGirdi>({});
	const guncelle = (id: string, alan: "dogru" | "yanlis", value: string) =>
		setGirdi((prev) => ({
			...prev,
			[id]: { dogru: prev[id]?.dogru ?? "", yanlis: prev[id]?.yanlis ?? "", [alan]: value },
		}));
	return { girdi, guncelle, temizle: () => setGirdi({}) };
}

/** Net per subject (4 wrong cancel 1 right), and the subjects whose counts exceed their questions. */
export function dersNetleri(testler: readonly YksTest[], girdi: YksGirdi) {
	const dersNet: Record<string, number> = {};
	const hatalar = new Set<string>();
	for (const test of testler) {
		for (const ders of test.dersler) {
			const dogru = adetOku(girdi[ders.id]?.dogru ?? "");
			const yanlis = adetOku(girdi[ders.id]?.yanlis ?? "");
			if (dogru < 0 || yanlis < 0 || dogru + yanlis > ders.soru) hatalar.add(ders.id);
			dersNet[ders.id] = net({ dogru, yanlis }, YKS_YANLIS_BOLEN);
		}
	}
	return { dersNet, hatalar };
}

export function testNeti(test: YksTest, dersNet: Record<string, number>) {
	return test.dersler.reduce((acc, ders) => acc + (dersNet[ders.id] ?? 0), 0);
}

/** The pill switch between exam sessions (TYT, AYT, …). */
export function OturumSecici<T extends string>({
	oturumlar,
	oturum,
	onChange,
}: Readonly<{ oturumlar: readonly T[]; oturum: T; onChange: (oturum: T) => void }>) {
	return (
		<div role="tablist" aria-label="Oturum" className="bg-muted inline-flex w-fit rounded-full p-1">
			{oturumlar.map((item) => (
				<button
					key={item}
					type="button"
					role="tab"
					aria-selected={oturum === item}
					onClick={() => onChange(item)}
					className={cn(
						"rounded-full px-5 py-2 text-sm font-semibold transition-colors",
						oturum === item ? "bg-primary text-primary-foreground" : "text-foreground/75",
					)}
				>
					{item}
				</button>
			))}
		</div>
	);
}

/** The card with a correct and a wrong box and the net for every subject of one session. */
export function YksGirisFormu({
	oturum,
	testler,
	girdi,
	guncelle,
	temizle,
	dersNet,
	hatalar,
	ust,
}: Readonly<{
	oturum: string;
	testler: readonly YksTest[];
	girdi: YksGirdi;
	guncelle: (id: string, alan: "dogru" | "yanlis", value: string) => void;
	temizle: () => void;
	dersNet: Record<string, number>;
	hatalar: Set<string>;
	ust?: ReactNode;
}>) {
	const gecerli = hatalar.size === 0;
	return (
		<KartKutusu>
			<form
				onSubmit={(event) => event.preventDefault()}
				aria-label={`${oturum} doğru ve yanlış sayıları`}
			>
				{ust}
				{testler.map((test) => (
					<fieldset key={test.id} className="mb-6 last:mb-0">
						<legend className="font-display mb-3 flex w-full items-baseline justify-between gap-3 text-base font-bold">
							<span>{test.ad}</span>
							<span className="text-muted-foreground text-sm font-semibold tabular-nums">
								{gecerli ? sayi(testNeti(test, dersNet)) : "–"} net
							</span>
						</legend>
						<div className="flex flex-col gap-3">
							{test.dersler.map((ders) => {
								const hatali = hatalar.has(ders.id);
								return (
									<div
										key={ders.id}
										className="grid grid-cols-[1fr_4.5rem_4.5rem_4rem] items-end gap-2 sm:grid-cols-[1fr_5.5rem_5.5rem_4.5rem] sm:gap-3"
									>
										<div className="min-w-0 pb-2.5">
											<p className="truncate text-sm font-semibold" title={ders.ad}>
												{ders.ad}
											</p>
											<p className="text-muted-foreground text-xs">{ders.soru} soru</p>
										</div>
										<SayiAlani
											label="Doğru"
											value={girdi[ders.id]?.dogru ?? ""}
											onChange={(v) => guncelle(ders.id, "dogru", v)}
											max={ders.soru}
											invalid={hatali}
										/>
										<SayiAlani
											label="Yanlış"
											value={girdi[ders.id]?.yanlis ?? ""}
											onChange={(v) => guncelle(ders.id, "yanlis", v)}
											max={ders.soru}
											invalid={hatali}
										/>
										<div className="flex flex-col gap-1.5">
											<span className="text-muted-foreground text-xs font-semibold">Net</span>
											<output className="bg-muted flex h-11 items-center justify-center rounded-xl text-base font-bold tabular-nums">
												{hatali ? "–" : sayi(dersNet[ders.id])}
											</output>
										</div>
										{hatali && (
											<p className="text-destructive col-span-4 text-xs font-medium" role="alert">
												{ders.ad} bölümünde {ders.soru} soru var; doğru ve yanlış toplamı bunu
												geçemez.
											</p>
										)}
									</div>
								);
							})}
						</div>
					</fieldset>
				))}
				<Button type="button" variant="ghost" size="sm" className="mt-2" onClick={temizle}>
					<RotateCcw className="size-4" aria-hidden="true" />
					Temizle
				</Button>
			</form>
		</KartKutusu>
	);
}
