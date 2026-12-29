"use client";

import { Check, RotateCcw, ThumbsUp, Trash2 } from "lucide-react";
import { useTransition } from "react";
import { deleteDocument, setQuestionReportStatus } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";

/** What can be done with a question report: close it, open it again, or delete it. */
export function QuestionReportActions({ id, status }: Readonly<{ id: number; status: string }>) {
	const [pending, startTransition] = useTransition();
	const set = (durum: string) => startTransition(() => setQuestionReportStatus(id, durum));
	return (
		<div className="flex flex-wrap items-center gap-2">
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
				onClick={() =>
					confirm("Bu bildirim silinsin mi? Geri alınamaz.") &&
					startTransition(() => deleteDocument("soru-bildirimi", id))
				}
				className="text-destructive ml-auto inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold hover:underline"
			>
				<Trash2 className="size-4" aria-hidden="true" /> Sil
			</button>
		</div>
	);
}
