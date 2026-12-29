"use client";

import { Check, RotateCcw, ThumbsUp, Trash2 } from "lucide-react";
import { useTransition } from "react";
import { deleteDocument, setQuestionReportStatus } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";

/**
 * What can be done with a question report: close it, open it again, or delete it.
 * `cardTitle`: shown on a card of the board, which stays open after a deletion.
 */
export function QuestionReportActions({
	id,
	status,
	cardTitle,
}: Readonly<{ id: number; status: string; cardTitle?: string }>) {
	const [pending, startTransition] = useTransition();
	const set = (durum: string) => startTransition(() => setQuestionReportStatus(id, durum));
	const what = cardTitle ? `"${cardTitle}" bildirimi` : "Bu bildirim";
	return (
		<div className="flex flex-wrap items-center gap-1.5">
			{status === "Yeni" ? (
				<>
					<Button size="sm" disabled={pending} onClick={() => set("Duzeltildi")}>
						<Check /> Düzeltildi
					</Button>
					<Button size="sm" variant="outline" disabled={pending} onClick={() => set("Hata_yok")}>
						<ThumbsUp /> Hata yok
					</Button>
				</>
			) : (
				<Button size="sm" variant="outline" disabled={pending} onClick={() => set("Yeni")}>
					<RotateCcw /> Yeniden aç
				</Button>
			)}
			<button
				type="button"
				disabled={pending}
				title="Sil"
				onClick={() =>
					confirm(`${what} silinsin mi? Bu işlem geri alınamaz.`) &&
					startTransition(() => deleteDocument("soru-bildirimi", id, Boolean(cardTitle)))
				}
				className="text-destructive ml-auto inline-flex min-h-11 min-w-6 items-center justify-end gap-1.5 text-sm font-semibold hover:underline"
			>
				<Trash2 className="size-4" aria-hidden="true" />
				<span className={cardTitle ? "sr-only" : undefined}>Sil</span>
			</button>
		</div>
	);
}
