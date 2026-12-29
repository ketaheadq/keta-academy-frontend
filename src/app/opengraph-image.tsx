import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/**
 * The share card for every page that has no image of its own (home, /kurslar, /sayfalar…).
 * Child routes inherit it; a page that sets `openGraph` itself names it through
 * lib/share-card.ts, or uses its own image.
 */
export const alt = "KetaLearn: ücretsiz dersler ve deneme sınavları";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// DejaVu carries the Turkish letters (ğ, ş, ı, İ) that the default font lacks.
const fontBold = await readFile(join(process.cwd(), "assets/fonts/DejaVuSans-Bold.ttf"));
const fontRegular = await readFile(join(process.cwd(), "assets/fonts/DejaVuSans.ttf"));

export default function Image() {
	return new ImageResponse(
		<div
			style={{
				width: "100%",
				height: "100%",
				display: "flex",
				flexDirection: "column",
				justifyContent: "space-between",
				padding: "72px 80px",
				background: "linear-gradient(135deg, #2952E3 0%, #1B3AAE 100%)",
				color: "#FFFFFF",
				fontFamily: "DejaVu",
			}}
		>
			<div style={{ display: "flex", alignItems: "center", gap: 20 }}>
				<svg width="72" height="72" viewBox="0 0 40 40" fill="none" aria-hidden="true">
					<rect width="40" height="40" rx="11" fill="#FFFFFF" />
					<path d="M11 9H17V18L25 9H32L23 19L33 31H26L17 22V31H11V9Z" fill="#2952E3" />
					<circle cx="31.5" cy="8.5" r="3.5" fill="#F5A524" stroke="#FFFFFF" strokeWidth="1.5" />
				</svg>
				<div style={{ fontSize: 44, fontWeight: 700 }}>KetaLearn</div>
			</div>
			<div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
				<div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1, maxWidth: 960 }}>
					Ücretsiz dersler ve deneme sınavları
				</div>
				<div style={{ fontSize: 32, opacity: 0.85 }}>
					5–12. sınıf konu anlatımları · LGS ve YKS rehberleri
				</div>
			</div>
			<div style={{ display: "flex", fontSize: 28, color: "#F5A524", fontWeight: 700 }}>
				ketalearn.cloud
			</div>
		</div>,
		{
			...size,
			fonts: [
				{ name: "DejaVu", data: fontBold, weight: 700, style: "normal" },
				{ name: "DejaVu", data: fontRegular, weight: 400, style: "normal" },
			],
		},
	);
}
