"use client";

import { useEffect } from "react";
import { reportClientError } from "@/lib/report-client-error";
import { reloadOnceForStaleBuild } from "@/lib/stale-build";

const STYLE = `
	body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
		padding: 24px; box-sizing: border-box; background: #f6f8ff; color: #0f1b3d;
		font-family: system-ui, -apple-system, "Segoe UI", sans-serif; text-align: center; }
	main { max-width: 420px; }
	svg { display: block; margin: 0 auto; }
	h1 { margin: 20px 0 12px; font-size: 26px; font-weight: 700; }
	p { margin: 0 0 24px; line-height: 1.6; }
	.actions { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; }
	.actions > * { font: inherit; font-weight: 600; padding: 12px 22px; border-radius: 999px;
		border: 1px solid #2952e3; background: transparent; color: inherit; text-decoration: none;
		cursor: pointer; }
	.actions > button { background: #2952e3; color: #fff; }
	@media (prefers-color-scheme: dark) { body { background: #0d1430; color: #eef2ff; } }
`;

/**
 * Shown when the root layout itself fails, which error.tsx cannot catch. It replaces the whole
 * document, so it brings its own styles and depends on nothing that may be broken.
 */
export default function GlobalError({
	error,
	retry,
}: Readonly<{ error: unknown; retry: () => void }>) {
	useEffect(() => {
		// A page opened before the last deploy: loading it again is the fix (lib/stale-build.ts).
		if (reloadOnceForStaleBuild(error)) return;
		console.error(error);
		reportClientError(error);
	}, [error]);

	return (
		<html lang="tr">
			<body>
				<title>Bir şeyler yanlış gitti | KetaLearn</title>
				<style>{STYLE}</style>
				<main>
					<svg width="56" height="56" viewBox="0 0 40 40" fill="none" aria-hidden="true">
						<rect width="40" height="40" rx="11" fill="#2952E3" />
						<path d="M11 9H17V18L25 9H32L23 19L33 31H26L17 22V31H11V9Z" fill="#FFFFFF" />
						<circle cx="31.5" cy="8.5" r="3.5" fill="#F5A524" />
					</svg>
					<h1>Bir şeyler yanlış gitti</h1>
					<p>Sayfa açılamadı. Yeniden denemek çoğu zaman yeterli olur.</p>
					<div className="actions">
						<button type="button" onClick={() => retry()}>
							Tekrar dene
						</button>
						{/* A full page load on purpose: the app's own navigation may be what broke. */}
						<a href="/">Ana sayfa</a>
					</div>
				</main>
			</body>
		</html>
	);
}
