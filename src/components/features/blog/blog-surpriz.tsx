"use client";

import { CheckCircle2, Gift, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MisafirKazanci } from "@/components/features/puan/kazanc";
import {
	answerBlogSorusu,
	type BlogCevabi,
	type BlogSorusu,
	getBlogSorusu,
	PUAN,
} from "@/lib/puan";
import { cn } from "@/lib/utils";
import { useJWT } from "@/stores/auth-store";
import { refreshPuan } from "@/stores/puan-store";

/**
 * The surprise at the end of a post: one question about it, for points. Nothing above mentions
 * it, and it is asked for only once the reader gets here.
 */
export function BlogSurpriz({ documentId }: Readonly<{ documentId: string }>) {
	const jwt = useJWT();
	const place = useRef<HTMLDivElement>(null);
	const [reached, setReached] = useState(false);
	const [soru, setSoru] = useState<BlogSorusu | null>(null);

	useEffect(() => {
		const element = place.current;
		if (!element) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				setReached(true);
				observer.disconnect();
			},
			// Everything above the screen counts too, so jumping past this place still opens it.
			{ rootMargin: "1000000px 0px 0px 0px" },
		);
		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	useEffect(() => {
		if (!reached) return;
		let active = true;
		getBlogSorusu(documentId, jwt)
			.then((data) => active && setSoru(data))
			// A surprise nobody was promised: without it the post simply ends.
			.catch(() => active && setSoru(null));
		return () => {
			active = false;
		};
	}, [reached, documentId, jwt]);

	return (
		<div ref={place} className="min-h-px">
			{soru && <Surprise soru={soru} documentId={documentId} jwt={jwt} />}
		</div>
	);
}

function Surprise({
	soru,
	documentId,
	jwt,
}: Readonly<{ soru: BlogSorusu; documentId: string; jwt: string | null }>) {
	if (soru.durum === "misafir")
		return (
			<div className="animate-rise mb-8">
				<MisafirKazanci>
					Sona geldin! Üyelere burada {PUAN.blog} puanlık sürpriz bir soru çıkıyor.
				</MisafirKazanci>
			</div>
		);
	if (soru.durum === "sinir")
		return (
			<p className="bg-secondary text-muted-foreground mb-8 rounded-2xl px-4 py-3 text-sm">
				Bugünün sürprizlerini topladın. Bu yazınınki yarın da burada.
			</p>
		);
	if (soru.durum === "cevaplandi")
		return soru.puan > 0 ? (
			<p className="bg-secondary text-muted-foreground mb-8 rounded-2xl px-4 py-3 text-sm">
				Bu yazının sürprizinden {soru.puan} puan aldın.
			</p>
		) : null;
	return jwt ? <Question soru={soru} documentId={documentId} jwt={jwt} /> : null;
}

function resultText(cevap: BlogCevabi) {
	return cevap.dogru ? `Doğru! +${cevap.puan} puan kazandın.` : "Bu sefer olmadı.";
}

function Question({
	soru,
	documentId,
	jwt,
}: Readonly<{ soru: Extract<BlogSorusu, { durum: "acik" }>; documentId: string; jwt: string }>) {
	const [secilen, setSecilen] = useState<number | null>(null);
	const [cevap, setCevap] = useState<BlogCevabi | null>(null);
	const [hata, setHata] = useState(false);

	const answer = async (id: number) => {
		setSecilen(id);
		setHata(false);
		try {
			setCevap(await answerBlogSorusu(documentId, id, jwt));
			refreshPuan();
		} catch {
			setSecilen(null);
			setHata(true);
		}
	};

	return (
		<section
			aria-labelledby="surpriz-soru"
			className="animate-rise border-accent/60 bg-accent/10 mb-8 rounded-3xl border-2 p-5 sm:p-6"
		>
			<p className="flex items-center gap-2 text-sm font-bold">
				<Gift className="text-accent pop-in size-5" aria-hidden="true" />
				Sürpriz! Doğru bilirsen {PUAN.blog} puan
			</p>
			<h2
				id="surpriz-soru"
				className="font-display mt-3 text-xl leading-snug font-bold tracking-[-0.02em] whitespace-pre-line"
			>
				{soru.soru}
			</h2>
			<ul className="mt-4 grid gap-2">
				{soru.secenekler.map((secenek) => {
					const right = cevap?.dogruSecenek === secenek.id;
					const wrong = cevap !== null && !right && secilen === secenek.id;
					return (
						<li key={secenek.id}>
							<button
								type="button"
								disabled={secilen !== null}
								onClick={() => answer(secenek.id)}
								className={cn(
									"bg-card flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left font-medium transition-colors",
									secilen === null && "hover:border-primary",
									secilen === secenek.id && !cevap && "border-primary",
									right && "border-emerald-600/60 bg-emerald-500/10",
									wrong && "border-destructive bg-destructive/10",
								)}
							>
								<span className="min-w-0 flex-1">{secenek.metin}</span>
								{right && (
									<CheckCircle2
										className="size-5 shrink-0 text-emerald-700 dark:text-emerald-400"
										aria-label="Doğru cevap"
									/>
								)}
								{wrong && (
									<XCircle
										className="text-destructive size-5 shrink-0"
										aria-label="Senin cevabın"
									/>
								)}
							</button>
						</li>
					);
				})}
			</ul>
			<output className="block">
				{cevap && (
					<>
						<span className="mt-4 block font-bold">{resultText(cevap)}</span>
						{cevap.aciklama && (
							<span className="text-muted-foreground mt-1 block leading-relaxed whitespace-pre-line">
								{cevap.aciklama}
							</span>
						)}
					</>
				)}
				{hata && (
					<span className="text-destructive mt-4 block text-sm">
						Cevabın gönderilemedi, tekrar dene.
					</span>
				)}
			</output>
		</section>
	);
}
