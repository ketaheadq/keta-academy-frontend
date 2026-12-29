import type { Metadata } from "next";
import Link from "next/link";
import { FlyingText } from "@/components/motion/flying-text";
import Client404Tracker from "@/components/ui/client-404-tracker";
import { NotFoundDrawing } from "@/components/ui/not-found-drawing";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
	title: "Sayfa bulunamadı | KetaLearn",
	robots: { index: false },
};

const buttonClass =
	"inline-flex h-12 items-center justify-center rounded-full px-6 text-base font-bold transition-[translate,scale,color,background-color,border-color] duration-200 hover:-translate-y-1 active:scale-95";

export default function NotFound() {
	return (
		<>
			<Client404Tracker contentType="General" requestedSlug="unknown" />
			<div className="relative isolate grid min-h-[calc(100svh-11rem)] place-items-center">
				{/* Squared paper that fades out towards the edges. */}
				<div
					aria-hidden="true"
					className="absolute inset-0 -z-10 bg-[linear-gradient(var(--color-border)_1px,transparent_1px),linear-gradient(90deg,var(--color-border)_1px,transparent_1px)] mask-[radial-gradient(closest-side,black_35%,transparent)] bg-size-[2rem_2rem] bg-center"
				/>
				<div className="animate-rise flex w-full max-w-xl flex-col items-center text-center">
					<NotFoundDrawing />
					<h1 className="font-display mt-8 text-4xl leading-tight font-extrabold tracking-[-0.045em] sm:text-5xl">
						<FlyingText text="Bu sayfaya ulaşamadık." trigger="load" />
					</h1>
					<p className="text-muted-foreground mt-3 text-base leading-relaxed sm:text-lg">
						Kaldırılmış ya da adresi değişmiş olabilir.
					</p>
					<div className="mt-8 flex flex-wrap justify-center gap-3">
						<Link
							href="/"
							className={cn(buttonClass, "bg-[#fbbf24] text-[#0f172a] hover:bg-[#f5a524]")}
						>
							Ana sayfaya dön
						</Link>
						<Link
							href="/deneme-sinavlari"
							className={cn(buttonClass, "bg-card hover:border-primary hover:text-primary border")}
						>
							Deneme çöz
						</Link>
					</div>
				</div>
			</div>
		</>
	);
}
