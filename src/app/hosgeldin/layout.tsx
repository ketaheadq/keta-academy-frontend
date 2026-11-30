import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "Hoş geldin | KetaLearn",
	robots: { index: false, follow: false },
};

export default function WelcomeLayout({ children }: Readonly<{ children: React.ReactNode }>) {
	return children;
}
