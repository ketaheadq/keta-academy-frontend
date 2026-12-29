import type { Instrumentation } from "next";

/** Next.js calls this for every error it catches on the server: pages, API routes and actions. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
	// The mail client needs Node.js.
	if (process.env.NEXT_RUNTIME !== "nodejs") return;
	const { reportError } = await import("@/server/error-report");
	// The route's pattern, never the address asked for: that can hold a report's key.
	await reportError({ source: "sunucu", error, where: `${request.method} ${context.routePath}` });
};
