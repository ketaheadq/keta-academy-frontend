"use client";

import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type SubmitEvent, Suspense, useState } from "react";
import { problemText } from "@/components/features/settings/settings-section";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
	EPOSTA_KODU_DAKIKA,
	PASSWORD_MIN,
	requestPasswordReset,
	resetPassword,
} from "@/lib/account";
import { userFromApi } from "@/lib/auth";
import { isEmail } from "@/lib/email";
import { authHref, safeRedirect } from "@/lib/redirect";
import { useAuthStore } from "@/stores/auth-store";

const input =
	"bg-background focus-visible:border-primary focus-visible:ring-primary/20 h-12 w-full rounded-xl border px-4 text-base outline-none focus-visible:ring-[3px]";

/** The new password, with a button that shows what was typed. */
function PasswordField({
	value,
	onChange,
}: Readonly<{ value: string; onChange: (value: string) => void }>) {
	const [showPassword, setShowPassword] = useState(false);
	return (
		<div className="flex flex-col gap-1.5">
			<label htmlFor="yeni-sifre" className="text-sm font-semibold">
				Yeni şifre
			</label>
			<div className="relative">
				<input
					id="yeni-sifre"
					name="password"
					type={showPassword ? "text" : "password"}
					required
					minLength={PASSWORD_MIN}
					autoComplete="new-password"
					value={value}
					onChange={(event) => onChange(event.target.value)}
					aria-describedby="yeni-sifre-aciklama"
					className={`${input} pr-12`}
				/>
				<button
					type="button"
					onClick={() => setShowPassword((shown) => !shown)}
					aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
					aria-pressed={showPassword}
					className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/40 absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg outline-none focus-visible:ring-[3px]"
				>
					{showPassword ? (
						<EyeOff className="size-4" aria-hidden="true" />
					) : (
						<Eye className="size-4" aria-hidden="true" />
					)}
				</button>
			</div>
			<p id="yeni-sifre-aciklama" className="text-muted-foreground text-xs">
				En az {PASSWORD_MIN} karakter. Diğer cihazlardaki oturumların kapanır.
			</p>
		</div>
	);
}

/** What went wrong, and what was done; each is read out when it appears. */
function Messages({
	problem,
	notice,
}: Readonly<{ problem: string | null; notice?: string | null }>) {
	return (
		<>
			{problem && (
				<p role="alert" className="text-destructive text-sm">
					{problem}
				</p>
			)}
			{notice && <output className="text-muted-foreground block text-sm">{notice}</output>}
		</>
	);
}

