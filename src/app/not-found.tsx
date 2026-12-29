import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import BackButton from "@/components/ui/back-button";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import Client404Tracker from "@/components/ui/client-404-tracker";

export const metadata: Metadata = {
	title: "Sayfa bulunamadı | KetaLearn",
	robots: { index: false },
};

export default function NotFound() {
	return (
		<>
			<Client404Tracker contentType="General" requestedSlug="unknown" />
			<div className="animate-rise grid min-h-[60vh] items-center gap-10 lg:grid-cols-[0.8fr_1.2fr]">
				<div className="bg-card rounded-2xl border p-7 sm:p-10">
					<BrandMark />
					<p className="eyebrow mt-8">404 / Sayfa bulunamadı</p>
					<h1 className="mt-4 text-4xl leading-[1.02] font-semibold tracking-[-0.055em] sm:text-5xl">
						Bu sayfaya ulaşamadık.
					</h1>
					<p className="text-muted-foreground mt-5 max-w-md leading-relaxed">
						Sayfa kaldırılmış ya da adresi değişmiş olabilir. Adresi yanlış yazmadıysan derslerden
						ya da ana sayfadan devam edebilirsin.
					</p>
					<div className="mt-8 flex flex-col gap-3 sm:flex-row">
						<Button asChild>
							<Link href="/kurslar">Derslere git</Link>
						</Button>
						<Button asChild variant="outline">
							<Link href="/">Ana sayfa</Link>
						</Button>
						<BackButton className="border-border bg-card text-foreground hover:bg-secondary border shadow-none">
							<ArrowLeft className="size-4" /> Geri git
						</BackButton>
					</div>
				</div>
				<p
					aria-hidden="true"
					className="text-electric/10 hidden text-[clamp(8rem,22vw,20rem)] leading-none font-extrabold tracking-[-0.09em] lg:block"
				>
					404
				</p>
			</div>
		</>
	);
}
