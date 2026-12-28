import { cn } from "@/lib/utils";

type Tone = "attention" | "positive" | "neutral";

/** The `durum` values of report requests, contact messages and question reports, as shown in the panel. */
const STATUS: Record<string, [label: string, tone: Tone]> = {
	Aranacak: ["Aranacak", "attention"],
	Arandi: ["Arandı", "neutral"],
	Ulasilamadi: ["Ulaşılamadı", "neutral"],
	Gorusme_yapildi: ["Görüşme yapıldı", "positive"],
	Paket_aldi: ["Paket aldı", "positive"],
	Uygun_degil: ["Uygun değil", "neutral"],
	Test: ["Test", "neutral"],
	Yeni: ["Yeni", "attention"],
	Yanitlandi: ["Yanıtlandı", "positive"],
	Kapatildi: ["Kapatıldı", "neutral"],
	Duzeltildi: ["Düzeltildi", "positive"],
	Hata_yok: ["Hata yok", "neutral"],
};

const TONE: Record<Tone, string> = {
	attention: "border-accent/50 bg-accent/15 text-amber-800 dark:text-accent",
	positive: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
	neutral: "bg-muted text-muted-foreground",
};

/** The status that still waits for the teacher, per content type. */
export const PENDING_STATUS: Record<string, string> = {
	"rapor-talebi": "Aranacak",
	"iletisim-mesaji": "Yeni",
	"soru-bildirimi": "Yeni",
};

export const statusLabel = (status: string) => STATUS[status]?.[0] ?? status;

export function StatusPill({ status }: Readonly<{ status: string | null }>) {
	const [label, tone] = STATUS[status ?? ""] ?? [status ?? "—", "neutral"];
	return (
		<span
			className={cn(
				"rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
				TONE[tone],
			)}
		>
			{label}
		</span>
	);
}
