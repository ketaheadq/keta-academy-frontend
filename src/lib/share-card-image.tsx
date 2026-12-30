import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const SHARE_CARD_SIZE = { width: 1200, height: 630 };

// DejaVu carries the Turkish letters (ğ, ş, ı, İ) that the default font lacks.
const fontBold = await readFile(join(process.cwd(), "assets/fonts/DejaVuSans-Bold.ttf"));
const fontRegular = await readFile(join(process.cwd(), "assets/fonts/DejaVuSans.ttf"));

/** The site's share card with its own two lines of text: 1200 × 630, the brand on top. */
export function shareCardImage(heading: string, line: string) {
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
				<div
					style={{
						fontSize: heading.length > 48 ? 54 : 68,
						fontWeight: 700,
						lineHeight: 1.1,
						maxWidth: 1000,
					}}
				>
					{heading}
				</div>
				<div style={{ fontSize: 32, opacity: 0.85 }}>{line}</div>
			</div>
			<div style={{ display: "flex", fontSize: 28, color: "#F5A524", fontWeight: 700 }}>
				ketalearn.cloud
			</div>
		</div>,
		{
			...SHARE_CARD_SIZE,
			fonts: [
				{ name: "DejaVu", data: fontBold, weight: 700, style: "normal" },
				{ name: "DejaVu", data: fontRegular, weight: 400, style: "normal" },
			],
		},
	);
}
