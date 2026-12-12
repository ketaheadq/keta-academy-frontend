"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	ARAMA_IZNI_METNI,
	addParentNumber,
	DenemeApiError,
	ILETISIM_ONAY_SURUMU,
	PAZARLAMA_IZNI_METNI,
	type RaporOgretmeni,
} from "@/lib/deneme";
import { getTrafficSource, trackDeneme } from "@/lib/deneme-tracking";
import { RaporHazir } from "./rapor-hazir";

/** Students' own numbers aren't called: the PDF links here to add a parent's number. */
export function VeliForm({
	raporKey,
	denemeBaslik,
	ogretmen = null,
}: Readonly<{ raporKey: string; denemeBaslik: string; ogretmen?: RaporOgretmeni | null }>) {
	const [adSoyad, setAdSoyad] = useState("");
	const [telefon, setTelefon] = useState("");
	const [raporIzni, setRaporIzni] = useState(false);
	const [aramaIzni, setAramaIzni] = useState(false);
	const [pazarlamaIzni, setPazarlamaIzni] = useState(false);
	const [sending, setSending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [sent, setSent] = useState(false);

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		setSending(true);
		setError(null);
		try {
			await addParentNumber(raporKey, {
				adSoyad,
				telefon,
				raporIzni,
				aramaIzni,
				pazarlamaIzni,
				onaySurumu: ILETISIM_ONAY_SURUMU,
				kaynak: getTrafficSource().kaynak,
			});
			trackDeneme("rapor_talebi", denemeBaslik, {
				yakinlik: "Veli",
				arama_izni: aramaIzni,
				pazarlama_izni: pazarlamaIzni,
				rapordan: true,
			});
			setSent(true);
		} catch (e) {
			setError(e instanceof DenemeApiError ? e.message : "Bağlantı sorunu, lütfen tekrar deneyin.");
		} finally {
			setSending(false);
		}
	};

	if (sent) {
		return (
			<output className="bg-accent/15 border-primary/20 block rounded-2xl border p-6">
				<CheckCircle2 className="text-primary mb-3 h-8 w-8" aria-hidden="true" />
				<p className="text-foreground">
					Teşekkürler. Çağlar Hoca velini arayıp raporu birlikte değerlendirecek. Raporu veline
					şimdi de gönderebilirsin:
				</p>
				<RaporHazir raporKey={raporKey} denemeBaslik={denemeBaslik} ogretmen={ogretmen} />
			</output>
		);
	}

	return (
		<form onSubmit={submit} className="bg-card space-y-4 rounded-2xl border p-6 sm:p-7">
			<div>
				<label htmlFor="veli-ad" className="mb-2 block text-sm font-semibold">
					Velinin adı soyadı
				</label>
				<Input
					id="veli-ad"
					placeholder="Ad soyad"
					required
					autoComplete="off"
					value={adSoyad}
					onChange={(e) => setAdSoyad(e.target.value)}
				/>
			</div>
			<div>
				<label htmlFor="veli-telefon" className="mb-2 block text-sm font-semibold">
					Velinin cep telefonu
				</label>
				<Input
					id="veli-telefon"
					placeholder="05xx xxx xx xx"
					type="tel"
					inputMode="tel"
					required
					value={telefon}
					onChange={(e) => setTelefon(e.target.value)}
				/>
			</div>
			<label className="flex items-start gap-2 text-sm">
				<input
					type="checkbox"
					required
					checked={raporIzni}
					onChange={(e) => setRaporIzni(e.target.checked)}
					className="accent-primary mt-1 size-4 shrink-0"
				/>
				<span>
					Bilgilerin rapor ve değerlendirme için işlenmesine ilişkin{" "}
					<Link href="/gizlilik-politikasi" target="_blank" className="text-primary underline">
						KVKK aydınlatma metnini
					</Link>{" "}
					okudum, onaylıyorum.
				</span>
			</label>
			<label className="flex items-start gap-2 text-sm">
				<input
					type="checkbox"
					checked={aramaIzni}
					onChange={(e) => setAramaIzni(e.target.checked)}
					className="accent-primary mt-1 size-4 shrink-0"
				/>
				<span>{ARAMA_IZNI_METNI}</span>
			</label>
			<label className="flex items-start gap-2 text-sm">
				<input
					type="checkbox"
					checked={pazarlamaIzni}
					onChange={(e) => setPazarlamaIzni(e.target.checked)}
					className="accent-primary mt-1 size-4 shrink-0"
				/>
				<span className="text-muted-foreground">{PAZARLAMA_IZNI_METNI}</span>
			</label>
			{error && (
				<p role="alert" className="text-destructive text-sm">
					{error}
				</p>
			)}
			<Button type="submit" disabled={sending} className="w-full">
				{sending ? "Gönderiliyor..." : "Veliye gönder"}
			</Button>
		</form>
	);
}
