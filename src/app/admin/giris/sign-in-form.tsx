"use client";

import { useActionState } from "react";
import { signIn } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";

export function SignInForm({ next }: { next: string }) {
	const [state, action, pending] = useActionState(signIn, null);
	return (
		<form action={action} className="space-y-3">
			<input type="hidden" name="next" value={next} />
			<label className="block space-y-1">
				<span className="text-sm font-medium">Şifre</span>
				<input
					name="password"
					type="password"
					autoComplete="current-password"
					required
					// biome-ignore lint/a11y/noAutofocus: the only field on the page
					autoFocus
					className="bg-background focus-visible:border-primary w-full rounded-lg border px-3 py-2 outline-none"
				/>
			</label>
			{state?.error && <p className="text-destructive text-sm">{state.error}</p>}
			<Button type="submit" className="w-full" disabled={pending}>
				{pending ? "Kontrol ediliyor…" : "Giriş yap"}
			</Button>
		</form>
	);
}
