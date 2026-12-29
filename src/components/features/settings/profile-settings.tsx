"use client";

import { BadgeCheck, Loader2 } from "lucide-react";
import { type SubmitEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	type AccountSummary,
	renameAccount,
	requestEmailChange,
	sendEmailCode,
	USERNAME_MAX,
	usernameProblem,
} from "@/lib/account";
import { type Hedef, updateProfile } from "@/lib/auth";
import { isEmail } from "@/lib/email";
import { GRADES, HEDEFLER } from "@/lib/onboarding";
import { useAuthStore } from "@/stores/auth-store";
import { EmailCode } from "./email-code";
import { problemText, SettingsSection } from "./settings-section";

const joined = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" });

type Props = Readonly<{
	account: AccountSummary;
	jwt: string;
	onChange: (changes: Partial<AccountSummary>) => void;
}>;

/** Username and e-mail address, with the sign-in method and the day the account was opened. */
export function AccountDetails({ account, jwt, onChange }: Props) {
	const [username, setUsername] = useState(account.username);
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const unchanged = username.trim() === account.username;

	const save = async (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		const invalid = usernameProblem(username);
		if (invalid) return setProblem(invalid);
		setBusy(true);
		setProblem(null);
		try {
			const saved = await renameAccount(jwt, username.trim());
			setUsername(saved);
			onChange({ username: saved });
			useAuthStore.setState((state) => ({
				user: state.user ? { ...state.user, name: saved } : state.user,
			}));
			toast.success("Kullanıcı adın güncellendi.");
		} catch (error) {
			setProblem(problemText(error));
		} finally {
			setBusy(false);
		}
	};

	return (
		<SettingsSection id="ayar-hesap" title="Hesap bilgileri">
			<form onSubmit={save} className="flex flex-col gap-2">
				<Label htmlFor="ayar-kullanici-adi">Kullanıcı adı</Label>
				<div className="flex flex-col gap-3 sm:flex-row">
					<Input
						id="ayar-kullanici-adi"
						name="username"
						autoComplete="username"
						maxLength={USERNAME_MAX}
						value={username}
						disabled={account.demo}
						onChange={(event) => setUsername(event.target.value)}
						aria-invalid={problem ? true : undefined}
						aria-describedby={problem ? "ayar-kullanici-adi-hata" : undefined}
						className="sm:max-w-sm"
					/>
					<Button
						type="submit"
						size="lg"
						disabled={busy || unchanged || account.demo}
						aria-busy={busy}
					>
						{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
						Kaydet
					</Button>
				</div>
				{problem && (
					<p id="ayar-kullanici-adi-hata" role="alert" className="text-destructive text-sm">
						{problem}
					</p>
				)}
			</form>
			<dl className="mt-6 grid gap-x-8 gap-y-4 border-t pt-5 text-sm sm:grid-cols-3">
				<div className="min-w-0">
					<dt className="text-muted-foreground">E-posta</dt>
					<dd className="mt-0.5 font-semibold wrap-anywhere">{account.email}</dd>
					<dd className="mt-1">
						{account.epostaDogrulandi ? (
							<span className="text-primary inline-flex items-center gap-1 font-semibold">
								<BadgeCheck className="size-4" aria-hidden="true" />
								Doğrulandı
							</span>
						) : (
							<span className="text-muted-foreground">Doğrulanmadı</span>
						)}
					</dd>
				</div>
				<div>
					<dt className="text-muted-foreground">Giriş yöntemi</dt>
					<dd className="mt-0.5 font-semibold">
						{account.sifreVar ? "E-posta ve şifre" : "Google"}
					</dd>
				</div>
				<div>
					<dt className="text-muted-foreground">Üyelik tarihi</dt>
					<dd className="mt-0.5 font-semibold">{joined.format(new Date(account.createdAt))}</dd>
				</div>
			</dl>
			<EmailVerify account={account} jwt={jwt} onChange={onChange} />
			<EmailChange account={account} jwt={jwt} onChange={onChange} />
		</SettingsSection>
	);
}

/** Verifies the account's own address with a code e-mailed to it. */
function EmailVerify({ account, jwt, onChange }: Props) {
	const [sent, setSent] = useState(false);
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const block = useRef<HTMLDivElement>(null);

	// The reminder card links here, but the block only exists once the account has loaded, after
	// the browser has given up looking for the anchor.
	useEffect(() => {
		if (globalThis.location.hash === "#ayar-eposta-dogrulama")
			block.current?.scrollIntoView({ block: "center" });
	}, []);

	if (account.epostaDogrulandi || account.demo) return null;

	const send = async () => {
		setBusy(true);
		setProblem(null);
		try {
			await sendEmailCode(jwt);
			setSent(true);
		} catch (error) {
			setProblem(problemText(error));
		} finally {
			setBusy(false);
		}
	};

	return (
		<div ref={block} id="ayar-eposta-dogrulama" className="mt-5 border-t pt-5">
			<p className="font-semibold">E-posta adresini doğrula</p>
			{sent ? (
				<div className="mt-3">
					<EmailCode
						jwt={jwt}
						email={account.email}
						resend={() => sendEmailCode(jwt)}
						onConfirmed={(email) => {
							onChange({ email, epostaDogrulandi: true });
							toast.success("E-posta adresin doğrulandı.");
						}}
						onCancel={() => setSent(false)}
					/>
				</div>
			) : (
				<>
					<p className="text-muted-foreground mt-1 max-w-prose text-sm leading-relaxed">
						Adresine bir kod gönderelim; kodu girince hesabın bu adresin sahibine, yani sana ait
						olduğu kesinleşir.
					</p>
					{problem && (
						<p role="alert" className="text-destructive mt-2 text-sm">
							{problem}
						</p>
					)}
					<Button type="button" onClick={send} disabled={busy} aria-busy={busy} className="mt-3">
						{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
						Doğrulama kodu gönder
					</Button>
				</>
			)}
		</div>
	);
}

/**
 * Moves the account to another e-mail address: the current password first, then the code sent
 * to the new address. A Google account keeps the address Google gives it: sign-in finds the
 * account by that address.
 */
function EmailChange({ account, jwt, onChange }: Props) {
	const [open, setOpen] = useState(false);
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	/** The new address a code has gone to; the account moves once the code is confirmed. */
	const [pending, setPending] = useState<string | null>(null);

	if (!account.sifreVar) {
		return (
			<p className="text-muted-foreground mt-4 text-sm">
				E-posta adresin Google hesabından geliyor, bu yüzden buradan değiştirilemez.
			</p>
		);
	}
	if (account.demo) return null;

	const close = () => {
		setOpen(false);
		setEmail("");
		setPassword("");
		setProblem(null);
		setPending(null);
	};

	const save = async (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!isEmail(email.trim())) return setProblem("Geçerli bir e-posta adresi yaz.");
		setBusy(true);
		setProblem(null);
		try {
			setPending(await requestEmailChange(jwt, email.trim(), password));
		} catch (error) {
			setProblem(problemText(error));
		} finally {
			setBusy(false);
		}
	};

	if (!open) {
		return (
			<Button type="button" variant="outline" onClick={() => setOpen(true)} className="mt-5">
				E-postayı değiştir
			</Button>
		);
	}

	if (pending) {
		return (
			<div className="mt-5">
				<EmailCode
					jwt={jwt}
					email={pending}
					resend={() => requestEmailChange(jwt, pending, password)}
					onConfirmed={(saved) => {
						onChange({ email: saved, epostaDogrulandi: true });
						toast.success("E-posta adresin güncellendi.");
						close();
					}}
					onCancel={close}
				/>
			</div>
		);
	}

	return (
		<form onSubmit={save} className="mt-5 flex max-w-sm flex-col gap-4">
			<div className="flex flex-col gap-2">
				<Label htmlFor="ayar-yeni-eposta">Yeni e-posta adresi</Label>
				<Input
					id="ayar-yeni-eposta"
					type="email"
					autoComplete="email"
					required
					value={email}
					onChange={(event) => setEmail(event.target.value)}
				/>
				<p className="text-muted-foreground text-sm">
					Bu adrese bir doğrulama kodu göndeririz. Kodu girince hesabın bu adrese taşınır ve bundan
					sonra onunla giriş yaparsın.
				</p>
			</div>
			<div className="flex flex-col gap-2">
				<Label htmlFor="ayar-eposta-sifre">Şifren</Label>
				<Input
					id="ayar-eposta-sifre"
					type="password"
					autoComplete="current-password"
					required
					value={password}
					onChange={(event) => setPassword(event.target.value)}
				/>
			</div>
			{problem && (
				<p role="alert" className="text-destructive text-sm">
					{problem}
				</p>
			)}
			<div className="flex flex-wrap gap-3">
				<Button type="submit" disabled={busy} aria-busy={busy}>
					{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
					Kod gönder
				</Button>
				<Button type="button" variant="ghost" onClick={close} disabled={busy}>
					Vazgeç
				</Button>
			</div>
		</form>
	);
}

/** The grade and goal picked at sign-up: they decide which lessons and exams are shown first. */
export function GradeAndGoal({ account, jwt, onChange }: Props) {
	const [sinif, setSinif] = useState(account.sinif);
	const [hedef, setHedef] = useState(account.hedef);
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const unchanged = sinif === account.sinif && hedef === account.hedef;

	const save = async (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		setBusy(true);
		setProblem(null);
		try {
			const saved = await updateProfile(jwt, { sinif, hedef });
			onChange(saved);
			useAuthStore.setState((state) => ({
				user: state.user ? { ...state.user, ...saved } : state.user,
			}));
			toast.success("Sınıfın ve hedefin güncellendi.");
		} catch {
			setProblem("Kaydedilemedi. Bağlantını kontrol edip tekrar dene.");
		} finally {
			setBusy(false);
		}
	};

	return (
		<SettingsSection
			id="ayar-sinif"
			title="Sınıf ve hedef"
			description="Dersleri ve deneme sınavlarını buna göre öne çıkarıyoruz."
		>
			<form onSubmit={save} className="flex flex-col gap-4">
				<div className="grid gap-4 sm:grid-cols-2">
					<div className="flex flex-col gap-2">
						<Label htmlFor="ayar-sinif-secimi">Sınıf</Label>
						<Select
							value={sinif ? String(sinif) : ""}
							onValueChange={(value) => setSinif(Number(value))}
						>
							<SelectTrigger id="ayar-sinif-secimi" className="h-12 w-full">
								<SelectValue placeholder="Sınıfını seç" />
							</SelectTrigger>
							<SelectContent>
								{GRADES.map((grade) => (
									<SelectItem key={grade} value={String(grade)}>
										{grade}. sınıf
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor="ayar-hedef-secimi">Hedef</Label>
						<Select value={hedef ?? ""} onValueChange={(value) => setHedef(value as Hedef)}>
							<SelectTrigger id="ayar-hedef-secimi" className="h-12 w-full">
								<SelectValue placeholder="Hedefini seç" />
							</SelectTrigger>
							<SelectContent>
								{HEDEFLER.map((goal) => (
									<SelectItem key={goal.value} value={goal.value}>
										{goal.title}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				</div>
				{problem && (
					<p role="alert" className="text-destructive text-sm">
						{problem}
					</p>
				)}
				<div>
					<Button type="submit" size="lg" disabled={busy || unchanged} aria-busy={busy}>
						{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
						Kaydet
					</Button>
				</div>
			</form>
		</SettingsSection>
	);
}
