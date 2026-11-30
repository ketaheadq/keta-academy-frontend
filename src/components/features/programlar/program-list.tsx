"use client";

import { ArrowRight, CalendarDays, Check, Clock, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { buttonVariants } from "@/components/ui/button";
import { trackProgramContact, whatsappUrl } from "@/lib/contact";
import {
	bugun,
	dersBasiFiyat,
	formatTarih,
	formatTL,
	grupBuyuklugu,
	haftalikToplamSaat,
	kampTarihMetni,
	kayitDurumu,
	type Program,
	type ProgramTuru,
	programPath,
	programSiniflari,
	programWhatsappMessage,
	SINAV_ADI,
	sinifEtiketi,
	TUR_ADI,
	toplamDersSayisi,
} from "@/lib/programlar";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";

const TURLER: ProgramTuru[] = ["tek_ders", "paket", "kamp"];

function isTur(value: string | null): value is ProgramTuru {
	return TURLER.includes(value as ProgramTuru);
}

/**
 * Program cards with a grade filter and a type filter. A member's own grade is preselected;
 * `?sinif=8` and `?tur=kamp` in the address do the same for links from other pages.
 */
export function ProgramList({
	programlar,
	telefon,
	tarih: sunucuTarihi,
}: Readonly<{ programlar: Program[]; telefon: string | null; tarih: string }>) {
	const [sinif, setSinif] = useState<number | null>(null);
	const [tur, setTur] = useState<ProgramTuru | null>(null);
	// The page is cached for a few minutes; the visitor's own date decides what is still open.
	const [tarih, setTarih] = useState(sunucuTarihi);
	const secildi = useRef(false);
	const uyeSinifi = useAuthStore((state) => state.user?.sinif ?? null);

	const siniflar = [...new Set(programlar.flatMap(programSiniflari))].sort((a, b) => a - b);
	const turler = TURLER.filter((t) => programlar.some((p) => p.tur === t));
	const sinifVar = (n: number) => programlar.some((p) => programSiniflari(p).includes(n));

	// Runs once: the address decides the first filters, and marks the grade as chosen.
	// biome-ignore lint/correctness/useExhaustiveDependencies: reads the address on mount only
	useEffect(() => {
		setTarih(bugun());
		const params = new URLSearchParams(window.location.search);
		const istenenTur = params.get("tur");
		if (isTur(istenenTur) && programlar.some((p) => p.tur === istenenTur)) setTur(istenenTur);
		const istenenSinif = Number(params.get("sinif"));
		if (istenenSinif && sinifVar(istenenSinif)) {
			secildi.current = true;
			setSinif(istenenSinif);
		}
	}, []);

	// A member's grade, unless the address or the visitor already picked one.
	// biome-ignore lint/correctness/useExhaustiveDependencies: only the member's grade matters
	useEffect(() => {
		if (secildi.current || !uyeSinifi || !sinifVar(uyeSinifi)) return;
		setSinif(uyeSinifi);
	}, [uyeSinifi]);

	const sinifSec = (value: number | null) => {
		secildi.current = true;
		setSinif(value);
	};

	if (!programlar.length) {
		return (
			<div className="bg-card rounded-2xl border p-6 sm:p-8">
				<p className="font-semibold">Programlar şu an hazırlanıyor.</p>
				<p className="text-muted-foreground mt-2 text-sm leading-relaxed">
					Açılacak grupları ve fiyatları öğrenmek için bize yazın.
				</p>
				<Link href="/iletisim" className={cn(buttonVariants({ variant: "outline" }), "mt-5")}>
					İletişime geç
				</Link>
			</div>
		);
	}

	const gorunen = programlar.filter(
		(p) =>
			(sinif === null || programSiniflari(p).includes(sinif)) && (tur === null || p.tur === tur),
	);

	return (
		<div>
			<div className="flex flex-col gap-3">
				<fieldset className="flex flex-wrap items-center gap-2">
					<legend className="sr-only">Sınıfa göre filtrele</legend>
					<FiltreDugmesi secili={sinif === null} onClick={() => sinifSec(null)}>
						Tüm sınıflar
					</FiltreDugmesi>
					{siniflar.map((n) => (
						<FiltreDugmesi key={n} secili={sinif === n} onClick={() => sinifSec(n)}>
							{n}. sınıf
						</FiltreDugmesi>
					))}
				</fieldset>
				{turler.length > 1 && (
					<fieldset className="flex flex-wrap items-center gap-2">
						<legend className="sr-only">Türe göre filtrele</legend>
						<FiltreDugmesi secili={tur === null} onClick={() => setTur(null)} kucuk>
							Tüm türler
						</FiltreDugmesi>
						{turler.map((t) => (
							<FiltreDugmesi key={t} secili={tur === t} onClick={() => setTur(t)} kucuk>
								{TUR_ADI[t]}
							</FiltreDugmesi>
						))}
					</fieldset>
				)}
			</div>

			{gorunen.length ? (
				<ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
					{gorunen.map((program) => (
						<ProgramCard key={program.id} program={program} telefon={telefon} tarih={tarih} />
					))}
				</ul>
			) : (
				<div className="mt-6">
					<p className="text-muted-foreground">Bu seçime uyan açık program yok.</p>
					<button
						type="button"
						onClick={() => {
							sinifSec(null);
							setTur(null);
						}}
						className="text-primary mt-2 cursor-pointer font-semibold hover:underline"
					>
						Bütün programları göster
					</button>
				</div>
			)}
		</div>
	);
}

function FiltreDugmesi({
	secili,
	onClick,
	kucuk = false,
	children,
}: Readonly<{
	secili: boolean;
	onClick: () => void;
	kucuk?: boolean;
	children: React.ReactNode;
}>) {
	return (
		<button
			type="button"
			aria-pressed={secili}
			onClick={onClick}
			className={cn(
				"cursor-pointer rounded-full border font-semibold transition-colors",
				kucuk ? "h-9 px-3.5 text-xs" : "h-10 px-4 text-sm",
				secili
					? "bg-primary text-primary-foreground border-primary"
					: "bg-card text-foreground hover:border-primary/60",
			)}
		>
			{children}
		</button>
	);
}

function ProgramCard({
	program,
	telefon,
	tarih,
}: Readonly<{ program: Program; telefon: string | null; tarih: string }>) {
	const haftalik = haftalikToplamSaat(program);
	const dersSayisi = toplamDersSayisi(program);
	const dersBasi = dersBasiFiyat(program);
	const whatsapp = whatsappUrl(telefon, programWhatsappMessage(program));
	const grup = grupBuyuklugu(program);
	const kamp = program.tur === "kamp";
	const acik = kayitDurumu(program, tarih) === "acik";

	return (
		<li
			className={cn(
				"bg-card relative flex flex-col rounded-2xl border p-6",
				program.oneCikan && "border-primary ring-primary/20 ring-4",
			)}
		>
			<div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
				<span className="bg-secondary text-secondary-foreground rounded-full px-2.5 py-1">
					{sinifEtiketi(program)} · {SINAV_ADI[program.sinav]}
				</span>
				<span className="text-muted-foreground rounded-full border px-2.5 py-1">
					{TUR_ADI[program.tur]}
				</span>
				{!acik ? (
					<span className="bg-muted text-muted-foreground rounded-full px-2.5 py-1">
						Kayıt kapandı
					</span>
				) : (
					program.etiket && (
						<span className="bg-primary text-primary-foreground rounded-full px-2.5 py-1">
							{program.etiket}
						</span>
					)
				)}
			</div>

			<h3 className="font-display mt-4 text-xl font-bold tracking-[-0.02em]">
				<Link href={programPath(program)} className="hover:text-primary transition-colors">
					{program.ad}
				</Link>
			</h3>
			{program.aciklama && (
				<p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">{program.aciklama}</p>
			)}

			<div className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
				<span className="font-display text-3xl font-extrabold tracking-[-0.03em]">
					{formatTL(program.fiyat)}
				</span>
				<span className="text-muted-foreground text-sm">
					{program.sureHafta ? `/ ${program.sureHafta} hafta, tek sefer` : "/ ay"}
				</span>
				{program.eskiFiyat && program.eskiFiyat > program.fiyat ? (
					<span className="text-muted-foreground text-sm line-through">
						{formatTL(program.eskiFiyat)}
					</span>
				) : null}
			</div>
			{dersBasi && (
				<p className="text-muted-foreground mt-1 text-xs">
					{program.sureHafta ? "Toplam" : "Ayda"} {dersSayisi} ders · ders başı yaklaşık{" "}
					{formatTL(dersBasi)}
				</p>
			)}

			{program.dersler.length > 0 && (
				<table className="mt-5 w-full text-sm">
					<caption className="sr-only">Haftalık ders planı</caption>
					<thead>
						<tr className="text-muted-foreground text-left text-xs">
							<th scope="col" className="pb-1.5 font-medium">
								Ders
							</th>
							<th scope="col" className="pb-1.5 text-right font-medium">
								Haftada
							</th>
						</tr>
					</thead>
					<tbody>
						{program.dersler.map((d) => (
							<tr key={d.ders} className="border-t">
								<td className="py-1.5">{d.ders}</td>
								<td className="py-1.5 text-right tabular-nums">{d.haftalikSaat} saat</td>
							</tr>
						))}
						{program.dersler.length > 1 && (
							<tr className="border-t font-semibold">
								<td className="py-1.5">Toplam</td>
								<td className="py-1.5 text-right tabular-nums">{haftalik} saat</td>
							</tr>
						)}
					</tbody>
				</table>
			)}

			<ul className="mt-5 flex flex-col gap-2 text-sm">
				{kamp && (
					<li className="flex items-center gap-2 font-medium">
						<CalendarDays className="text-primary size-4 shrink-0" aria-hidden="true" />
						{kampTarihMetni(program)}
						{acik && program.sonKayitTarihi && (
							<span className="text-muted-foreground font-normal">
								· son kayıt {formatTarih(program.sonKayitTarihi)}
							</span>
						)}
					</li>
				)}
				{grup && (
					<li className="flex items-center gap-2">
						<Users className="text-primary size-4 shrink-0" aria-hidden="true" />
						{grup}lik grup
					</li>
				)}
				{program.sureHafta ? (
					<li className="flex items-center gap-2">
						<Clock className="text-primary size-4 shrink-0" aria-hidden="true" />
						{program.sureHafta} hafta, haftada {haftalik} ders
					</li>
				) : null}
				{program.ozellikler.map((o) => (
					<li key={o} className="flex items-start gap-2">
						<Check className="text-primary mt-0.5 size-4 shrink-0" aria-hidden="true" />
						{o}
					</li>
				))}
			</ul>

			<div className="mt-auto flex flex-col gap-2 pt-6">
				{acik ? (
					<Link
						href={`${programPath(program)}#on-kayit`}
						className={cn(
							buttonVariants({ variant: program.oneCikan ? "glow" : "default", size: "lg" }),
							"w-full",
						)}
					>
						Ön kayıt yap
						<ArrowRight className="size-4" aria-hidden="true" />
					</Link>
				) : (
					<Link
						href={programPath(program)}
						className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}
					>
						Programı incele
					</Link>
				)}
				{whatsapp && (
					<a
						href={whatsapp}
						target="_blank"
						rel="noopener noreferrer"
						onClick={() => trackProgramContact(program.ad)}
						className={cn(buttonVariants({ variant: "ghost" }), "w-full")}
					>
						<WhatsAppIcon className="size-5" />
						Soru sor
					</a>
				)}
			</div>
		</li>
	);
}
