"use client";

import { useOptimistic, useTransition } from "react";
import { setReportRequestStatus } from "@/app/admin/actions";

/**
 * The tick next to a report request. Ticking a waiting request marks it "Arandı" (called);
 * "Test" marks it as a trial entry, which leaves the waiting list and the marketing funnel.
 * Unticking puts it back. Other requests show no tick: those further along (a meeting, a
 * sale), and "Uygun değil", which the system sets when the number must not be called.
 */
export function ReportRequestCheck({
	id,
	status,
}: Readonly<{ id: number; status: string | null }>) {
	const [current, setCurrent] = useOptimistic(status);
	const [pending, startTransition] = useTransition();
	if (current !== "Aranacak" && current !== "Arandi" && current !== "Test") {
		return <span className="block size-5 shrink-0" aria-hidden="true" />;
	}
	const set = (next: "Aranacak" | "Arandi" | "Test") =>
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
					title="Test kaydı: bekleyenlerden ve pazarlama hunisinden çıkar"
					disabled={pending}
					onClick={() => set("Test")}
					className="text-muted-foreground hover:border-primary hover:text-foreground rounded-md border px-1.5 py-0.5 text-xs font-medium transition-colors disabled:opacity-60"
				>
					Test
				</button>
			)}
		</span>
	);
}
