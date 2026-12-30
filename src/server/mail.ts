import nodemailer, { type Transporter } from "nodemailer";
import type Mail from "nodemailer/lib/mailer";

/**
 * The site's two kinds of e-mail, each through its own SMTP account.
 *
 * To the team (SMTP_*, NOTIFY_EMAIL): it must carry no personal data, because the mail provider
 * may keep it abroad, and a transfer abroad needs more than the visitor's consent (KVKK m. 9).
 *
 * To a member (UYE_SMTP_*, UYE_MAIL_FROM): only what the member asked for, such as the code that
 * verifies their address (server/eposta-kodu-iletisi.ts). No links, and no promotion, which would
 * make it a commercial message (6563 sayılı Kanun).
 *
 * Missing settings throw a readable error.
 */

function requireEnv(...names: string[]) {
	const missing = names.filter((name) => !process.env[name]);
	if (missing.length) throw new Error(`Ortam değişkeni eksik: ${missing.join(", ")}`);
	return names.map((name) => process.env[name] as string);
}

let transporter: Transporter | null = null;

export async function mailTeam(subject: string, lines: string[]): Promise<void> {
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
	await transporter.sendMail({ from: user, to, subject, text: lines.join("\n") });
}

const MEMBER_SETTINGS = [
	"UYE_SMTP_HOST",
	"UYE_SMTP_PORT",
	"UYE_SMTP_USER",
	"UYE_SMTP_PASS",
	"UYE_MAIL_FROM",
] as const;

let memberTransporter: Transporter | null = null;

/**
 * Sends an e-mail to a member, as plain text and as HTML. While developing, without the
 * settings, the text is printed in the server's console instead, so a code can be read there.
 */
export async function mailMember(
	to: string,
	message: Pick<Mail.Options, "subject" | "text" | "html" | "attachments">,
): Promise<void> {
	if (process.env.NODE_ENV !== "production" && MEMBER_SETTINGS.some((name) => !process.env[name])) {
		console.info(
			`[mail] Not sent (UYE_SMTP_* is not set). To ${to}: ${message.subject}\n${message.text}`,
		);
		return;
	}
	const [host, port, user, pass, from] = requireEnv(...MEMBER_SETTINGS);
	memberTransporter ??= nodemailer.createTransport({
		host,
		port: Number(port),
		secure: Number(port) === 465,
		auth: { user, pass },
	});
	await memberTransporter.sendMail({ from, to, ...message });
}
