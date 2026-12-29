import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One block of the settings page: a heading, a line of context and its controls. */
export function SettingsSection({
	id,
	title,
	description,
	danger = false,
	children,
}: Readonly<{
	id: string;
	title: string;
	description?: ReactNode;
	/** The account-deletion block: a red border sets it apart from the rest. */
	danger?: boolean;
	children: ReactNode;
}>) {
	return (
		<section
			aria-labelledby={id}
			className={cn("bg-card rounded-2xl border p-5 sm:p-7", danger && "border-destructive/40")}
		>
			<h2 id={id} className="font-display text-xl font-bold tracking-[-0.02em]">
				{title}
			</h2>
			{description && (
				<p className="text-muted-foreground mt-1 max-w-prose text-sm leading-relaxed">
					{description}
				</p>
			)}
			<div className="mt-5">{children}</div>
		</section>
	);
}

/** The message a failed settings request shows: the API's own for a refusal, else a general one. */
export function problemText(error: unknown): string {
	const refused = error as { status?: number; message?: string };
	if (refused.status && refused.status < 500 && refused.status !== 401 && refused.message)
		return refused.message;
	if (refused.status === 401) return "Oturumunun süresi dolmuş. Tekrar giriş yap.";
	return "İşlem tamamlanamadı. Bağlantını kontrol edip tekrar dene.";
}
