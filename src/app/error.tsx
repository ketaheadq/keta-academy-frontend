"use client";

import { AlertTriangle, Home, RotateCw } from "lucide-react";
import { m } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { reportClientError } from "@/lib/report-client-error";
import { reloadOnceForStaleBuild } from "@/lib/stale-build";

export default function ErrorPage({
	error,
	reset,
}: Readonly<{
	error: Error & { digest?: string };
	reset: () => void;
}>) {
	const router = useRouter();

	useEffect(() => {
		// A page opened before the last deploy: loading it again is the fix (lib/stale-build.ts).
		if (reloadOnceForStaleBuild(error)) return;
		console.error(error);
		reportClientError(error);
	}, [error]);

	// reset() alone only re-renders on the client; a page whose server render failed (e.g. the database
	// was restarting) must be fetched from the server again.
	const retry = () =>
		startTransition(() => {
			router.refresh();
			reset();
		});

	return (
		<m.div
			className="flex min-h-[80vh] items-center justify-center p-4"
			initial={{ opacity: 0, y: 16 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: DURATION.slow, ease: EASE_OUT }}
		>
			<Card className="border-destructive/20 shadow-destructive/5 w-full max-w-md shadow-lg">
				<CardHeader className="items-center text-center">
					<BrandMark className="mb-2" />
					<p className="eyebrow">Sistem / Geçici kesinti</p>
					<m.div
						className="bg-destructive/10 mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"
						initial={{ scale: 0.7, opacity: 0 }}
						animate={{ scale: 1, opacity: 1 }}
						transition={{ type: "spring", stiffness: 380, damping: 18, delay: 0.1 }}
					>
						<AlertTriangle className="text-destructive h-8 w-8" />
					</m.div>
					<CardTitle className="text-foreground text-2xl font-semibold tracking-[-0.04em]">
						Bir şeyler yanlış gitti!
					</CardTitle>
				</CardHeader>
				<CardContent className="text-muted-foreground text-center">
					<p>
						Beklenmedik bir hata oluştu. Sorunu çözmek için çalışıyoruz. Lütfen sayfayı yenilemeyi
						veya ana sayfaya dönmeyi deneyin.
					</p>
					{process.env.NODE_ENV === "development" && (
						<div className="bg-muted text-destructive mt-4 rounded-md p-4 text-left font-mono text-xs">
							{error.message || "Bilinmeyen hata"}
						</div>
					)}
				</CardContent>
				<CardFooter className="flex flex-col gap-3 sm:flex-row sm:justify-center">
					<Button
						onClick={retry}
						className="group w-full gap-2 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 sm:w-auto"
						variant="default"
					>
						<RotateCw className="h-4 w-4 transition-transform duration-500 ease-out group-hover:rotate-180" />
						Tekrar Dene
					</Button>
					<Button
						asChild
						variant="outline"
						className="w-full gap-2 transition-transform duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 sm:w-auto"
					>
						<Link href="/">
							<Home className="h-4 w-4" />
							Ana Sayfa
						</Link>
					</Button>
				</CardFooter>
			</Card>
		</m.div>
	);
}
