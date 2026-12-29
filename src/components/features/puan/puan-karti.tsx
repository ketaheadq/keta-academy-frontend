"use client";

import { Check, Flame, Sparkles } from "lucide-react";
import { DavetKarti } from "@/components/features/puan/davet-karti";
import { LoadingRegion } from "@/components/shared/loading-skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { AYLIK_DAVET_SINIRI, HAFTALIK_HEDEF, PUAN, PUAN_ADI, type PuanOzeti } from "@/lib/puan";
import { cn } from "@/lib/utils";
import { usePuan } from "@/stores/puan-store";

const DAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const DAY_NAMES = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];

const formatDate = (iso: string) =>
	new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "long" });

function goalText(done: number) {
	if (done >= HAFTALIK_HEDEF) return "Bu haftanın hedefi tamam.";
	const left = HAFTALIK_HEDEF - done;
	if (done === 0) return `Bu hafta ${HAFTALIK_HEDEF} ayrı günde quiz ya da deneme çöz.`;
	return `Hedefe ${left} gün kaldı. O gün bir quiz ya da deneme çözmen yeter.`;
}

/** "Derslerim": the week, the streak and the points, with the invitation beside them. */
export function Puanlarim() {
	const { ozet, hata } = usePuan();
	if (hata && !ozet)
		return (
			<p className="text-muted-foreground mb-10 text-sm">
				Puanların şu an yüklenemedi, sayfayı yenileyip tekrar dene.
			</p>
		);
	return (
		<section id="puanlarim" aria-labelledby="puanlarim-baslik" className="mb-10 scroll-mt-24">
			<h2 id="puanlarim-baslik" className="sr-only">
				Puanlarım
			</h2>
			{ozet ? (
				<div className="after-skeleton grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
					<Week ozet={ozet} />
					<DavetKarti davet={ozet.davet} />
				</div>
			) : (
				<LoadingRegion label="Puanların yükleniyor">
					<div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
						<Skeleton className="h-72 rounded-2xl" />
						<Skeleton className="h-72 rounded-2xl" />
					</div>
				</LoadingRegion>
			)}
		</section>
	);
}

function Week({ ozet }: Readonly<{ ozet: PuanOzeti }>) {
	const done = ozet.gunler.filter(Boolean).length;
	return (
		<div className="bg-card flex flex-col rounded-2xl border p-5 sm:p-6">
			<div className="flex flex-wrap items-start justify-between gap-4">
				<div>
					<h3 className="text-lg font-bold tracking-[-0.02em]">
						Bu hafta {Math.min(done, HAFTALIK_HEDEF)} / {HAFTALIK_HEDEF} gün
					</h3>
					<p className="text-muted-foreground mt-0.5 text-sm">{goalText(done)}</p>
				</div>
				<div className="flex gap-2 text-sm font-bold tabular-nums">
					<span className="bg-accent/15 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5">
						<Sparkles className="text-accent size-4" aria-hidden="true" />
						{ozet.toplam.toLocaleString("tr-TR")} puan
					</span>
					{ozet.seri > 0 && (
						<span className="bg-accent/15 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5">
							<Flame className="text-accent size-4" aria-hidden="true" />
							{ozet.seri} hafta
						</span>
					)}
				</div>
			</div>

			<ol className="mt-5 grid grid-cols-7 gap-1.5 sm:gap-2">
				{DAYS.map((day, index) => {
					const active = ozet.gunler[index];
					const today = index === ozet.bugun;
					return (
						<li key={day} className="flex flex-col items-center gap-1.5">
							<span
								className={cn(
									"flex aspect-square w-full max-w-11 items-center justify-center rounded-full border-2",
									active ? "bg-accent border-accent text-accent-foreground" : "border-border",
									today && !active && "border-accent border-dashed",
								)}
							>
								{active && <Check className="size-5" strokeWidth={3} aria-hidden="true" />}
							</span>
							<span
								aria-hidden="true"
								className={cn("text-xs", today ? "font-bold" : "text-muted-foreground")}
							>
								{day}
							</span>
							<span className="sr-only">
								{DAY_NAMES[index]}: {active ? "tamam" : "boş"}
							</span>
						</li>
					);
				})}
			</ol>

			{ozet.son.length > 0 && (
				<ul className="mt-5 divide-y border-t text-sm">
					{ozet.son.map((row) => (
						<li key={`${row.tur}-${row.tarih}`} className="flex items-center gap-3 py-2">
							<span className="min-w-0 flex-1 truncate">{PUAN_ADI[row.tur]}</span>
							<span className="text-muted-foreground shrink-0">{formatDate(row.tarih)}</span>
							<span className="w-12 shrink-0 text-right font-bold tabular-nums">+{row.puan}</span>
						</li>
					))}
				</ul>
			)}

			<details className="mt-auto pt-4 text-sm">
				<summary className="text-primary cursor-pointer font-semibold">
					Nasıl puan kazanırım?
				</summary>
				<ul className="text-muted-foreground mt-2 list-disc space-y-1 pl-5">
					<li>Quizde ilk denemende her doğru: {PUAN.quizDogru} puan</li>
					<li>Quizi yeniden çözüp hepsini doğru yapmak: bir kez {PUAN.quizDuzeltme} puan</li>
					<li>
						Bir denemeyi ilk kez bitirmek: {PUAN.deneme} puan (soruların en az %80'ini cevapla;
						netin puanı değiştirmez)
					</li>
					<li>
						Davet ettiğin arkadaşın ilk quizini ya da denemesini bitirince: ikinize de {PUAN.davet}{" "}
						puan (ayda en çok {AYLIK_DAVET_SINIRI} arkadaş)
					</li>
					<li>Bir de sürprizler var, onları okurken bulursun</li>
				</ul>
				<p className="text-muted-foreground mt-2">
					Puanlar yalnızca sana görünür. Bir hafta {HAFTALIK_HEDEF} gün çalışınca serin uzar; gün
					kaçırmak seriyi bozmaz, haftayı kaçırmak bozar.
				</p>
			</details>
		</div>
	);
}
