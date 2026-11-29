import type { Config } from "tailwindcss";

const config: Config = {
	content: [
		"./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
		"./src/components/**/*.{js,ts,jsx,tsx,mdx}",
		"./src/app/**/*.{js,ts,jsx,tsx,mdx}",
	],
	theme: {
		extend: {
			keyframes: {
				gradient: {
					"0%": { backgroundPosition: "0% 50%" },
					"50%": { backgroundPosition: "100% 50%" },
					"100%": { backgroundPosition: "0% 50%" },
				},
				fadeIn: {
					"0%": { opacity: "0", transform: "translateY(10px)" },
					"100%": { opacity: "1", transform: "translateY(0)" },
				},
				slideUp: {
					"0%": { opacity: "0", transform: "translateY(20px)" },
					"100%": { opacity: "1", transform: "translateY(0)" },
				},
			},
			colors: {
				background: "var(--color-background)",
				primary: "var(--color-primary)",
				accent: "var(--color-accent)",
				text: "var(--color-foreground)",
				secondary: "var(--color-muted-foreground)",
				success: "#4f7c3a",
				danger: "var(--color-destructive)",
			},
			animation: {
				gradient: "gradient 8s linear infinite",
				fadeIn: "fadeIn 0.6s ease-out",
				slideUp: "slideUp 0.8s ease-out",
				"pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
			},
		},
	},
	plugins: [],
};

export default config;
