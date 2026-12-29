import type { Metadata } from "next";
import Link from "next/link";
import Client404Tracker from "@/components/ui/client-404-tracker";

export const metadata: Metadata = {
	title: "Sayfa bulunamadı | KetaLearn",
	robots: { index: false },
};

const buttonClass =
	"inline-flex h-11 items-center justify-center rounded-full px-5 text-sm font-bold transition-colors";

/** A sheet of squared paper; it stays paper-white in both themes. */
export default function NotFound() {
	return (
		<>
			<Client404Tracker contentType="General" requestedSlug="unknown" />
			<div className="grid min-h-[calc(100svh-11rem)] place-items-center">
				<div className="animate-rise flex min-h-[28rem] w-full max-w-3xl flex-col-reverse justify-center gap-8 rounded-3xl border border-[#dbe4ff] bg-[#f7f9fe] bg-[linear-gradient(#dbe4ff_1px,transparent_1px),linear-gradient(90deg,#dbe4ff_1px,transparent_1px)] bg-size-[1.5rem_1.5rem] p-6 text-[#0f172a] [--color-ring:#2952e3] sm:min-h-[24rem] sm:flex-row sm:items-center sm:justify-between sm:gap-10 sm:p-10">
					<div>
						<h1 className="font-display isolate text-3xl leading-[1.08] font-extrabold tracking-[-0.05em] sm:text-4xl">
							Bu sayfaya{" "}
							<span className="relative -z-10 -ml-[0.08em] inline-block rounded-lg bg-[#fbbf24] px-[0.12em] pb-[0.06em]">
								ulaşamadık.
							</span>
						</h1>
						<p className="mt-3 max-w-md text-base leading-relaxed text-[#475569]">
							Defterden kopmuş ya da yeri değişmiş olabilir.
						</p>
						<div className="mt-6 flex flex-wrap gap-2">
							<Link
								href="/"
								className={`${buttonClass} bg-[#2952e3] text-white hover:bg-[#1f43c4]`}
							>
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
						className="w-36 shrink-0 sm:w-56"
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
			</div>
		</>
	);
}
