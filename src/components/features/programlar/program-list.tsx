"use client";

import { Check, Clock, Users } from "lucide-react";
import { useState } from "react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { buttonVariants } from "@/components/ui/button";
import { trackProgramContact, whatsappUrl } from "@/lib/contact";
import {
	type DersProgrami,
	dersBasiFiyat,
	formatTL,
	haftalikToplamSaat,
	programWhatsappMessage,
	SINAV_ADI,
	TUR_ADI,
	toplamDersSayisi,
} from "@/lib/programlar";
import { cn } from "@/lib/utils";

type Filtre = "tumu" | "ortaokul" | "tyt" | "ayt";

const FILTRELER: { id: Filtre; ad: string }[] = [
	{ id: "tumu", ad: "Tümü" },
	{ id: "ortaokul", ad: "Ortaokul · LGS" },
	{ id: "tyt", ad: "TYT" },
	{ id: "ayt", ad: "AYT" },
];

/** "genel" lise programs (single lessons, camps) belong under both TYT and AYT. */
function filtreyeUyar(program: DersProgrami, filtre: Filtre): boolean {
	switch (filtre) {
		case "tumu":
			return true;
		case "ortaokul":
			return program.kademe === "ortaokul";
		case "tyt":
			return program.kademe === "lise" && (program.sinav === "tyt" || program.sinav === "genel");
		case "ayt":
			return (
				program.kademe === "lise" && (program.sinav.startsWith("ayt") || program.sinav === "genel")
			);
	}
}

export function ProgramList({
	programlar,
	telefon,
}: Readonly<{ programlar: DersProgrami[]; telefon: string | null }>) {
	const [filtre, setFiltre] = useState<Filtre>("tumu");
	const gorunen = programlar.filter((p) => filtreyeUyar(p, filtre));

	return (
		<div>
			<div role="tablist" aria-label="Programları filtrele" className="flex flex-wrap gap-2">
				{FILTRELER.map((f) => (
					<button
						key={f.id}
						type="button"
						role="tab"
						aria-selected={filtre === f.id}
						onClick={() => setFiltre(f.id)}
						className={cn(
							"h-10 cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors",
							filtre === f.id
								? "bg-primary text-primary-foreground border-primary"
								: "bg-card text-foreground hover:border-primary/60",
						)}
					>
						{f.ad}
					</button>
				))}
			</div>

			{gorunen.length ? (
				<ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
					{gorunen.map((program) => (
						<ProgramCard key={program.id} program={program} telefon={telefon} />
					))}
				</ul>
			) : (
				<p className="text-muted-foreground mt-6">Bu alanda şu an açık program yok.</p>
			)}
		</div>
	);
}

function ProgramCard({
	program,
	telefon,
}: Readonly<{ program: DersProgrami; telefon: string | null }>) {
	const haftalik = haftalikToplamSaat(program);
	const dersSayisi = toplamDersSayisi(program);
	const dersBasi = dersBasiFiyat(program);
	const whatsapp = whatsappUrl(telefon, programWhatsappMessage(program));
	const kisi =
		program.minKisi && program.maxKisi && program.minKisi !== program.maxKisi
			? `${program.minKisi}–${program.maxKisi} kişi`
			: `${program.maxKisi ?? program.minKisi ?? ""} kişi`;

	return (
		<li
			className={cn(
				"bg-card relative flex flex-col rounded-2xl border p-6",
				program.oneCikan && "border-primary ring-primary/20 ring-4",
			)}
		>
			<div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
				<span className="bg-secondary text-secondary-foreground rounded-full px-2.5 py-1">
					{program.kademe === "ortaokul" ? "Ortaokul" : "Lise"} · {SINAV_ADI[program.sinav]}
				</span>
				<span className="text-muted-foreground rounded-full border px-2.5 py-1">
					{TUR_ADI[program.tur]}
				</span>
				{program.etiket && (
					<span className="bg-primary text-primary-foreground rounded-full px-2.5 py-1">
						{program.etiket}
					</span>
				)}
			</div>

			<h3 className="font-display mt-4 text-xl font-bold tracking-[-0.02em]">{program.ad}</h3>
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
				<li className="flex items-center gap-2">
					<Users className="text-primary size-4 shrink-0" aria-hidden="true" />
					{kisi}lik sınıf
				</li>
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

			<div className="mt-auto pt-6">
				{whatsapp ? (
					<a
						href={whatsapp}
						target="_blank"
						rel="noopener noreferrer"
						onClick={() => trackProgramContact(program.ad)}
						className={cn(
							buttonVariants({ variant: program.oneCikan ? "glow" : "outline", size: "lg" }),
							"w-full",
						)}
					>
						<WhatsAppIcon className="size-5" />
						Bilgi al, yerimi ayırt
					</a>
				) : (
					<a href="/iletisim" className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
						İletişime geç
					</a>
				)}
			</div>
		</li>
	);
}
