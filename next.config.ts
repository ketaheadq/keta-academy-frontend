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
	async headers() {
		return [
			{
				source: "/:path*",
				headers: [
					// HTTPS only from now on. No includeSubDomains: not every subdomain is ours to vouch for.
					{ key: "Strict-Transport-Security", value: "max-age=31536000" },
					{ key: "X-Content-Type-Options", value: "nosniff" },
					{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
					// Nobody else may frame the site (clickjacking); our own pages still can.
					{ key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
					{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
				],
			},
		];
	},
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
