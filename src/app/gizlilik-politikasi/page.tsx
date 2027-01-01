import type { Metadata } from "next";
import { LegalPage } from "@/components/features/legal/legal-page";
import { getContactPage, getPrivacyPolicy } from "@/lib/content";
import { readOr } from "@/lib/content-cache";

export const metadata: Metadata = {
	title: "Gizlilik Politikası ve KVKK Aydınlatma Metni | KetaLearn",
	description: "KetaLearn'ün kişisel verileri nasıl işlediği ve haklarınız.",
};

export default async function PrivacyPolicyPage() {
	const [document, contact] = await Promise.all([
		getPrivacyPolicy(),
		readOr(getContactPage(), null),
	]);
	return (
		<LegalPage title="Gizlilik Politikası" document={document} email={contact?.email || null} />
	);
}
