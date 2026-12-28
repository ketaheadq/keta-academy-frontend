import nodemailer, { type Transporter } from "nodemailer";
import { siteUrl } from "@/server/http";

/**
 * E-mails to the team that something new waits in the panel (SMTP).
 *
 * They carry no personal data, only what kind of record it is and its panel address: the mail
 * provider may keep them abroad, and a transfer abroad needs more than the visitor's consent
 * (KVKK m. 9). Never add a name, phone number, address, message or exam result here.
 *
 * Missing settings throw a readable error; callers store it on the request so it shows in the panel.
 */

function requireEnv(...names: string[]) {
	const missing = names.filter((name) => !process.env[name]);
	if (missing.length) throw new Error(`Ortam değişkeni eksik: ${missing.join(", ")}`);
	return names.map((name) => process.env[name] as string);
}

let transporter: Transporter | null = null;

/** The admin panel page each kind of notice points at. */
const NOTICES = {
	"rapor-talebi": "Yeni rapor talebi",
	"iletisim-mesaji": "Yeni iletişim mesajı",
	"soru-bildirimi": "Yeni soru hatası bildirimi",
	user: "Yeni üye",
} as const;

/** Tells the team about record `id`. `note`: a technical remark, never anything about a person. */
export async function notifyTeam(
	kind: keyof typeof NOTICES,
	id: number,
	note?: string,
): Promise<void> {
	const [host, port, user, pass, to] = requireEnv(
		"SMTP_HOST",
		"SMTP_PORT",
		"SMTP_USER",
		"SMTP_PASS",
		"NOTIFY_EMAIL",
	);
	transporter ??= nodemailer.createTransport({
		host,
		port: Number(port),
		secure: Number(port) === 465,
		auth: { user, pass },
	});
	const lines = [
		`${NOTICES[kind]} var. Ayrıntılar yönetim panelinde:`,
		`${siteUrl()}/admin/${kind}/${id}`,
		...(note ? ["", note] : []),
	];
	await transporter.sendMail({
		from: user,
		to,
		subject: `${NOTICES[kind]} (#${id})`,
		text: lines.join("\n"),
	});
}
