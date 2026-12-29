import { ArrowRight, BookOpen, ClipboardCheck, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DavetKaydet } from "@/components/features/puan/davet-kaydet";
import { Button } from "@/components/ui/button";
import { davetKodu } from "@/lib/davet";
import { PUAN } from "@/lib/puan";

export const metadata: Metadata = {
	title: "Arkadaşın seni davet etti | KetaLearn",
	description: "Ücretsiz üye ol, ders videolarını izle, deneme çöz ve eksik konularını gör.",
	// One page per member: nothing here for a search engine.
	robots: { index: false, follow: true },
};

const STEPS = [
	{ icon: BookOpen, text: "5–12. sınıf konu anlatımları ve ders sonu quizleri" },
	{ icon: ClipboardCheck, text: "Deneme sınavları, netin ve konu konu raporun" },
	{
		icon: Sparkles,
		text: `İlk quizini ya da denemeni bitirince ikinize de ${PUAN.davet} puan`,
	},
];

/** Where an invitation link lands. It doesn't say who sent it: members are mostly minors. */
export default async function DavetPage({
	params,
}: Readonly<{ params: Promise<{ kod: string }> }>) {
	const kod = davetKodu((await params).kod);
	if (!kod) notFound();
	return (
		<section className="animate-rise mx-auto max-w-xl py-6 text-center sm:py-12">
			<DavetKaydet kod={kod} />
			<h1 className="font-display text-4xl leading-tight font-extrabold tracking-[-0.03em] text-balance sm:text-5xl">
				Arkadaşın seni <span className="text-primary">birlikte çalışmaya</span> çağırıyor.
			</h1>
			<p className="text-muted-foreground mt-4 text-lg">
				KetaLearn'de dersler ve denemeler ücretsiz.
			</p>
			<ul className="bg-card mt-8 space-y-4 rounded-3xl border p-6 text-left">
				{STEPS.map((step) => (
					<li key={step.text} className="flex items-center gap-3">
						<span className="bg-secondary text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
							<step.icon className="size-5" aria-hidden="true" />
						</span>
						<span className="font-medium">{step.text}</span>
					</li>
				))}
			</ul>
			<div className="mt-8 flex flex-col items-center gap-3">
				<Button asChild size="lg" variant="glow">
					<Link href="/kayit-ol">
						Ücretsiz üye ol <ArrowRight aria-hidden="true" />
					</Link>
				</Button>
				<Link href="/deneme-sinavlari" className="text-primary font-semibold hover:underline">
					Önce denemelere bak
				</Link>
			</div>
		</section>
	);
}
