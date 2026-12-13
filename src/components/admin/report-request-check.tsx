"use client";

import { useOptimistic, useTransition } from "react";
import { setReportRequestStatus } from "@/app/admin/actions";

/**
 * The tick next to a report request. Ticking a waiting request marks it "Arandı" (called);
 * "Test" marks it "Uygun değil" so trial entries leave the waiting list without counting as a
 * call. Unticking puts it back. Requests further along (a meeting, a sale) show no tick.
 */
export function ReportRequestCheck({
	id,
	status,
}: Readonly<{ id: number; status: string | null }>) {
	const [current, setCurrent] = useOptimistic(status);
	const [pending, startTransition] = useTransition();
	if (current !== "Aranacak" && current !== "Arandi" && current !== "Uygun_degil") {
		return <span className="block size-5 shrink-0" aria-hidden="true" />;
	}
	const set = (next: "Aranacak" | "Arandi" | "Uygun_degil") =>
		startTransition(async () => {
			setCurrent(next);
			await setReportRequestStatus(id, next);
		});
	const waiting = current === "Aranacak";
	return (
		<span className="flex shrink-0 items-center gap-2">
			<input
				type="checkbox"
				checked={!waiting}
				aria-label={waiting ? "Arandı olarak işaretle" : "Yeniden aranacak yap"}
				title={waiting ? "Arandı olarak işaretle" : "İşareti kaldır (yeniden aranacak)"}
				disabled={pending}
				onChange={() => set(waiting ? "Arandi" : "Aranacak")}
				className="accent-primary m-0 block size-5 cursor-pointer disabled:opacity-60"
			/>
			{waiting && (
				<button
					type="button"
					title="Test kaydı: bekleyenlerden çıkar (Uygun değil / test)"
					disabled={pending}
					onClick={() => set("Uygun_degil")}
					className="text-muted-foreground hover:border-primary hover:text-foreground rounded-md border px-1.5 py-0.5 text-xs font-medium transition-colors disabled:opacity-60"
				>
					Test
				</button>
			)}
		</span>
	);
}
