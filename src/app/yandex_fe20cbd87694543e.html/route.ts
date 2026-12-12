/**
 * Yandex Webmaster's HTML-file verification, byte for byte as Yandex issued it. Served from a
 * route rather than public/ so linters do not ask for a doctype, lang and title Yandex never
 * expects. The same code is also in the root layout's <meta name="yandex-verification">.
 */
const BODY = `<html>
    <head>
        <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
    </head>
    <body>Verification: fe20cbd87694543e</body>
</html>
`;

export function GET() {
	return new Response(BODY, {
		headers: { "Content-Type": "text/html; charset=UTF-8", "X-Robots-Tag": "noindex" },
	});
}
