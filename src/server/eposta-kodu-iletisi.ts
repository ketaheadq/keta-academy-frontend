import { EPOSTA_KODU_DAKIKA } from "@/lib/account";

/**
 * The e-mail that carries a verification code, as plain text and as HTML in the site's look.
 *
 * It holds the code and nothing to click: no links, no images from elsewhere and no promotion,
 * which would make it a commercial message (6563 sayılı Kanun). Mail apps only honour styles
 * written on the element, and some (Outlook) only lay out tables, hence the markup below.
 */

// The site's colours (globals.css).
const INK = "#0f172a";
const PRIMARY = "#2952e3";
const ACCENT = "#f5a524";
const PAGE = "#f7f8fc";
const SOFT = "#eef1f7";
const BORDER = "#d8deea";
const MUTED = "#5b6478";
const FONT =
	"'Plus Jakarta Sans','Manrope',-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

type Wording = { subject: string; title: [string, string]; lead: string; ignore: string };

const VERIFY: Wording = {
	subject: "KetaLearn e-posta doğrulama kodun",
	title: ["E-posta adresini", "doğrula"],
	lead: "KetaLearn hesabındaki e-posta adresini doğrulamak için kodun:",
	ignore: "Bu hesabı sen açmadıysan bir şey yapmana gerek yok: kod girilmezse adres doğrulanmaz.",
};

const MOVE: Wording = {
	subject: "KetaLearn e-posta değişikliği kodun",
	title: ["Yeni e-posta adresini", "onayla"],
	lead: "KetaLearn hesabını bu e-posta adresine taşımak için kodun:",
	ignore:
		"Bu isteği sen yapmadıysan bir şey yapmana gerek yok: kod girilmezse hesap bu adrese taşınmaz.",
};

const valid = `Kod ${EPOSTA_KODU_DAKIKA} dakika geçerli. Sitede açık olan doğrulama alanına ya da Ayarlar sayfasına yaz.`;

function html(code: string, wording: Wording) {
	const text = `margin:0;font-family:${FONT};`;
	return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${wording.subject}</title>
</head>
<body style="margin:0;padding:0;background:${PAGE};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${PAGE};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="480" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:480px;">
<tr><td style="background:${INK};border-radius:20px 20px 0 0;padding:22px 28px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="36" height="36" align="center" valign="middle" style="background:${PRIMARY};border-radius:10px;${text}font-size:20px;line-height:36px;font-weight:800;color:#ffffff;">K</td>
<td style="padding-left:10px;${text}font-size:20px;line-height:36px;font-weight:800;letter-spacing:-0.02em;color:#ffffff;">KetaLearn</td>
</tr></table>
</td></tr>
<tr><td style="background:#ffffff;border:1px solid ${BORDER};border-top:0;border-radius:0 0 20px 20px;padding:30px 28px 28px;">
<h1 style="${text}font-size:26px;line-height:1.2;font-weight:800;letter-spacing:-0.03em;color:${INK};">${wording.title[0]} <span style="color:${PRIMARY};">${wording.title[1]}</span></h1>
<p style="${text}margin-top:12px;font-size:16px;line-height:1.55;color:${MUTED};">${wording.lead}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:22px;"><tr>
<td align="center" style="background:${SOFT};border-radius:14px;border-bottom:4px solid ${ACCENT};padding:22px 12px 18px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:36px;line-height:1;font-weight:700;letter-spacing:8px;color:${INK};">${code}</td>
</tr></table>
<p style="${text}margin-top:22px;font-size:14px;line-height:1.6;color:${INK};">${valid}</p>
<p style="${text}margin-top:18px;padding-top:18px;border-top:1px solid ${BORDER};font-size:13px;line-height:1.6;color:${MUTED};">${wording.ignore}</p>
</td></tr>
<tr><td align="center" style="padding:18px 12px 0;${text}font-size:12px;line-height:1.6;color:${MUTED};">Bu e-posta, KetaLearn hesabındaki bir işlem için gönderildi.</td></tr>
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
