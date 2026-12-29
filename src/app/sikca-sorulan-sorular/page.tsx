import type { Metadata } from "next";
import { SssSayfasi } from "@/components/features/sss/sss-sayfasi";
import { JsonLd } from "@/components/shared/json-ld";
import { canonicalUrl } from "@/lib/seo";
import { SSS } from "@/lib/sss";
import { faqGraph } from "@/lib/structured-data";

const PATH = "/sikca-sorulan-sorular";
const TITLE = "Sıkça Sorulan Sorular";
const DESCRIPTION =
	"KetaLearn dersleri, deneme sınavları ve üyeliği hakkında en çok sorulan sorular.";

export const metadata: Metadata = {
	title: `${TITLE} | KetaLearn`,
	description: DESCRIPTION,
	alternates: { canonical: canonicalUrl(PATH) },
};

export default function SikcaSorulanSorularPage() {
	return (
		<>
			<JsonLd data={faqGraph({ path: PATH, name: TITLE, description: DESCRIPTION, faq: SSS })} />
			<SssSayfasi />
		</>
	);
}
