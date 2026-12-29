"use client";

import { Loader2 } from "lucide-react";
import { type SubmitEvent, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type AccountSummary, changePassword, PASSWORD_MIN } from "@/lib/account";
import { userFromApi } from "@/lib/auth";
import { useAuthStore } from "@/stores/auth-store";
import { problemText, SettingsSection } from "./settings-section";

/** Changes the password of an account that has one; a Google account is told it has none. */
export function PasswordForm({ account, jwt }: Readonly<{ account: AccountSummary; jwt: string }>) {
	const [current, setCurrent] = useState("");
	const [next, setNext] = useState("");
	const [again, setAgain] = useState("");
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);

	if (!account.sifreVar) {
		return (
			<SettingsSection id="ayar-sifre" title="Şifre">
				<p className="text-muted-foreground text-sm leading-relaxed">
					Hesabına Google ile giriş yapıyorsun, bu yüzden KetaLearn&apos;de bir şifren yok.
				</p>
			</SettingsSection>
		);
	}

	const save = async (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (next.length < PASSWORD_MIN)
			return setProblem(`Yeni şifre en az ${PASSWORD_MIN} karakter olmalı.`);
		if (next !== again) return setProblem("Yeni şifreler birbiriyle aynı değil.");
		setBusy(true);
		setProblem(null);
		try {
			const session = await changePassword(jwt, current, next);
			useAuthStore.setState({ jwt: session.jwt, user: userFromApi(session.user) });
			setCurrent("");
			setNext("");
			setAgain("");
			toast.success("Şifren değişti.");
		} catch (error) {
			const wrongPassword = /current password/i.test((error as Error).message);
			setProblem(wrongPassword ? "Mevcut şifren hatalı." : problemText(error));
		} finally {
			setBusy(false);
		}
	};

	return (
		<SettingsSection id="ayar-sifre" title="Şifre">
			<form onSubmit={save} className="flex max-w-sm flex-col gap-4">
				<div className="flex flex-col gap-2">
					<Label htmlFor="ayar-mevcut-sifre">Mevcut şifre</Label>
					<Input
						id="ayar-mevcut-sifre"
						type="password"
						autoComplete="current-password"
						required
						disabled={account.demo}
						value={current}
						onChange={(event) => setCurrent(event.target.value)}
					/>
				</div>
				<div className="flex flex-col gap-2">
					<Label htmlFor="ayar-yeni-sifre">Yeni şifre</Label>
					<Input
						id="ayar-yeni-sifre"
						type="password"
						autoComplete="new-password"
						required
						minLength={PASSWORD_MIN}
						disabled={account.demo}
						value={next}
						onChange={(event) => setNext(event.target.value)}
					/>
				</div>
				<div className="flex flex-col gap-2">
					<Label htmlFor="ayar-yeni-sifre-tekrar">Yeni şifre (tekrar)</Label>
					<Input
						id="ayar-yeni-sifre-tekrar"
						type="password"
						autoComplete="new-password"
						required
						disabled={account.demo}
						value={again}
						onChange={(event) => setAgain(event.target.value)}
					/>
				</div>
				{problem && (
					<p role="alert" className="text-destructive text-sm">
						{problem}
					</p>
				)}
				<div>
					<Button type="submit" size="lg" disabled={busy || account.demo} aria-busy={busy}>
						{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
						Şifreyi değiştir
					</Button>
				</div>
			</form>
		</SettingsSection>
	);
}
