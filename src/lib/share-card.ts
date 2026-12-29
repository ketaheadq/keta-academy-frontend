/**
 * The site's share card (app/opengraph-image.tsx), for pages that set `openGraph` themselves.
 * Next.js replaces the layout's whole `openGraph` with the page's, card included, so such a page
 * names the card here unless it has a picture of its own. The address is relative: Next.js
 * completes it from the layout's `metadataBase`.
 */
export const SHARE_CARD = {
	url: "/opengraph-image",
	width: 1200,
	height: 630,
	type: "image/png",
	alt: "KetaLearn: ücretsiz dersler ve deneme sınavları",
};
