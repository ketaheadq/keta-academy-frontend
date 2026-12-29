import type { NextRequest } from "next/server";
import { GET as reportPdf } from "@/app/api/raporlar/[key]/pdf/route";
import { getRaporOzeti } from "@/lib/deneme-server";
import { SITE_ORIGIN } from "@/lib/seo";

/**
 * The report link (`/rapor/<key>`, shown when the exam ends) opens the PDF report straight away.
 * The PDF is built on each request by the report API route; this page adds friendly messages.
 */

export const dynamic = "force-dynamic";

/**
 * Apps that fetch a shared link to draw its preview. A PDF has no preview, so they get a small
 * page with share tags instead, which also keeps their visit out of the report's open count.
 * WhatsApp's own name must come first: its in-app browser would name it later in the line.
 */
const PREVIEW_BOTS =
	/(?:^WhatsApp\/)|facebookexternalhit|Facebot|Twitterbot|TelegramBot|Slackbot|Discordbot|LinkedInBot|SkypeUriPreview|Viber/i;

export async function GET(request: NextRequest, { params }: { params: Promise<{ key: string }> }) {
	const { key } = await params;
	const onizleme = request.nextUrl.searchParams.get("onizleme") === "1";
	// `?pdf=1`: the preview page's own link, for a person whose browser looks like one of them.
	const pdf = request.nextUrl.searchParams.get("pdf") === "1";
	if (!pdf && PREVIEW_BOTS.test(request.headers.get("user-agent") ?? "")) return preview(key);
	let response: Response;
	try {
		response = await reportPdf(
			new Request(
				new URL(
					`/api/raporlar/${encodeURIComponent(key)}/pdf${onizleme ? "?onizleme=1" : ""}`,
					request.url,
				),
			),
			{ params: Promise.resolve({ key }) },
		);
	} catch {
		return message(502, "Rapor şu an açılamadı", "Birkaç dakika sonra linki tekrar açın.");
	}

	if (response.ok && response.body) {
		const headers = new Headers({
			"Content-Type": "application/pdf",
			"Cache-Control": "private, no-store",
			"X-Robots-Tag": "noindex, nofollow",
		});
		const disposition = response.headers.get("content-disposition");
		if (disposition) headers.set("Content-Disposition", disposition);
		return new Response(response.body, { status: 200, headers });
	}
	if (response.status === 404)
		return message(
			404,
			"Rapor bulunamadı",
			"Linki eksiksiz açtığınızdan emin olun. Raporlar bir süre sonra silinir.",
		);
	if (response.status === 409)
		return message(
			409,
			"Raporunuz hazırlanıyor",
			"Birkaç dakika sonra bu linki tekrar açın. Bu sayfa kendini yeniler.",
			60,
		);
	return message(502, "Rapor şu an açılamadı", "Birkaç dakika sonra linki tekrar açın.");
}

const escapeHtml = (text: string) =>
	text.replace(
		/[&<>"]/g,
		(c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c,
	);

/**
 * What a shared report link shows in a chat: the exam, the site and where to solve it. Never the
 * student's name or score, since a link can be passed on to a group.
 */
async function preview(key: string) {
	const rapor = await getRaporOzeti(key).catch(() => null);
	const title = escapeHtml(
		rapor ? `${rapor.denemeBaslik}: deneme raporu` : "KetaLearn deneme raporu",
	);
	const description = `Konu konu sonuç ve çözümler. Bu denemeyi KetaLearn'de ücretsiz çözün: ${SITE_ORIGIN.replace(/^https?:\/\//, "")}/deneme-sinavlari`;
	const url = `${SITE_ORIGIN}/rapor/${encodeURIComponent(key)}`;
	const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${title} | KetaLearn</title>
<meta name="description" content="${escapeHtml(description)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="tr_TR">
<meta property="og:site_name" content="KetaLearn">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${escapeHtml(url)}">
<meta property="og:image" content="${SITE_ORIGIN}/opengraph-image">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
</head>
<body><p><a href="${escapeHtml(url)}?pdf=1">Raporu aç (PDF)</a></p></body>
</html>`;
	return new Response(html, {
		headers: {
			"Content-Type": "text/html; charset=utf-8",
			"Cache-Control": "private, no-store",
			"X-Robots-Tag": "noindex, nofollow",
		},
	});
}

/** Small standalone page for the cases where there's no PDF to show. */
function message(status: number, title: string, text: string, refreshSeconds?: number) {
	const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
${refreshSeconds ? `<meta http-equiv="refresh" content="${refreshSeconds}">` : ""}
<title>${escapeHtml(title)} | KetaLearn</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f1f5f9;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#0f172a}
main{max-width:28rem;margin:1rem;padding:2rem;background:#fff;border:1px solid #e2e8f0;border-radius:1rem;text-align:center}
h1{margin:0 0 .5rem;font-size:1.5rem}p{margin:0;color:#64748b;line-height:1.5}
a{display:inline-block;margin-top:1.25rem;padding:.6rem 1.1rem;border-radius:.5rem;background:#0f172a;color:#fff;text-decoration:none;font-weight:600}
</style>
</head>
<body><main><h1>${escapeHtml(title)}</h1><p>${escapeHtml(text)}</p><a href="/deneme-sinavlari">Deneme sınavlarına git</a></main></body>
</html>`;
	return new Response(html, {
		status,
		headers: {
			"Content-Type": "text/html; charset=utf-8",
			"Cache-Control": "no-store",
			"X-Robots-Tag": "noindex, nofollow",
		},
	});
}
