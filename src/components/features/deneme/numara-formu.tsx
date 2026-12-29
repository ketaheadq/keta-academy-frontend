"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addParentNumber, DenemeApiError, GORUSME_METNI, PAZARLAMA_IZNI_METNI } from "@/lib/deneme";
import { getTrafficSource, trackDeneme } from "@/lib/deneme-tracking";

/**
 * A parent's number, for a family that wants a call about the report. The report is open without
 * it. `onLater` adds the way out ("Sonra") on the result screen.
 */
export function NumaraFormu({
	raporKey,
	denemeBaslik,
	onLater,
}: Readonly<{ raporKey: string; denemeBaslik: string; onLater?: () => void }>) {
	const [telefon, setTelefon] = useState("");
	const [raporIzni, setRaporIzni] = useState(false);
	const [pazarlamaIzni, setPazarlamaIzni] = useState(false);
	const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
	const [error, setError] = useState<string | null>(null);

	const submit = async (event: React.SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		setStatus("sending");
		setError(null);
		try {
			await addParentNumber(raporKey, {
				telefon,
				raporIzni,
				pazarlamaIzni,
				kaynak: getTrafficSource().kaynak,
			});
			trackDeneme("rapor_talebi", denemeBaslik, {
				yakinlik: "Veli",
				pazarlama_izni: pazarlamaIzni,
			});
			setStatus("sent");
		} catch (e) {
			setError(e instanceof DenemeApiError ? e.message : "Bağlantı sorunu, lütfen tekrar deneyin.");
			setStatus("idle");
		}
	};

	if (status === "sent") {
		return (
			<output className="bg-accent/15 border-primary/20 block rounded-2xl border p-5 sm:p-6">
				<CheckCircle2 className="text-primary mb-3 h-8 w-8" aria-hidden="true" />
				<p className="text-foreground">
					Teşekkürler. Çağlar Hoca velini arayıp raporu birlikte değerlendirecek.
				</p>
			</output>
		);
	}

	return (
		<form
			onSubmit={submit}
			aria-labelledby="numara-baslik"
			className="bg-card space-y-4 rounded-2xl border p-5 shadow-sm sm:p-6"
		>
			<div>
				<h2 id="numara-baslik" className="text-foreground text-xl font-bold">
					Raporu velinle birlikte değerlendirelim mi?
				</h2>
				<p id="numara-amac" className="text-muted-foreground mt-1 text-sm">
					{GORUSME_METNI}
				</p>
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
					// The student's own number, which a phone would fill in, is the wrong one here.
					autoComplete="off"
					aria-describedby="numara-amac"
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
					Numaranın bu görüşme için işlenmesine ilişkin{" "}
					<Link href="/gizlilik-politikasi" target="_blank" className="text-primary underline">
						KVKK aydınlatma metnini
					</Link>{" "}
					okudum ve anladım.
				</span>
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
			<div className="flex flex-wrap gap-3">
				<Button type="submit" disabled={status === "sending"} className="flex-1">
					{status === "sending" ? "Gönderiliyor..." : "Velim aransın"}
				</Button>
				{onLater && (
					<Button type="button" variant="outline" onClick={onLater}>
						Sonra
					</Button>
				)}
			</div>
		</form>
	);
}
