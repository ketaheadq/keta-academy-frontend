import type { Metadata } from "next";
import Link from "next/link";
import Client404Tracker from "@/components/ui/client-404-tracker";

export const metadata: Metadata = {
	title: "Sayfa bulunamadı | KetaLearn",
	robots: { index: false },
};

const buttonClass =
	"inline-flex h-13 items-center justify-center rounded-full px-7 text-base font-bold transition-colors";

/** A sheet of squared paper; it stays paper-white in both themes. */
export default function NotFound() {
	return (
		<>
			<Client404Tracker contentType="General" requestedSlug="unknown" />
			<div className="animate-rise flex min-h-[calc(100svh-11rem)] flex-col-reverse justify-center gap-10 rounded-3xl border border-[#dbe4ff] bg-[#f7f9fe] bg-[linear-gradient(#dbe4ff_1px,transparent_1px),linear-gradient(90deg,#dbe4ff_1px,transparent_1px)] bg-size-[2rem_2rem] p-6 text-[#0f172a] [--color-ring:#2952e3] sm:rounded-[2rem] sm:p-12 lg:flex-row lg:items-center lg:justify-between lg:gap-16 lg:p-20">
				<div>
					<h1 className="font-display isolate text-[clamp(2.5rem,6vw,5rem)] leading-[1.08] font-extrabold tracking-[-0.05em]">
						Bu sayfaya{" "}
						<span className="relative -z-10 -ml-[0.08em] inline-block rounded-lg bg-[#fbbf24] px-[0.12em] pb-[0.06em]">
							ulaşamadık.
						</span>
					</h1>
					<p className="mt-6 max-w-md text-lg leading-relaxed text-[#475569]">
						Defterden kopmuş ya da yeri değişmiş olabilir.
					</p>
					<div className="mt-8 flex flex-col gap-3 sm:flex-row">
						<Link href="/" className={`${buttonClass} bg-[#2952e3] text-white hover:bg-[#1f43c4]`}>
							Ana sayfaya dön
						</Link>
						<Link
							href="/deneme-sinavlari"
							className={`${buttonClass} border border-[#b9c5de] bg-white hover:border-[#2952e3] hover:text-[#2952e3]`}
						>
							Deneme çöz
						</Link>
					</div>
				</div>

				{/* 404 in pen, circled with a marker. */}
				<svg
					viewBox="0 0 230 170"
					role="img"
					aria-label="404"
					className="w-56 shrink-0 self-center sm:w-72 lg:w-[clamp(20rem,32vw,29rem)]"
					fill="none"
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					<g stroke="#2952e3" strokeWidth="11">
						<path d="M66 46 L44 98 L88 96 M78 70 L75 126" />
						<path d="M118 46 C94 48 92 124 116 126 C142 126 143 48 118 46" />
						<path d="M168 46 L148 98 L190 96 M180 70 L177 126" />
					</g>
					<path
						stroke="#f5a524"
						strokeWidth="5"
						d="M112 14 C40 10 6 50 10 88 C14 140 80 160 128 156 C190 152 226 122 220 78 C214 32 160 12 92 20"
					/>
				</svg>
			</div>
		</>
	);
}
