"use client";

import { Trash2 } from "lucide-react";
import { useTransition } from "react";
import { deleteDocument } from "@/app/admin/actions";

/** Deletes a list row after a warning; the list keeps its page and filters. */
export function DeleteRowButton({
	typeKey,
	id,
	title,
}: Readonly<{ typeKey: string; id: number; title: string }>) {
	const [pending, startTransition] = useTransition();
	return (
		<button
			type="button"
			disabled={pending}
			aria-label={`Sil: ${title}`}
			title="Sil"
			onClick={() =>
				confirm(`"${title}" silinsin mi? Bu işlem geri alınamaz.`) &&
				startTransition(() => deleteDocument(typeKey, id, true))
			}
			className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive inline-flex size-11 items-center justify-center rounded-lg transition-colors disabled:opacity-50"
		>
			<Trash2 className="size-4" aria-hidden="true" />
		</button>
	);
}
