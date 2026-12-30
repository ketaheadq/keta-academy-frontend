import { getDeneme } from "@/lib/deneme-server";
import { SHARE_CARD_SIZE, shareCardImage } from "@/lib/share-card-image";
import { decodeSlug } from "@/lib/utils";

/** An exam's own share card: its name, and how long it is. */
export const alt = "KetaLearn deneme sınavı";
export const size = SHARE_CARD_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: Readonly<{ params: Promise<{ slug: string }> }>) {
	const deneme = await getDeneme(decodeSlug((await params).slug));
	if (!deneme) return shareCardImage("Deneme sınavları", "Kayıt olmadan ücretsiz çöz");
	return shareCardImage(
		deneme.baslik,
		`${deneme.soruSayisi} soru · ${deneme.sureDakika} dakika · Kayıt olmadan ücretsiz çöz`,
	);
}
