/**
 * Tells the site that a page crashed in the browser. An error with a `digest` came from the
 * server, which has already reported it (src/instrumentation.ts).
 */
export function reportClientError(error: unknown) {
	const { name, message, digest } = (
		typeof error === "object" && error !== null ? error : { message: String(error) }
	) as { name?: string; message?: string; digest?: string };
	if (digest) return;
	fetch("/api/hata", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			ad: name,
			mesaj: message || "Bilinmeyen hata",
			sayfa: window.location.pathname,
		}),
		keepalive: true,
	}).catch(() => undefined);
}
