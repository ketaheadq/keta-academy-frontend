import { SHARE_CARD_SIZE, shareCardImage } from "@/lib/share-card-image";

/**
 * The share card for every page that has no image of its own (home, /dersler, /blog…).
 * Child routes inherit it; a page that sets `openGraph` itself names it through
 * lib/share-card.ts, or uses its own image.
 */
export const alt = "KetaLearn: ücretsiz dersler ve deneme sınavları";
export const size = SHARE_CARD_SIZE;
export const contentType = "image/png";

export default function Image() {
	return shareCardImage(
		"Ücretsiz dersler ve deneme sınavları",
		"5–12. sınıf konu anlatımları · LGS ve YKS rehberleri",
	);
}
