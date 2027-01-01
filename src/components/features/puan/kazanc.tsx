"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { authHref } from "@/lib/redirect";
import { refreshPuan } from "@/stores/puan-store";

const box =
	"bg-accent/15 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-4 py-3 text-sm font-semibold";

/** "+70 puan" after a quiz or an exam; nothing when it earned none. */
export function Kazanc({ puan }: Readonly<{ puan: number | null | undefined }>) {
	// Without points too: the day may still count for the week.
	useEffect(refreshPuan, []);
	if (!puan) return null;
	return (
		<output className={box}>
			<Sparkles className="text-accent pop-in size-5 shrink-0" aria-hidden="true" />
			<span>+{puan} puan kazandın</span>
			<Link href="/derslerim#puanlarim" className="text-primary ml-auto hover:underline">
				Puanlarım
			</Link>
		</output>
	);
}

/** What a guest would have earned, with the way to an account that brings them back here. */
export function MisafirKazanci({ children }: Readonly<{ children: React.ReactNode }>) {
	const pathname = usePathname();
	return (
		<p className={box}>
			<Sparkles className="text-accent size-5 shrink-0" aria-hidden="true" />
			<span className="min-w-0 flex-1 basis-56">{children}</span>
			<Link
				href={authHref("/kayit-ol", pathname)}
				rel="nofollow"
				className="text-primary hover:underline"
			>
				Ücretsiz üye ol
			</Link>
		</p>
	);
}
