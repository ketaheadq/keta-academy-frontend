import type { Metadata } from "next";
import { LegalPage } from "@/components/features/legal/legal-page";
import { getContactPage, getTermsAndCondition } from "@/lib/content";
import { readOr } from "@/lib/content-cache";

export const metadata: Metadata = {
	title: "Hizmet Şartları | KetaLearn",
	description: "KetaLearn'ü kullanırken geçerli olan kullanım koşulları.",
};

export default async function TermsOfServicePage() {
	const [document, contact] = await Promise.all([
		getTermsAndCondition(),
		readOr(getContactPage(), null),
	]);
	return <LegalPage title="Hizmet Şartları" document={document} email={contact?.email || null} />;
}
