import { EPOSTA_KODU_DAKIKA } from "@/lib/account";

/**
 * The e-mail that carries a verification code, as plain text and as HTML in the site's look.
 *
 * It holds the code and nothing to click: no links, nothing loaded from elsewhere and no
 * promotion, which would make it a commercial message (6563 sayılı Kanun). The logo travels inside
 * the e-mail, so it shows without the reader allowing outside images.
 *
 * Mail apps only honour styles written on the element, and some (Outlook) only lay out tables,
 * hence the markup. There is one theme, the light one, built for what dark mode does to it:
 * Outlook recolours every background by itself, whatever the e-mail asks for. It turns white into
 * its own dark grey and keeps borders and text readable, but lifts a dark or tinted background
 * into a muddy grey-blue. So the page and the card are plain white, nothing is dark, and the
 * accents are borders rather than fills.
 */

// The site's light colours (globals.css).
const INK = "#0f172a";
const MUTED = "#5b6478";
const PRIMARY = "#2952e3";
const ACCENT = "#f5a524";
const BORDER = "#d8deea";
const WELL = "#f1f4ff";
const WELL_BORDER = "#d6defc";
const FONT =
	"'Plus Jakarta Sans','Manrope',-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

/** The logo mark (public/favicon/ketalearn.svg) at 88 px, shown at 40. */
const LOGO = {
	filename: "ketalearn.png",
	cid: "logo@ketalearn",
	contentType: "image/png",
	contentDisposition: "inline" as const,
	encoding: "base64",
	content:
		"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",
};

type Wording = {
	subject: string;
	label: string;
	title: [string, string];
	lead: string;
	/** Where the code is typed. */
	where: string;
	ignore: string;
};

const VERIFY: Wording = {
	subject: "KetaLearn e-posta doğrulama kodun",
	label: "E-POSTA DOĞRULAMA",
	title: ["E-posta adresini", "doğrula"],
	lead: "KetaLearn hesabındaki e-posta adresini doğrulamak için kodun:",
	where: "Sitede açık olan doğrulama alanına ya da Ayarlar sayfasına yaz.",
	ignore: "Bu hesabı sen açmadıysan bir şey yapmana gerek yok: kod girilmezse adres doğrulanmaz.",
};

const MOVE: Wording = {
	subject: "KetaLearn e-posta değişikliği kodun",
	label: "E-POSTA DEĞİŞİKLİĞİ",
	title: ["Yeni e-posta adresini", "onayla"],
	lead: "KetaLearn hesabını bu e-posta adresine taşımak için kodun:",
	where: "Ayarlar sayfasında açık olan doğrulama alanına yaz.",
	ignore:
		"Bu isteği sen yapmadıysan bir şey yapmana gerek yok: kod girilmezse hesap bu adrese taşınmaz.",
};

const RESET: Wording = {
	subject: "KetaLearn şifre yenileme kodun",
	label: "ŞİFRE YENİLEME",
	title: ["Şifreni", "yenile"],
	lead: "KetaLearn hesabına yeni bir şifre belirlemek için kodun:",
	where: "Sitede açık olan şifre yenileme sayfasına yaz.",
	ignore: "Bu isteği sen yapmadıysan bir şey yapmana gerek yok: kod girilmezse şifren değişmez.",
};

/** What a code does: verify the account's address, move the account to it, or set a new password. */
export type CodeUse = "verify" | "move" | "reset";
const WORDINGS: Record<CodeUse, Wording> = { verify: VERIFY, move: MOVE, reset: RESET };

const valid = (wording: Wording) => `Kod ${EPOSTA_KODU_DAKIKA} dakika geçerli. ${wording.where}`;

function html(code: string, wording: Wording) {
	const text = `margin:0;font-family:${FONT};`;
	return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${wording.subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#ffffff;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">Kodun ${code}. ${EPOSTA_KODU_DAKIKA} dakika geçerli.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="480" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:480px;">
<tr><td style="background-color:#ffffff;border:1px solid ${BORDER};border-top:5px solid ${PRIMARY};border-radius:20px;padding:28px 28px 26px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="40" height="40" valign="middle"><img src="cid:${LOGO.cid}" width="40" height="40" alt="" style="display:block;border:0;width:40px;height:40px;"></td>
<td style="padding-left:10px;${text}font-size:20px;line-height:40px;font-weight:800;letter-spacing:-0.02em;color:${INK};">KetaLearn</td>
</tr></table>
<p style="${text}margin-top:30px;font-size:12px;line-height:1;font-weight:800;letter-spacing:0.14em;color:${PRIMARY};">${wording.label}</p>
<h1 style="${text}margin-top:10px;font-size:28px;line-height:1.15;font-weight:800;letter-spacing:-0.03em;color:${INK};">${wording.title[0]} <span style="color:${PRIMARY};">${wording.title[1]}</span></h1>
<p style="${text}margin-top:12px;font-size:16px;line-height:1.55;color:${MUTED};">${wording.lead}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:22px;"><tr>
<td align="center" style="background-color:${WELL};border:1px solid ${WELL_BORDER};border-radius:16px;padding:26px 8px 20px;">
<div style="${text}padding-left:10px;font-size:40px;line-height:1;font-weight:800;letter-spacing:10px;color:${INK};">${code}</div>
<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:16px auto 0;"><tr><td width="56" height="0" style="border-top:4px solid ${ACCENT};font-size:0;line-height:0;">&nbsp;</td></tr></table>
</td>
</tr></table>
<p style="${text}margin-top:24px;font-size:14px;line-height:1.6;color:${INK};">${valid(wording)}</p>
<p style="${text}margin-top:20px;padding-top:18px;border-top:1px solid ${BORDER};font-size:13px;line-height:1.6;color:${MUTED};">${wording.ignore}</p>
</td></tr>
<tr><td align="center" style="padding:18px 12px 0;${text}font-size:12px;line-height:1.6;color:${MUTED};">Bu e-posta, KetaLearn hesabındaki bir işlem için gönderildi.</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

export function codeEmail(code: string, use: CodeUse) {
	const wording = WORDINGS[use];
	return {
		subject: wording.subject,
		text: [
			"Merhaba,",
			"",
			wording.lead,
			"",
			code,
			"",
			valid(wording),
			"",
			wording.ignore,
			"",
			"KetaLearn",
		].join("\n"),
		html: html(code, wording),
		attachments: [LOGO],
	};
}
