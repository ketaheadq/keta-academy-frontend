"use client";

import { useEffect, useState } from "react";
import type { BlogMenu } from "@/lib/menu";

/** Shared by every menu on the page, so opening them asks once. */
let request: Promise<BlogMenu> | undefined;

async function load(): Promise<BlogMenu> {
	const response = await fetch("/api/menu");
	if (!response.ok) throw new Error(`/api/menu: ${response.status}`);
	return response.json();
}

/**
 * The blog menu as it is now, asked for when a menu is first opened; null until it is here. A new
 * post refreshes the blog's pages but not the hundreds of lesson pages, so the menu written into
 * those can be a few posts behind.
 */
export function useBlogMenu(open: boolean): BlogMenu | null {
	const [menu, setMenu] = useState<BlogMenu | null>(null);
	useEffect(() => {
		if (!open) return;
		let mounted = true;
		request ??= load();
		request
			.then((loaded) => {
				if (mounted) setMenu(loaded);
			})
			.catch(() => {
				request = undefined; // the page keeps its own menu; the next opening asks again
			});
		return () => {
			mounted = false;
		};
	}, [open]);
	return menu;
}
