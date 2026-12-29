import nodemailer, { type Transporter } from "nodemailer";

/**
 * Sends an e-mail to the team (SMTP, NOTIFY_EMAIL).
 *
 * It must carry no personal data: the mail provider may keep it abroad, and a transfer abroad
 * needs more than the visitor's consent (KVKK m. 9).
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
