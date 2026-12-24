"use client";

import { usePathname } from "next/navigation";

// Deneme sayfalarındaki ziyaretçi zaten denemede; "denemeye başla" çağrısı gösterilmez.
export function HideOnDenemeler({ children }: { children: React.ReactNode }) {
	const pathname = usePathname();
	return pathname.startsWith("/deneme-sinavlari") ? null : children;
}
