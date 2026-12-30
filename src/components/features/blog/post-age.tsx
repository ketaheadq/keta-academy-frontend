"use client";

import { useSyncExternalStore } from "react";
import { istanbulDay, postAge } from "@/lib/blog";

const subscribe = () => () => {};
const today = () => istanbulDay(Date.now());
const unknown = () => null;

/**
 * When a post came out: "Bugün", "Dün", "3 gün önce", then the date. The page is rendered once
 * and served for hours, so the server prints the date and the browser, which knows what day it
 * is, replaces it.
 */
export function PostAge({
	publishedAt,
	dateLabel,
	className,
}: Readonly<{ publishedAt: string; dateLabel: string; className?: string }>) {
	const day = useSyncExternalStore(subscribe, today, unknown);
	return (
		<time dateTime={publishedAt} className={className}>
			{day === null ? dateLabel : postAge(publishedAt, day)}
		</time>
	);
}
