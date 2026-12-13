import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "Yönetim | KetaLearn",
	robots: { index: false, follow: false },
};

/** The admin panel covers the site's header and footer with its own full-screen layout. */
export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
	return (
		<div className="bg-background text-foreground fixed inset-0 z-[200] overflow-y-auto">
			{children}
		</div>
	);
}
