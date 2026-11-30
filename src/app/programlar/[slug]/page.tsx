import { ArrowRight, CalendarDays, Check, Clock, GraduationCap, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OnKayitForm } from "@/components/features/programlar/on-kayit-form";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { buttonVariants } from "@/components/ui/button";
import {
	bugun,
	dersBasiFiyat,
	formatTarih,
	formatTL,
	getProgram,
	getProgramlarSayfasi,
	grupBuyuklugu,
	haftalikToplamSaat,
	kampTarihMetni,
	kayitDurumu,
	programPath,
	SINAV_ADI,
	sinifEtiketi,
	TUR_ADI,
	toplamDersSayisi,
} from "@/lib/programlar";
import { canonicalUrl } from "@/lib/seo";
import { cn } from "@/lib/utils";

type PageProps = Readonly<{ params: Promise<{ slug: string }> }>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
	const { slug } = await params;
	const program = await getProgram(decodeURIComponent(slug));
	if (!program) return { title: "Program bulunamadı | KetaLearn" };

	const title = `${program.ad} | KetaLearn`;
	const sure = program.sureHafta ? ` (${program.sureHafta} hafta)` : " / ay";
	const fiyat = `${formatTL(program.fiyat)}${sure}`;
	const description =
		`${program.aciklama ?? program.ad} ${sinifEtiketi(program)}, ${fiyat}. Ön kayıt ücretsizdir.`.slice(
			0,
			160,
		);
	const url = canonicalUrl(programPath(program));
	return {
		title,
		description,
		alternates: { canonical: url },
		openGraph: {
			title,
			description,
			url,
			type: "website",
			siteName: "KetaLearn",
			locale: "tr_TR",
		},
	};
}

