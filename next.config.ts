import type { NextConfig } from "next";

/** Uploads served by the configured Strapi itself (local Docker, or a server without Cloudinary). */
function strapiUploadPattern() {
	const raw = process.env.NEXT_PUBLIC_STRAPI_URL;
	if (!raw) return [];
	try {
		const url = new URL(raw);
		return [
			{
				protocol: url.protocol.replace(":", "") as "http" | "https",
				hostname: url.hostname,
				port: url.port,
				pathname: "/uploads/**",
			},
		];
	} catch {
		return [];
	}
}

const nextConfig: NextConfig = {
	output: "standalone",
	poweredByHeader: false,
	async rewrites() {
		const api = process.env.STRAPI_INTERNAL_URL || process.env.NEXT_PUBLIC_STRAPI_URL;
		return api ? [{ source: "/uploads/:path*", destination: `${api}/uploads/:path*` }] : [];
	},
	images: {
		// Local Strapi (localhost) uploads in `next dev` only; production keeps Next's default block.
		dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
		remotePatterns: [
			{
				protocol: "https",
				hostname: "res.cloudinary.com",
				port: "",
				pathname: "/**",
			},
			{
				protocol: "https",
				hostname: "img.youtube.com",
				port: "",
				pathname: "/vi/**",
			},
			...strapiUploadPattern(),
		],
	},
};

export default nextConfig;
