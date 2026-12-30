import { EPOSTA_KODU_DAKIKA } from "@/lib/account";

/**
 * The e-mail that carries a verification code, as plain text and as HTML in the site's look.
 *
 * It holds the code and nothing to click: no links, no images from elsewhere and no promotion,
 * which would make it a commercial message (6563 sayılı Kanun).
 *
 * Mail apps only honour styles written on the element, and some (Outlook) only lay out tables,
 * hence the markup. The element styles are the light theme. A mail app in dark mode that is left
 * alone recolours it on its own and turns it muddy, so the style block gives the site's dark theme
 * to those that can be told: `prefers-color-scheme` (Apple Mail) and the `data-ogsc`/`data-ogsb`
 * marks Outlook puts on what it recoloured. The light theme has no dark areas, so an app that
 * inverts everything regardless (Gmail) still gets a plain dark card.
 */

// The site's colours (globals.css): light on the elements, dark in the style block.
const LIGHT = {
	page: "#f3f5fb",
	card: "#ffffff",
	border: "#d8deea",
	ink: "#0f172a",
	muted: "#5b6478",
	primary: "#2952e3",
	well: "#f1f4ff",
	wellBorder: "#d6defc",
};
const DARK = {
	page: "#0b1120",
	card: "#111a2e",
	border: "#2b3955",
	ink: "#e2e8f0",
	muted: "#94a3b8",
	primary: "#8fa8ff",
	well: "#16213a",
	wellBorder: "#3b4b6e",
};
const ACCENT = "#f5a524";
const FONT =
	"'Plus Jakarta Sans','Manrope',-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

type Wording = {
	subject: string;
	label: string;
	title: [string, string];
	lead: string;
	ignore: string;
};

const VERIFY: Wording = {
	subject: "KetaLearn e-posta doğrulama kodun",
	label: "E-POSTA DOĞRULAMA",
	title: ["E-posta adresini", "doğrula"],
	lead: "KetaLearn hesabındaki e-posta adresini doğrulamak için kodun:",
	ignore: "Bu hesabı sen açmadıysan bir şey yapmana gerek yok: kod girilmezse adres doğrulanmaz.",
};

const MOVE: Wording = {
	subject: "KetaLearn e-posta değişikliği kodun",
	label: "E-POSTA DEĞİŞİKLİĞİ",
	title: ["Yeni e-posta adresini", "onayla"],
	lead: "KetaLearn hesabını bu e-posta adresine taşımak için kodun:",
	ignore:
		"Bu isteği sen yapmadıysan bir şey yapmana gerek yok: kod girilmezse hesap bu adrese taşınmaz.",
};

const valid = `Kod ${EPOSTA_KODU_DAKIKA} dakika geçerli. Sitede açık olan doğrulama alanına ya da Ayarlar sayfasına yaz.`;

/** The dark theme, for the mail apps that say they are in dark mode. */
function darkRules() {
	// [class, property, colour]; the card's top edge comes after its other edges to keep its colour.
	const rules: [string, string, string][] = [
		["kl-page", "background-color", DARK.page],
		["kl-card", "background-color", DARK.card],
		["kl-card", "border-color", DARK.border],
		["kl-card", "border-top-color", DARK.primary],
		["kl-well", "background-color", DARK.well],
		["kl-well", "border-color", DARK.wellBorder],
		["kl-line", "border-color", DARK.border],
		["kl-ink", "color", DARK.ink],
		["kl-muted", "color", DARK.muted],
		["kl-blue", "color", DARK.primary],
	];
	const media = rules.map(([name, property, color]) => `.${name}{${property}:${color}!important}`);
	const outlook = rules.map(
		([name, property, color]) =>
			`[data-${property === "color" ? "ogsc" : "ogsb"}] .${name}{${property}:${color}!important}`,
	);
	return `:root{color-scheme:light dark;supported-color-schemes:light dark}@media (prefers-color-scheme:dark){${media.join("")}}${outlook.join("")}`;
}

function html(code: string, wording: Wording) {
	const text = `margin:0;font-family:${FONT};`;
	return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${wording.subject}</title>
<style>${darkRules()}</style>
</head>
<body class="kl-page" style="margin:0;padding:0;background-color:${LIGHT.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">Kodun ${code}. ${EPOSTA_KODU_DAKIKA} dakika geçerli.</div>
<table role="presentation" class="kl-page" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${LIGHT.page};">
<tr><td align="center" style="padding:36px 16px;">
<table role="presentation" width="480" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:480px;">
<tr><td class="kl-card" style="background-color:${LIGHT.card};border:1px solid ${LIGHT.border};border-top:5px solid ${LIGHT.primary};border-radius:20px;padding:28px 28px 26px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="38" height="38" align="center" valign="middle" style="background-color:${LIGHT.primary};border-radius:11px;${text}font-size:21px;line-height:38px;font-weight:800;color:#ffffff;">K</td>
<td class="kl-ink" style="padding-left:10px;${text}font-size:20px;line-height:38px;font-weight:800;letter-spacing:-0.02em;color:${LIGHT.ink};">KetaLearn</td>
</tr></table>
<p class="kl-blue" style="${text}margin-top:30px;font-size:12px;line-height:1;font-weight:800;letter-spacing:0.14em;color:${LIGHT.primary};">${wording.label}</p>
<h1 class="kl-ink" style="${text}margin-top:10px;font-size:28px;line-height:1.15;font-weight:800;letter-spacing:-0.03em;color:${LIGHT.ink};">${wording.title[0]} <span class="kl-blue" style="color:${LIGHT.primary};">${wording.title[1]}</span></h1>
<p class="kl-muted" style="${text}margin-top:12px;font-size:16px;line-height:1.55;color:${LIGHT.muted};">${wording.lead}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:22px;"><tr>
<td class="kl-well" align="center" style="background-color:${LIGHT.well};border:1px solid ${LIGHT.wellBorder};border-radius:16px;padding:26px 8px 20px;">
<div class="kl-ink" style="${text}padding-left:10px;font-size:40px;line-height:1;font-weight:800;letter-spacing:10px;color:${LIGHT.ink};">${code}</div>
<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:16px auto 0;"><tr><td width="56" height="4" style="background-color:${ACCENT};border-radius:4px;font-size:0;line-height:0;">&nbsp;</td></tr></table>
</td>
</tr></table>
<p class="kl-ink" style="${text}margin-top:24px;font-size:14px;line-height:1.6;color:${LIGHT.ink};">${valid}</p>
<p class="kl-muted kl-line" style="${text}margin-top:20px;padding-top:18px;border-top:1px solid ${LIGHT.border};font-size:13px;line-height:1.6;color:${LIGHT.muted};">${wording.ignore}</p>
</td></tr>
<tr><td class="kl-muted" align="center" style="padding:18px 12px 0;${text}font-size:12px;line-height:1.6;color:${LIGHT.muted};">Bu e-posta, KetaLearn hesabındaki bir işlem için gönderildi.</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

/** `moving`: the code moves the account to this address, rather than verifying its own. */
export function codeEmail(code: string, moving: boolean) {
	const wording = moving ? MOVE : VERIFY;
	return {
		subject: wording.subject,
		text: [
			"Merhaba,",
			"",
			wording.lead,
			"",
			code,
			"",
			valid,
			"",
			wording.ignore,
			"",
			"KetaLearn",
		].join("\n"),
		html: html(code, wording),
	};
}