export default async function ProgramPage({ params }: PageProps) {
	const { slug } = await params;
	const [program, sayfa] = await Promise.all([
		getProgram(decodeURIComponent(slug)),
		getProgramlarSayfasi(),
	]);
	if (!program) notFound();

	const tarih = bugun();
	const acik = kayitDurumu(program, tarih) === "acik";
	const kamp = program.tur === "kamp";
	const haftalik = haftalikToplamSaat(program);
	const dersSayisi = toplamDersSayisi(program);
	const dersBasi = dersBasiFiyat(program);
	const grup = grupBuyuklugu(program);

	const bilgiler = [
		{ icon: GraduationCap, text: `${sinifEtiketi(program)} öğrencileri için` },
		kamp && { icon: CalendarDays, text: kampTarihMetni(program) },
		kamp &&
			acik &&
			program.sonKayitTarihi && {
				icon: Clock,
				text: `Son kayıt: ${formatTarih(program.sonKayitTarihi, true)}`,
			},
		grup && { icon: Users, text: `${grup}lik grup` },
		!!program.sureHafta && {
			icon: Clock,
			text: `${program.sureHafta} hafta, haftada ${haftalik} ders`,
		},
	].filter((item) => !!item);

	const grupEki = grup ? `${grup}lik ` : "";
	const adimlar = [
		{
			title: "Ön kayıt yapın",
			text: "Form bir dakikanızı alır. Hesap açmanız gerekmez, ödeme alınmaz.",
		},
		{
			title: "Sizi arayalım",
			text: "Bir iş günü içinde veliyi arar; uygun gün ve saatleri, sorularınızı konuşuruz.",
		},
		{
			title: "Grubunuz başlasın",
			text: `Aynı seviyedeki öğrencilerle ${grupEki}grubunuz kurulur; ödeme o zaman alınır.`,
		},
	];

	return (
		<>
			<BreadcrumbNav
				breadcrumbs={[
					{ label: "Grup Dersleri", href: "/programlar" },
					{ label: program.ad, href: programPath(program) },
				]}
			/>

			<div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
				<div className="min-w-0 space-y-6">
					<section aria-labelledby="program-adi" className="bg-card rounded-2xl border p-6 sm:p-8">
						<div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
							<span className="bg-secondary text-secondary-foreground rounded-full px-2.5 py-1">
								{program.kademe === "ortaokul" ? "Ortaokul" : "Lise"} · {SINAV_ADI[program.sinav]}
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

						<h1
							id="program-adi"
							className="font-display mt-4 text-3xl leading-tight font-extrabold tracking-[-0.03em] text-balance sm:text-4xl"
						>
							{program.ad}
						</h1>
						{program.aciklama && (
							<p className="text-muted-foreground mt-3 max-w-2xl text-base leading-relaxed sm:text-lg">
								{program.aciklama}
							</p>
						)}

						<div className="mt-6 flex flex-wrap items-baseline gap-x-2 gap-y-1">
							<span className="font-display text-4xl font-extrabold tracking-[-0.03em]">
								{formatTL(program.fiyat)}
							</span>
							<span className="text-muted-foreground">
								{program.sureHafta ? `/ ${program.sureHafta} hafta, tek sefer` : "/ ay"}
							</span>
							{program.eskiFiyat && program.eskiFiyat > program.fiyat ? (
								<span className="text-muted-foreground line-through">
									{formatTL(program.eskiFiyat)}
								</span>
							) : null}
						</div>
						{dersBasi && (
							<p className="text-muted-foreground mt-1 text-sm">
								{program.sureHafta ? "Toplam" : "Ayda"} {dersSayisi} ders · ders başı yaklaşık{" "}
								{formatTL(dersBasi)}
								{!program.sureHafta && " · bir ay 4 hafta sayılır"}
							</p>
						)}

						<ul className="mt-6 grid gap-3 sm:grid-cols-2">
							{bilgiler.map((bilgi) => (
								<li key={bilgi.text} className="flex items-center gap-2.5 text-sm font-medium">
									<bilgi.icon className="text-primary size-4 shrink-0" aria-hidden="true" />
									{bilgi.text}
								</li>
							))}
						</ul>

						{acik && (
							<a
								href="#on-kayit"
								className={cn(buttonVariants({ variant: "glow", size: "lg" }), "mt-7 lg:hidden")}
							>
								Ön kayıt yap
								<ArrowRight className="size-4" aria-hidden="true" />
							</a>
						)}
					</section>

					{program.dersler.length > 0 && (
						<section aria-labelledby="ders-plani" className="bg-card rounded-2xl border p-6 sm:p-8">
							<h2 id="ders-plani" className="font-display text-xl font-bold">
								Haftalık ders planı
							</h2>
							<table className="mt-4 w-full text-sm">
								<thead>
									<tr className="text-muted-foreground text-left text-xs">
										<th scope="col" className="pb-2 font-medium">
											Ders
										</th>
										<th scope="col" className="pb-2 text-right font-medium">
											Haftada
										</th>
									</tr>
								</thead>
								<tbody>
									{program.dersler.map((d) => (
										<tr key={d.ders} className="border-t">
											<td className="py-2.5">{d.ders}</td>
											<td className="py-2.5 text-right tabular-nums">{d.haftalikSaat} saat</td>
										</tr>
									))}
									{program.dersler.length > 1 && (
										<tr className="border-t font-semibold">
											<td className="py-2.5">Toplam</td>
											<td className="py-2.5 text-right tabular-nums">{haftalik} saat</td>
										</tr>
									)}
								</tbody>
							</table>
							<p className="text-muted-foreground mt-4 text-sm leading-relaxed">
								Derslerin gün ve saatlerini grubunuz kurulurken birlikte belirliyoruz.
							</p>
						</section>
					)}

					{program.ozellikler.length > 0 && (
						<section
							aria-labelledby="program-icerigi"
							className="bg-card rounded-2xl border p-6 sm:p-8"
						>
							<h2 id="program-icerigi" className="font-display text-xl font-bold">
								Programda neler var?
							</h2>
							<ul className="mt-4 flex flex-col gap-2.5">
								{program.ozellikler.map((o) => (
									<li key={o} className="flex items-start gap-2.5">
										<Check className="text-primary mt-1 size-4 shrink-0" aria-hidden="true" />
										{o}
									</li>
								))}
							</ul>
						</section>
					)}

					<section
						aria-labelledby="nasil-ilerler"
						className="bg-card rounded-2xl border p-6 sm:p-8"
					>
						<h2 id="nasil-ilerler" className="font-display text-xl font-bold">
							Nasıl ilerliyor?
						</h2>
						<ol className="mt-4 grid gap-3 md:grid-cols-3">
							{adimlar.map((adim, i) => (
								<li key={adim.title} className="bg-background rounded-xl border p-4">
									<span className="bg-secondary text-primary flex size-8 items-center justify-center rounded-lg text-sm font-bold">
										{i + 1}
									</span>
									<p className="mt-3 font-semibold">{adim.title}</p>
									<p className="text-muted-foreground mt-1 text-sm leading-relaxed">{adim.text}</p>
								</li>
							))}
						</ol>
						<p className="text-muted-foreground mt-5 text-sm leading-relaxed">
							Önce{" "}
							<Link href={sayfa.denemeLinki} className="text-primary font-semibold hover:underline">
								ücretsiz denemeyi
							</Link>{" "}
							çözerseniz, rapora bakarak size en uygun grubu öneririz.
						</p>
					</section>
				</div>

				<aside
					id="on-kayit"
					aria-labelledby="on-kayit-baslik"
					className="scroll-mt-24 lg:sticky lg:top-24"
				>
					<h2 id="on-kayit-baslik" className="font-display mb-3 text-xl font-bold">
						Ön kayıt
					</h2>
					<OnKayitForm program={program} telefon={sayfa.telefon} tarih={tarih} />
				</aside>
			</div>
		</>
	);
}
