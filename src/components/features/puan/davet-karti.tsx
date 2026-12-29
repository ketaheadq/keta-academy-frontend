"use client";

import { Check, Copy, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import { AYLIK_DAVET_SINIRI, PUAN, type PuanOzeti } from "@/lib/puan";

/** The member's invitation link, to copy or send on WhatsApp. */
export function DavetKarti({ davet }: Readonly<{ davet: PuanOzeti["davet"] }>) {
	const [copied, setCopied] = useState(false);
	const url = `${globalThis.location.origin}/davet/${davet.kod}`;
	const message = `KetaLearn'de ders izleyip deneme çözüyorum, ücretsiz. Bu bağlantıyla üye olup ilk quizini ya da denemeni bitirirsen ikimiz de ${PUAN.davet} puan kazanıyoruz: ${url}`;

	useEffect(() => {
		if (!copied) return;
		const timer = setTimeout(() => setCopied(false), 2000);
		return () => clearTimeout(timer);
	}, [copied]);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(url);
			setCopied(true);
			toast.success("Davet bağlantın kopyalandı");
		} catch {
			toast.error("Bağlantı kopyalanamadı");
		}
	};

	return (
		<div className="bg-card flex flex-col rounded-2xl border p-5 sm:p-6">
			<span className="bg-secondary text-primary flex size-11 items-center justify-center rounded-xl">
				<UserPlus className="size-5" aria-hidden="true" />
			</span>
			<h3 className="mt-4 text-lg font-bold tracking-[-0.02em]">Arkadaşını davet et</h3>
			<p className="text-muted-foreground mt-1 text-sm leading-relaxed">
				Bağlantınla üye olup ilk quizini ya da denemesini bitirince ikiniz de {PUAN.davet} puan
				kazanırsınız.
			</p>
			<p className="bg-secondary mt-4 truncate rounded-xl px-3 py-2.5 text-sm" title={url}>
				{url.replace(/^https?:\/\//, "")}
			</p>
			<div className="mt-3 grid gap-2 sm:grid-cols-2">
				<Button asChild>
					<a
						href={`https://wa.me/?text=${encodeURIComponent(message)}`}
						target="_blank"
						rel="noopener noreferrer"
					>
						<WhatsAppIcon className="size-4" /> WhatsApp'tan gönder
					</a>
				</Button>
				<Button type="button" variant="outline" onClick={copy}>
					{copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
					Bağlantıyı kopyala
				</Button>
			</div>
			{davet.katilan > 0 && (
				<p className="text-muted-foreground mt-auto pt-4 text-sm">
					{davet.katilan} arkadaşın üye oldu. Bu ay {davet.buAy} / {AYLIK_DAVET_SINIRI} davetten
					puan aldın.
				</p>
			)}
		</div>
	);
}
