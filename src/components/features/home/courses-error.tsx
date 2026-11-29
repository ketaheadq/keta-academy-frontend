"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function CoursesError() {
	const router = useRouter();

	return (
		<div className="bg-card flex flex-col items-center rounded-2xl border px-6 py-12 text-center">
			<span className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-2xl">
				<AlertCircle className="size-5" aria-hidden="true" />
			</span>
			<h2 className="mt-5 text-2xl font-semibold tracking-[-0.04em]">
				Dersler şu anda yüklenemiyor.
			</h2>
			<p className="text-muted-foreground mt-2 max-w-md leading-relaxed">
				Bağlantı geçici olarak kesildi. Birkaç saniye sonra yeniden deneyebilirsin.
			</p>
			<Button onClick={() => router.refresh()} className="mt-6">
				<RefreshCw className="size-4" /> Yeniden dene
			</Button>
		</div>
	);
}