/** First the account's e-mail address, then the code that was sent there and the new password. */
function ResetContent() {
	const router = useRouter();
	const redirect = useSearchParams().get("redirect");
	const [email, setEmail] = useState("");
	/** The address a code was asked for: the second step is shown once it is set. */
	const [sentTo, setSentTo] = useState<string | null>(null);
	const [code, setCode] = useState("");
	const [password, setPassword] = useState("");
	const [busy, setBusy] = useState(false);
	const [sending, setSending] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const [notice, setNotice] = useState<string | null>(null);

	const askForCode = async (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		const address = email.trim().toLowerCase();
		if (!isEmail(address)) {
			setProblem("Geçerli bir e-posta adresi yaz.");
			return;
		}
		setBusy(true);
		setProblem(null);
		try {
			await requestPasswordReset(address);
			setSentTo(address);
		} catch (error) {
			setProblem(problemText(error));
		} finally {
			setBusy(false);
		}
	};

	const sendAgain = async () => {
		if (!sentTo) return;
		setSending(true);
		setProblem(null);
		setNotice(null);
		try {
			await requestPasswordReset(sentTo);
			setCode("");
			setNotice("Yeni bir kod istedik. Geldiyse önceki kod artık geçmez.");
		} catch (error) {
			setProblem(problemText(error));
		} finally {
			setSending(false);
		}
	};

	const setNewPassword = async (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!sentTo) return;
		setBusy(true);
		setProblem(null);
		setNotice(null);
		try {
			const { jwt, user } = await resetPassword(sentTo, code, password);
			useAuthStore.setState({
				jwt,
				user: userFromApi(user),
				isAuthenticated: true,
				error: null,
			});
			router.push(safeRedirect(redirect));
		} catch (error) {
			setProblem(problemText(error));
		} finally {
			setBusy(false);
		}
	};

	const startOver = () => {
		setSentTo(null);
		setCode("");
		setPassword("");
		setProblem(null);
		setNotice(null);
	};

	return (
		<div className="animate-rise mx-auto w-full max-w-md">
			<Link href="/" className="inline-flex items-center gap-3" aria-label="KetaLearn ana sayfa">
				<BrandMark className="size-10" />
				<span className="text-xl font-extrabold tracking-[-0.05em]">KetaLearn</span>
			</Link>
			<Card className="mt-8 overflow-hidden py-0 hover:translate-y-0">
				<div className="bg-accent h-1" aria-hidden="true" />
				<CardContent className="flex flex-col gap-6 px-6 py-8 sm:px-8">
					<div>
						<p className="eyebrow">Şifremi unuttum</p>
						<h1 className="mt-3 text-2xl font-semibold tracking-[-0.04em]">
							{sentTo ? "Kodu gir, yeni şifreni belirle" : "Yeni bir şifre belirle"}
						</h1>
						{sentTo ? (
							<p className="text-muted-foreground mt-3 text-sm leading-relaxed">
								<span className="text-foreground font-semibold wrap-anywhere">{sentTo}</span>{" "}
								adresiyle bir hesap varsa 6 haneli bir kod gönderdik. Kod {EPOSTA_KODU_DAKIKA}{" "}
								dakika geçerli; gelmediyse spam klasörüne bak.
							</p>
						) : (
							<p className="text-muted-foreground mt-3 text-sm leading-relaxed">
								Hesabının e-posta adresini yaz, sana bir kod gönderelim. Google ile kayıt olduysan
								şifre gerekmez: giriş sayfasındaki Google düğmesini kullan.
							</p>
						)}
					</div>

					{sentTo ? (
						<form onSubmit={setNewPassword} className="flex flex-col gap-4">
							<div className="flex flex-col gap-1.5">
								<label htmlFor="sifre-kodu" className="text-sm font-semibold">
									E-postana gelen kod
								</label>
								<input
									id="sifre-kodu"
									name="kod"
									inputMode="numeric"
									autoComplete="one-time-code"
									pattern="[0-9]{6}"
									maxLength={6}
									required
									value={code}
									onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
									aria-invalid={problem ? true : undefined}
									className={`${input} font-mono text-lg tracking-[0.3em] tabular-nums`}
								/>
							</div>
							<PasswordField value={password} onChange={setPassword} />
							<Messages problem={problem} notice={notice} />
							<Button
								type="submit"
								size="lg"
								disabled={busy || code.length !== 6 || password.length < PASSWORD_MIN}
								aria-busy={busy}
								className="rounded-xl"
							>
								{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
								Şifreyi kaydet ve giriş yap
							</Button>
							<div className="flex flex-wrap gap-3">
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
								<Button type="button" variant="ghost" onClick={startOver} disabled={busy}>
									Adresi değiştir
								</Button>
							</div>
						</form>
					) : (
						<form onSubmit={askForCode} noValidate className="flex flex-col gap-4">
							<div className="flex flex-col gap-1.5">
								<label htmlFor="sifre-eposta" className="text-sm font-semibold">
									E-posta adresin
								</label>
								<input
									id="sifre-eposta"
									name="email"
									type="email"
									required
									autoComplete="email"
									value={email}
									onChange={(event) => setEmail(event.target.value)}
									aria-invalid={problem ? true : undefined}
									className={input}
								/>
							</div>
							<Messages problem={problem} />
							<Button
								type="submit"
								size="lg"
								disabled={busy}
								aria-busy={busy}
								className="rounded-xl"
							>
								{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
								Kod gönder
							</Button>
						</form>
					)}

					<p className="text-muted-foreground border-t pt-5 text-center text-sm">
						Şifreni hatırladın mı?{" "}
						<Link
							href={authHref("/giris", redirect)}
							className="text-primary font-semibold hover:underline"
						>
							Giriş yap
						</Link>
					</p>
				</CardContent>
			</Card>
		</div>
	);
}

export default function SifremiUnuttumPage() {
	return (
		<div className="py-2 sm:py-4 lg:py-6">
			<Suspense fallback={null}>
				<ResetContent />
			</Suspense>
		</div>
	);
}
