import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import Client404Tracker from "@/components/ui/client-404-tracker";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
	title: "Sayfa bulunamadı | KetaLearn",
	robots: { index: false },
};

const buttonClass =
	"inline-flex h-12 items-center justify-center rounded-full px-6 text-base font-bold transition-colors";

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
					{/* 404 in pen, circled with a marker. */}
					<svg
						viewBox="0 0 230 170"
						role="img"
						aria-label="404"
						className="w-60 sm:w-80"
						fill="none"
						strokeLinecap="round"
						strokeLinejoin="round"
					>
						<g className="stroke-primary" strokeWidth="11">
							<path d="M66 46 L44 98 L88 96 M78 70 L75 126" />
							<path d="M118 46 C94 48 92 124 116 126 C142 126 143 48 118 46" />
							<path d="M168 46 L148 98 L190 96 M180 70 L177 126" />
						</g>
						<path
							pathLength={1}
							className="pen-draw"
							style={{ "--pen-delay": "0.45s", "--pen-time": "0.9s" } as CSSProperties}
							stroke="#fbbf24"
							strokeWidth="5"
							d="M112 14 C40 10 6 50 10 88 C14 140 80 160 128 156 C190 152 226 122 220 78 C214 32 160 12 92 20"
						/>
					</svg>
					<h1 className="font-display mt-8 text-4xl leading-tight font-extrabold tracking-[-0.045em] sm:text-5xl">
						Bu sayfaya ulaşamadık.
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
