"use client";

import { ExternalLink, FileUp, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useTheme } from "@/components/theme/theme-provider";
import { Button } from "@/components/ui/button";

type Meta = { fileName: string | null; bytes: number; updatedAt: string };

const ADDRESS = "/api/admin/belge/marketing-overview";

const when = (iso: string) =>
	new Date(iso).toLocaleString("tr-TR", {
		timeZone: "Europe/Istanbul",
		dateStyle: "medium",
		timeStyle: "short",
	});

/**
 * The marketing report (marketing-mastermind's overview.html) in a frame, with the buttons that
 * replace or remove it. The report's address is served sandboxed (see next.config.ts), so the
 * report cannot reach the panel around it: a tick on one of its checklists arrives here as a
 * message, and this saves it.
 */
export function MarketingReport({ meta }: Readonly<{ meta: Meta | null }>) {
	const router = useRouter();
	const { theme } = useTheme();
	const input = useRef<HTMLInputElement>(null);
	const frame = useRef<HTMLIFrameElement>(null);
	// The theme the frame is loaded with, read from the page once it is on screen. The report
	// has an origin of its own, so it cannot be told about a later change: it is loaded again.
	const [frameTheme, setFrameTheme] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const [pending, startTransition] = useTransition();

	// biome-ignore lint/correctness/useExhaustiveDependencies: re-read the page's theme when it changes
	useEffect(() => {
		setFrameTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
	}, [theme]);

	useEffect(() => {
		const onMessage = (event: MessageEvent) => {
			const view = frame.current?.contentWindow;
			if (!view || event.source !== view) return;
			const { type, item, checked } = event.data ?? {};
			if (type !== "keta-isaret" || typeof item !== "string" || typeof checked !== "boolean")
				return;
			const undo = () => {
				setError("İşaret kaydedilemedi, tekrar deneyin.");
				// "*" because a sandboxed frame has no address to name; `view` is the frame itself.
				view.postMessage({ type: "keta-isaret-geri", item, checked: !checked }, "*");
			};
			fetch(ADDRESS, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ item, checked }),
			})
				.then((response) => (response.ok ? setError(null) : undo()))
				.catch(undo);
		};
		addEventListener("message", onMessage);
		return () => removeEventListener("message", onMessage);
	}, []);

	const send = async (method: "POST" | "DELETE", file?: File) => {
		setBusy(true);
		setError(null);
		try {
			const body = new FormData();
			if (file) body.set("file", file);
			const response = await fetch(ADDRESS, { method, body: file ? body : undefined });
			if (!response.ok) {
				const result = await response.json().catch(() => null);
				throw new Error(result?.error?.message ?? "İşlem başarısız oldu");
			}
			startTransition(() => router.refresh());
		} catch (e) {
			setError((e as Error).message);
		} finally {
			setBusy(false);
		}
	};

	/** Starts an upload or a removal; `send` reports its own failures. */
	const start = (method: "POST" | "DELETE", file?: File) => {
		send(method, file).catch(() => setError("İşlem başarısız oldu"));
	};

	const working = busy || pending;
	let uploadLabel = meta ? "Yeni sürüm yükle" : "overview.html yükle";
	if (working) uploadLabel = "Yükleniyor…";
	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-center gap-x-4 gap-y-2">
				<input
					ref={input}
					type="file"
					accept=".html,.htm,text/html"
					className="hidden"
					onChange={(e) => {
						const file = e.target.files?.[0];
						e.target.value = "";
						if (file) start("POST", file);
					}}
				/>
				<Button type="button" size="sm" disabled={working} onClick={() => input.current?.click()}>
					<FileUp /> {uploadLabel}
				</Button>
				{meta && (
					<>
						<Button asChild size="sm" variant="outline">
							<a href={ADDRESS} target="_blank" rel="noreferrer">
								<ExternalLink /> Tam ekran aç
							</a>
						</Button>
						<p className="text-muted-foreground text-sm">
							{meta.fileName ?? "overview.html"} · {Math.round(meta.bytes / 1024)} KB · yüklendi{" "}
							{when(meta.updatedAt)}
						</p>
						<Button
							type="button"
							size="sm"
							variant="ghost"
							disabled={working}
							className="text-destructive hover:bg-destructive/10 hover:text-destructive ml-auto"
							onClick={() =>
								confirm(
									"Rapor panelden kaldırılsın mı? Dosyanın kendisi bilgisayarınızda kalır.",
								) && start("DELETE")
							}
						>
							<Trash2 /> Kaldır
						</Button>
					</>
				)}
			</div>
			{error && (
				<p className="border-destructive/40 bg-destructive/10 text-destructive rounded-xl border px-4 py-3 text-sm font-medium">
					{error}
				</p>
			)}
			{meta ? (
				frameTheme && (
					<iframe
						ref={frame}
						key={`${meta.updatedAt}:${frameTheme}`}
						title="Pazarlama raporu"
						src={`${ADDRESS}?v=${encodeURIComponent(meta.updatedAt)}&tema=${frameTheme}`}
						className="bg-card h-[calc(100vh-15rem)] min-h-[32rem] w-full rounded-2xl border"
					/>
				)
			) : (
				<div className="bg-card space-y-2 rounded-2xl border border-dashed px-6 py-12 text-center">
					<p className="font-display text-lg font-semibold">Henüz rapor yüklenmedi</p>
					<p className="text-muted-foreground mx-auto max-w-xl text-sm">
						marketing-mastermind'ın ürettiği <code>projects/ketalearn/map/overview.html</code>{" "}
						dosyasını yükleyin. Rapor yalnızca yönetici girişiyle açılır; veritabanında tutulur,
						herkese açık depoya ya da siteye girmez.
					</p>
				</div>
			)}
		</div>
	);
}
