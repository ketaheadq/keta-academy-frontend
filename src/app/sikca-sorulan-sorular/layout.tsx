import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/json-ld";
import { faqs } from "@/lib/faq";
import { canonicalUrl } from "@/lib/seo";
import { faqGraph } from "@/lib/structured-data";

export const metadata: Metadata = {
	title: "Sıkça Sorulan Sorular | KetaLearn",
	description: "KetaLearn dersleri, deneme sınavları ve üyeliği hakkında en çok sorulan sorular.",
	alternates: { canonical: canonicalUrl("/sikca-sorulan-sorular") },
};

export default function SikcaSorulanSorularLayout({ children }: { children: React.ReactNode }) {
	return (
		<>
			<JsonLd data={faqGraph("/sikca-sorulan-sorular", "Sıkça sorulan sorular", faqs)} />
			{children}
		</>
	);
}
