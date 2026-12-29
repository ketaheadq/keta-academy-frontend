import { siteUrl } from "@/server/http";
import { mailTeam } from "@/server/mail";

/**
 * E-mails to the team that something new waits in the panel.
 *
 * They carry no personal data, only what kind of record it is and its panel address (see
 * mailTeam). Never add a name, phone number, address, message or exam result here.
 *
 * Missing settings throw; callers store the error on the request so it shows in the panel.
 */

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
	await mailTeam(`${NOTICES[kind]} (#${id})`, [
		`${NOTICES[kind]} var. Ayrıntılar yönetim panelinde:`,
		`${siteUrl()}/admin/${kind}/${id}`,
		...(note ? ["", note] : []),
	]);
}
