import { Inbox } from "lucide-react";

/** Shown where a page's list has nothing in it yet. */
export default function EmptyContent({ what }: Readonly<{ what: string }>) {
	return (
		<div className="bg-card text-muted-foreground mx-auto flex max-w-2xl flex-col items-center gap-3 rounded-2xl border px-6 py-12 text-center">
			<Inbox className="pop-in size-8" aria-hidden="true" />
			<p className="text-foreground font-display text-lg font-semibold">Henüz {what} yok</p>
			<p className="text-sm">Yakında eklenecek. Bu arada derslere ve denemelere göz atabilirsin.</p>
		</div>
	);
}
