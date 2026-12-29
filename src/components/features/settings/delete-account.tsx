"use client";

import { Loader2, Trash2 } from "lucide-react";
import { type SubmitEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type AccountSummary, deleteAccount } from "@/lib/account";
import { problemText, SettingsSection } from "./settings-section";

/** What deleteMember removes on the server, in the member's words. */
const DELETED = [
	"Hesap bilgilerin: kullanıcı adın, e-posta adresin, sınıfın ve hedefin",
	"Derslerdeki ilerlemen ve quiz sonuçların",
	"Deneme sınavı sonuçların ve konu raporların",
	"İletişim formundan gönderdiğin mesajlar",
];

/** What deleteMember leaves: report requests, kept as the record of the consent to be called. */
const KEPT =
	"Rapor için ad ve telefon bıraktıysan o talep, izin kaydıyla birlikte en fazla 1 yıl daha saklanır.";

/**
 * Deletes the account after a second step: the password, or for a Google account (no password)
 * the account's e-mail address typed out. `onDeleted` runs once the server has deleted it.
 */
export function DeleteAccount({
	account,
	jwt,
	onDeleted,
}: Readonly<{ account: AccountSummary; jwt: string; onDeleted: () => void }>) {
	const [open, setOpen] = useState(false);
	const [proof, setProof] = useState("");
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);

	const emailTyped = proof.trim().toLowerCase() === account.email.toLowerCase();
	const ready = account.sifreVar ? proof.length > 0 : emailTyped;

	const close = () => {
		setOpen(false);
		setProof("");
		setProblem(null);
	};

	const remove = async (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!ready) return;
		setBusy(true);
		setProblem(null);
		try {
			await deleteAccount(jwt, account.sifreVar ? { password: proof } : { onay: proof });
			onDeleted();
		} catch (error) {
			setProblem(problemText(error));
			setBusy(false);
		}
	};

	return (
		<SettingsSection
			id="ayar-hesabi-sil"
			title="Hesabı sil"
			description="Hesabın ve hesabındaki bilgiler kalıcı olarak silinir. Bu işlem geri alınamaz."
			danger
		>
			{account.demo && <p className="text-muted-foreground text-sm">Demo hesabı silinemez.</p>}
			{!account.demo && !open && (
				<Button type="button" variant="outline" onClick={() => setOpen(true)}>
					<Trash2 aria-hidden="true" />
					Hesabımı sil
				</Button>
			)}
			{!account.demo && open && (
				<form onSubmit={remove} className="flex flex-col gap-5">
					<div>
						<p className="font-semibold">Silinecekler:</p>
						<ul className="text-muted-foreground mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed">
							{DELETED.map((item) => (
								<li key={item}>{item}</li>
							))}
						</ul>
						<p className="text-muted-foreground mt-3 max-w-prose text-sm leading-relaxed">{KEPT}</p>
					</div>
					<div className="flex max-w-sm flex-col gap-2">
						<Label htmlFor="ayar-silme-onayi">
							{account.sifreVar
								? "Onaylamak için şifreni yaz"
								: "Onaylamak için hesabının e-posta adresini yaz"}
						</Label>
						<Input
							id="ayar-silme-onayi"
							type={account.sifreVar ? "password" : "email"}
							autoComplete={account.sifreVar ? "current-password" : "off"}
							required
							placeholder={account.sifreVar ? undefined : account.email}
							value={proof}
							onChange={(event) => setProof(event.target.value)}
							aria-invalid={problem ? true : undefined}
							aria-describedby={problem ? "ayar-silme-hata" : undefined}
						/>
						{problem && (
							<p id="ayar-silme-hata" role="alert" className="text-destructive text-sm">
								{problem}
							</p>
						)}
					</div>
					<div className="flex flex-wrap gap-3">
						<Button type="submit" variant="destructive" disabled={busy || !ready} aria-busy={busy}>
							{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
							Hesabımı kalıcı olarak sil
						</Button>
						<Button type="button" variant="ghost" onClick={close} disabled={busy}>
							Vazgeç
						</Button>
					</div>
				</form>
			)}
		</SettingsSection>
	);
}
