"use client";

import { Loader2 } from "lucide-react";
import { type SubmitEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirmEmailCode, EPOSTA_KODU_DAKIKA } from "@/lib/account";
import { useAuthStore } from "@/stores/auth-store";
import { problemText } from "./settings-section";

/**
 * Asks for the six-digit code that was e-mailed to `email`. The right code verifies the account's
 * address, or moves the account to `email` when that is a new one; the session in the browser
 * follows. `resend` asks for another code and throws the API's refusal.
 */
export function EmailCode({
	jwt,
	email,
	resend,
	onConfirmed,
	onCancel,
	cancelLabel = "Vazgeç",
}: Readonly<{
	jwt: string;
	email: string;
	resend: () => Promise<unknown>;
	onConfirmed: (email: string) => void;
	onCancel: () => void;
	cancelLabel?: string;
}>) {
	const [code, setCode] = useState("");
	const [busy, setBusy] = useState(false);
	const [sending, setSending] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const [notice, setNotice] = useState<string | null>(null);

	const confirm = async (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		setBusy(true);
		setProblem(null);
		setNotice(null);
		try {
			const saved = await confirmEmailCode(jwt, code);
			useAuthStore.setState((state) => ({
				user: state.user ? { ...state.user, email: saved, epostaDogrulandi: true } : state.user,
			}));
			onConfirmed(saved);
		} catch (error) {
			setProblem(problemText(error));
		} finally {
			setBusy(false);
		}
	};

	const sendAgain = async () => {
		setSending(true);
		setProblem(null);
		setNotice(null);
		try {
			await resend();
			setCode("");
			setNotice("Yeni kodu gönderdik. Önceki kod artık geçmez.");
		} catch (error) {
			setProblem(problemText(error));
		} finally {
			setSending(false);
		}
	};

	return (
		<form onSubmit={confirm} className="flex max-w-sm flex-col gap-4">
			<div className="flex flex-col gap-2">
				<Label htmlFor="eposta-kodu">Doğrulama kodu</Label>
				<p id="eposta-kodu-aciklama" className="text-muted-foreground text-sm">
					<span className="text-foreground font-semibold wrap-anywhere">{email}</span> adresine 6
					haneli bir kod gönderdik. Kod {EPOSTA_KODU_DAKIKA} dakika geçerli; gelmediyse spam
					klasörüne bak.
				</p>
				<Input
					id="eposta-kodu"
					name="kod"
					inputMode="numeric"
					autoComplete="one-time-code"
					pattern="[0-9]{6}"
					maxLength={6}
					required
					value={code}
					onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
					aria-invalid={problem ? true : undefined}
					aria-describedby="eposta-kodu-aciklama"
					className="font-mono text-lg tracking-[0.3em] tabular-nums"
				/>
			</div>
			{problem && (
				<p role="alert" className="text-destructive text-sm">
					{problem}
				</p>
			)}
			{notice && (
				<p role="status" className="text-muted-foreground text-sm">
					{notice}
				</p>
			)}
			<div className="flex flex-wrap gap-3">
				<Button type="submit" disabled={busy || code.length !== 6} aria-busy={busy}>
					{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
					Doğrula
				</Button>
				<Button
					type="button"
					variant="outline"
					onClick={sendAgain}
					disabled={busy || sending}
					aria-busy={sending}
				>
					{sending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
					Kodu yeniden gönder
				</Button>
				<Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
					{cancelLabel}
				</Button>
			</div>
		</form>
	);
}
