"use client";

import { CheckCircle2, Flag } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
	DenemeApiError,
	type DenemeDetail,
	HATA_ACIKLAMA_SINIRI,
	HATA_NEDENLERI,
	type HataNedeni,
	reportQuestion,
} from "@/lib/deneme";
import { trackDeneme } from "@/lib/deneme-tracking";
import { cn } from "@/lib/utils";

/**
 * "Bu soruda hata var": a short form that opens in place. During the exam it is about the
 * question on screen (`soruNo`); on the result screen the student picks the question.
 */
export function HataBildir({
	deneme,
	soruNo,
	className,
}: Readonly<{ deneme: DenemeDetail; soruNo?: number; className?: string }>) {
	const id = useId();
	const [open, setOpen] = useState(false);
	const [secilen, setSecilen] = useState(soruNo ? String(soruNo) : "");
	const [neden, setNeden] = useState<HataNedeni | "">("");
	const [aciklama, setAciklama] = useState("");
	const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
	const [error, setError] = useState<string | null>(null);

	const submit = async (event: React.SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!neden) return;
		setStatus("sending");
		setError(null);
		try {
			await reportQuestion(deneme.slug, { soruNo: Number(secilen), neden, aciklama });
			trackDeneme("soru_hata_bildirimi", deneme.baslik, { soru: Number(secilen), neden });
			setStatus("sent");
		} catch (e) {
			setError(e instanceof DenemeApiError ? e.message : "Bağlantı sorunu, lütfen tekrar dene.");
			setStatus("idle");
		}
	};

	if (status === "sent")
		return (
			<output className={cn("text-foreground flex items-start gap-2 text-sm", className)}>
				<CheckCircle2 className="text-primary mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
				Teşekkürler, {secilen}. soru için bildirimin ulaştı. Hata varsa soruyu düzeltip deneme
				sayfasına tarihiyle not düşeceğiz.
			</output>
		);

	return (
		<div className={className}>
			<button
				type="button"
				aria-expanded={open}
				aria-controls={`${id}-form`}
				onClick={() => setOpen(!open)}
				className="text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center gap-1.5 text-sm underline underline-offset-4"
			>
				<Flag className="h-4 w-4" aria-hidden="true" />
				{soruNo ? "Bu soruda hata var" : "Bir soruda hata mı var?"}
			</button>
			{open && (
				<form
					id={`${id}-form`}
					onSubmit={submit}
					className="bg-secondary/50 mt-2 space-y-4 rounded-xl border p-4 text-left"
				>
					{!soruNo && (
						<div>
							<label htmlFor={`${id}-soru`} className="mb-1 block text-sm font-medium">
								Hangi soru?
							</label>
							<select
								id={`${id}-soru`}
								required
								value={secilen}
								onChange={(e) => setSecilen(e.target.value)}
								className="border-input bg-card h-11 w-full rounded-xl border px-3 text-sm sm:w-48"
							>
								<option value="">Seç</option>
								{deneme.sorular.map((soru) => (
									<option key={soru.no} value={soru.no}>
										{soru.no}. soru
									</option>
								))}
							</select>
						</div>
					)}
					<fieldset>
						<legend className="mb-1 text-sm font-medium">Hata ne?</legend>
						{HATA_NEDENLERI.map((n) => (
							<label key={n.value} className="flex min-h-10 items-center gap-2 text-sm">
								<input
									type="radio"
									name={`${id}-neden`}
									required
									value={n.value}
									checked={neden === n.value}
									onChange={() => setNeden(n.value)}
									className="accent-primary h-4 w-4"
								/>
								{n.label}
							</label>
						))}
					</fieldset>
					<div>
						<label htmlFor={`${id}-aciklama`} className="mb-1 block text-sm font-medium">
							Kısaca anlat (isteğe bağlı)
						</label>
						<Textarea
							id={`${id}-aciklama`}
							value={aciklama}
							maxLength={HATA_ACIKLAMA_SINIRI}
							onChange={(e) => setAciklama(e.target.value)}
							aria-describedby={`${id}-not`}
							className="min-h-20"
						/>
						<p id={`${id}-not`} className="text-muted-foreground mt-1 text-xs">
							Adını ya da telefonunu yazma; bildirimin isimsiz ulaşır.
						</p>
					</div>
					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
					<Button type="submit" disabled={status === "sending"}>
						{status === "sending" ? "Gönderiliyor..." : "Bildir"}
					</Button>
				</form>
			)}
		</div>
	);
}
