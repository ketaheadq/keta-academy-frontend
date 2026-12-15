"use client";

import { ArrowRight, Clock3, Quote } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { RatingStars } from "@/components/features/tutoring/rating-stars";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { buttonVariants } from "@/components/ui/button";
import { whatsappUrl } from "@/lib/contact";
import { type RaporOgretmeni, raporGorusmeMesaji } from "@/lib/deneme";
import { trackDeneme } from "@/lib/deneme-tracking";
import { cn } from "@/lib/utils";

/**
 * The step after the report: a free 15-minute call to go through the weak topics, offered next
 * to who makes the call. Everything shown is the tutor's public profile and real member
 * reviews; nothing is invented when there are none.
 */
export function RaporOgretmeniKarti({
	ogretmen,
	denemeBaslik,
}: Readonly<{ ogretmen: RaporOgretmeni; denemeBaslik: string }>) {
	const whatsapp = whatsappUrl(ogretmen.phone, raporGorusmeMesaji(ogretmen, denemeBaslik));
	const facts = [
		ogretmen.deneyimYili && `${ogretmen.deneyimYili} yıl deneyim`,
		ogretmen.ogrenciSayisi && `${ogretmen.ogrenciSayisi.toLocaleString("tr-TR")}+ öğrenci`,
	].filter(Boolean);

	return (
		<section
			aria-labelledby="rapor-gorusme-baslik"
			className="border-primary/25 bg-card @container mt-6 rounded-2xl border p-5 shadow-sm"
		>
			<p className="text-primary flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase">
				<Clock3 className="size-3.5" aria-hidden="true" /> Ücretsiz · 15 dakika
			</p>
			<h3 id="rapor-gorusme-baslik" className="mt-2 text-lg font-bold">
				Raporu {ogretmen.name} ile birlikte değerlendirin
			</h3>
			<p className="text-muted-foreground mt-1 text-sm">
				Eksik çıkan konuları ve nereden başlamanız gerektiğini 15 dakikalık ücretsiz bir görüşmede
				konuşalım; raporu birlikte okuyup bir çalışma sırası çıkaralım.
			</p>

			<div className="mt-4 flex items-start gap-4">
				{ogretmen.photo && (
					<Image
						src={ogretmen.photo.url}
						alt={ogretmen.photo.alt}
						width={64}
						height={64}
						className="size-16 shrink-0 rounded-2xl object-cover"
					/>
				)}
				<div className="min-w-0">
					<p className="font-semibold">{ogretmen.name}</p>
					{ogretmen.title && <p className="text-muted-foreground text-sm">{ogretmen.title}</p>}
					{ogretmen.puan && (
						<p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
							<RatingStars value={ogretmen.puan.average} starClassName="h-3.5 w-3.5" />
							<span className="font-semibold">
								{ogretmen.puan.average.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}
							</span>
							<span className="text-muted-foreground">({ogretmen.puan.count} değerlendirme)</span>
						</p>
					)}
					{(facts.length > 0 || ogretmen.uzmanlik.length > 0) && (
						<p className="text-muted-foreground mt-1 text-xs">
							{[...facts, ogretmen.uzmanlik.join(", ")].filter(Boolean).join(" · ")}
						</p>
					)}
				</div>
			</div>

			{ogretmen.yorumlar.length > 0 && (
				<ul className="mt-4 grid gap-3 @lg:grid-cols-2">
					{ogretmen.yorumlar.map((yorum) => (
						<li key={yorum.comment} className="bg-secondary/60 rounded-xl p-3 text-sm">
							<Quote className="text-muted-foreground mb-1 size-4" aria-hidden="true" />
							<p className="line-clamp-4">{yorum.comment}</p>
							<p className="text-muted-foreground mt-2 flex items-center gap-2 text-xs">
								<RatingStars value={yorum.rating} starClassName="h-3 w-3" /> {yorum.author}
							</p>
						</li>
					))}
				</ul>
			)}

			<div className="mt-5 flex flex-col gap-2 @md:flex-row">
				{whatsapp && (
					<a
						href={whatsapp}
						target="_blank"
						rel="noopener noreferrer"
						onClick={() => trackDeneme("rapor_gorusme_tiklama", denemeBaslik)}
						className={cn(buttonVariants({ size: "lg" }), "@md:flex-1")}
					>
						<WhatsAppIcon className="size-5" /> 15 dk ücretsiz görüşme planla
					</a>
				)}
				<Link
					href={ogretmen.path}
					className={cn(buttonVariants({ variant: "outline", size: "lg" }), "group")}
				>
					Profili gör
					<ArrowRight
						className="size-4 transition-transform group-hover:translate-x-1"
						aria-hidden="true"
					/>
				</Link>
			</div>
			<p className="text-muted-foreground mt-3 text-xs">
				Başka bir öğretmenle çalışmak isterseniz{" "}
				<Link href="/ozel-ders" className="underline">
					sitedeki tüm öğretmenleri
				</Link>{" "}
				inceleyebilirsiniz.
			</p>
		</section>
	);
}
