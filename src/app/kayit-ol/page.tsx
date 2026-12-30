"use client";

import { ArrowLeft, ArrowRight, BarChart3, BookOpen, ClipboardCheck, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type SubmitEvent, useEffect, useState } from "react";
import { EmailCode } from "@/components/features/settings/email-code";
import { AccountConsentFields, useAccountConsent } from "@/components/onboarding/account-consent";
import { GoalStep, GradeStep, StepProgress } from "@/components/onboarding/profile-steps";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { GoogleIcon } from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import { sendEmailCode } from "@/lib/account";
import { type AuthResponse, type Hedef, userFromApi } from "@/lib/auth";
import { catalogPath } from "@/lib/catalog";
import { HESAP_METNI_SURUMU } from "@/lib/consent";
import { clearDavet, readDavet } from "@/lib/davet";
import { isGmail } from "@/lib/email";
import {
	clearPendingProfile,
	hedefTitle,
	savePendingProfile,
	suggestedHedef,
} from "@/lib/onboarding";
import { PUAN } from "@/lib/puan";
import { authHref, safeRedirect } from "@/lib/redirect";
import { useAuthError, useAuthLoading, useAuthStore } from "@/stores/auth-store";

const benefits = [
	{ icon: BookOpen, text: "5–12. sınıf konu anlatımları, kendi hızında" },
	{ icon: ClipboardCheck, text: "Deneme sınavları ve anında net" },
	{ icon: BarChart3, text: "İlerleme takibi ve konu konu rapor" },
];

/** The API's English sign-up errors, in Turkish. */
function registerError(message: string | undefined) {
	if (!message) return "Kayıt tamamlanamadı. Lütfen tekrar deneyin.";
	if (/already taken/i.test(message)) return "Bu e-posta ya da kullanıcı adı zaten kullanılıyor.";
	if (/password/i.test(message)) return "Şifre en az 6 karakter olmalı.";
	if (/email/i.test(message)) return "Geçerli bir e-posta adresi girin.";
	if (/register action is currently disabled/i.test(message))
		return "Şu anda yeni kayıt alınmıyor.";
	return "Kayıt tamamlanamadı. Bilgileri kontrol edip tekrar deneyin.";
}

const input =
	"bg-background focus-visible:border-primary focus-visible:ring-primary/20 h-12 w-full rounded-xl border px-4 text-base outline-none focus-visible:ring-[3px]";

/** A text field's value from the form, or "" when it is missing. */
function formText(form: FormData, name: string): string {
	const value = form.get(name);
	return typeof value === "string" ? value : "";
}

export default function SignUpPage() {
	const router = useRouter();
	const { signInWithGoogle, clearError } = useAuthStore();
	const isLoading = useAuthLoading();
	const googleError = useAuthError();

	const [step, setStep] = useState(1);
	const [sinif, setSinif] = useState<number | null>(null);
	const [hedef, setHedef] = useState<Hedef | null>(null);
	const [busy, setBusy] = useState(false);
	const [formError, setFormError] = useState<string | null>(null);
	const [confirmEmail, setConfirmEmail] = useState<string | null>(null);
	/** The new account's session and address, while the page asks for the code e-mailed to it. */
	const [verify, setVerify] = useState<{ jwt: string; email: string } | null>(null);
	// A new account always asks; the device memory is only for the login page.
	const consent = useAccountConsent();
	// Read after hydration: the invitation is only known in the browser.
	const [davetli, setDavetli] = useState(false);
	useEffect(() => setDavetli(readDavet() !== null), []);

	useEffect(() => {
		clearError();
	}, [clearError]);

	const pickGrade = (grade: number) => {
		setSinif(grade);
		// Preselect the usual goal for the grade; the student can still change it.
		setHedef(suggestedHedef(grade));
	};

	const coursesUrl = catalogPath({ sinif });
	// Back to the page they came from, if any; else to their grade's courses. Read on click, so
	// the page needs no Suspense boundary for `useSearchParams`.
	const returnTo = () => new URLSearchParams(globalThis.location.search).get("redirect");
	const afterSignUp = () => {
		const from = returnTo();
		return from ? safeRedirect(from) : coursesUrl;
	};

	const handleGoogle = () => {
		if (!sinif || !hedef || !consent.require()) return;
		setBusy(true);
		clearError();
		savePendingProfile({ sinif, hedef });
		try {
			signInWithGoogle(afterSignUp(), false, HESAP_METNI_SURUMU);
		} finally {
			setBusy(false);
		}
	};

	const handleEmail = async (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!sinif || !hedef || !consent.require()) return;
		const form = new FormData(event.currentTarget);
		if (isGmail(formText(form, "email"))) {
			setFormError(
				"Gmail adresinle kayıt için yukarıdaki “Google ile devam et” düğmesini kullan; şifre gerekmez.",
			);
			return;
		}
		setBusy(true);
		setFormError(null);
		try {
			const fields = {
				username: formText(form, "username").trim(),
				email: formText(form, "email").trim(),
				password: formText(form, "password"),
				sinif,
				hedef,
			};
			const register = (extra: object) =>
				fetch("/api/auth/local/register", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ ...fields, ...extra, davet: readDavet() }),
				});
			type RegisterBody = Partial<AuthResponse> & { error?: { message?: string } };
			const read = (res: Response) => res.json().catch(() => ({})) as Promise<RegisterBody>;

			// The accepted account-text version is stored with the account (the API sets the time).
			const response = await register({ onaySurumu: HESAP_METNI_SURUMU });
			const body = await read(response);
			if (!response.ok) {
				setFormError(registerError(body.error?.message));
				return;
			}
			clearPendingProfile();
			clearDavet();
			if (!body.jwt || !body.user) {
				// Email confirmation is on: the account exists but can't sign in yet.
				setConfirmEmail(formText(form, "email"));
				return;
			}
			useAuthStore.setState({
				jwt: body.jwt,
				user: userFromApi(body.user),
				isAuthenticated: true,
			});
			// The account is open either way; a code that could not be sent can be asked for again.
			await sendEmailCode(body.jwt).catch(() => undefined);
			setVerify({ jwt: body.jwt, email: body.user.email });
			// The code step is much shorter than the form it replaces.
			globalThis.scrollTo({ top: 0 });
		} catch {
			setFormError("Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.");
		} finally {
			setBusy(false);
		}
	};

	return (
		<div className="animate-rise mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-12">
			<aside className="lg:pt-6" aria-label="Üyelikle neler gelir">
				<h1 className="font-display text-4xl leading-tight font-extrabold tracking-[-0.03em] text-balance sm:text-5xl">
					Ücretsiz hesabını <span className="text-primary">üç adımda</span> aç.
				</h1>
				<p className="text-muted-foreground mt-4 max-w-md text-lg">
					Sınıfını ve hedefini söyle, sana uygun dersleri ve denemeleri gösterelim.
				</p>
				<ul className="mt-8 hidden space-y-3 sm:block">
					{benefits.map((benefit) => (
						<li key={benefit.text} className="flex items-center gap-3">
							<span className="bg-secondary text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
								<benefit.icon className="size-5" aria-hidden="true" />
							</span>
							<span className="font-medium">{benefit.text}</span>
						</li>
					))}
				</ul>
			</aside>

			<section
				aria-labelledby="signup-title"
				className="bg-card rounded-3xl border p-6 shadow-[var(--shadow-float)] sm:p-8"
			>
				<h2 id="signup-title" className="sr-only">
					Kayıt ol
				</h2>
				{davetli && (
					<p className="bg-accent/15 mb-6 rounded-xl px-4 py-3 text-sm font-semibold">
						Davetle geldin: ilk quizini ya da denemeni bitirince {PUAN.davet} puan kazanırsın.
					</p>
				)}
				<StepProgress step={step} total={3} />

				<div className="mt-7">
					{step === 1 && <GradeStep value={sinif} onChange={pickGrade} />}
					{step === 2 && <GoalStep value={hedef} onChange={setHedef} />}
					{step === 3 && verify && (
						<div className="flex flex-col gap-5">
							<div>
								<p className="font-display text-xl font-bold tracking-[-0.02em]">
									Hesabın açıldı. E-postanı doğrula
								</p>
								<p className="text-muted-foreground mt-1 text-sm">
									Şimdi geçersen sonra Ayarlar'dan doğrulayabilirsin.
								</p>
							</div>
							<EmailCode
								jwt={verify.jwt}
								email={verify.email}
								resend={() => sendEmailCode(verify.jwt)}
								onConfirmed={() => router.push(afterSignUp())}
								onCancel={() => router.push(afterSignUp())}
								cancelLabel="Şimdilik geç"
							/>
						</div>
					)}
					{step === 3 && !confirmEmail && !verify && (
						<div className="flex flex-col gap-5">
							<div>
								<p className="font-display text-xl font-bold tracking-[-0.02em]">
									Hesabını oluştur
								</p>
								<p className="text-muted-foreground mt-1 text-sm">
									{sinif}. sınıf · {hedefTitle(hedef)}
								</p>
							</div>
							{googleError && (
								<Alert variant="destructive">
									<AlertDescription>{googleError}</AlertDescription>
								</Alert>
							)}
							<AccountConsentFields consent={consent} />
							<Button
								type="button"
								variant="outline"
								onClick={handleGoogle}
								disabled={busy || isLoading}
								aria-busy={busy || isLoading}
								className="h-12 w-full rounded-xl"
							>
								<GoogleIcon size={20} />
								Google ile devam et
							</Button>
							<div className="text-muted-foreground flex items-center gap-3 text-sm">
								<span className="h-px flex-1 bg-current/20" />
								<span>ya da e-posta ile</span>
								<span className="h-px flex-1 bg-current/20" />
							</div>
							<form onSubmit={handleEmail} className="flex flex-col gap-4" noValidate={false}>
								{formError && (
									<Alert variant="destructive">
										<AlertDescription>{formError}</AlertDescription>
									</Alert>
								)}
								<div className="flex flex-col gap-1.5">
									<label htmlFor="username" className="text-sm font-semibold">
										Kullanıcı adı
									</label>
									<input
										id="username"
										name="username"
										required
										minLength={3}
										autoComplete="username"
										className={input}
									/>
								</div>
								<div className="flex flex-col gap-1.5">
									<label htmlFor="email" className="text-sm font-semibold">
										E-posta
									</label>
									<input
										id="email"
										name="email"
										type="email"
										required
										autoComplete="email"
										className={input}
									/>
								</div>
								<div className="flex flex-col gap-1.5">
									<label htmlFor="password" className="text-sm font-semibold">
										Şifre
									</label>
									<input
										id="password"
										name="password"
										type="password"
										required
										minLength={6}
										autoComplete="new-password"
										aria-describedby="password-hint"
										className={input}
									/>
									<p id="password-hint" className="text-muted-foreground text-xs">
										En az 6 karakter.
									</p>
								</div>
								<Button
									type="submit"
									size="lg"
									disabled={busy}
									aria-busy={busy}
									className="rounded-xl"
								>
									{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
									Kayıt ol
								</Button>
							</form>
						</div>
					)}
					{step === 3 && confirmEmail && (
						<output className="flex flex-col gap-2">
							<span className="font-display text-xl font-bold">E-postanı kontrol et</span>
							<span className="text-muted-foreground">
								{confirmEmail} adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıkladıktan
								sonra giriş yapabilirsin.
							</span>
							<Link
								href="/giris"
								onNavigate={(event) => {
									event.preventDefault();
									router.push(authHref("/giris", returnTo()));
								}}
								className="text-primary mt-2 font-semibold hover:underline"
							>
								Giriş sayfasına git
							</Link>
						</output>
					)}
				</div>

				{!confirmEmail && !verify && (
					<div className="mt-8 flex items-center justify-between gap-3">
						{step > 1 ? (
							<Button
								type="button"
								variant="ghost"
								onClick={() => setStep(step - 1)}
								className="rounded-xl"
							>
								<ArrowLeft aria-hidden="true" /> Geri
							</Button>
						) : (
							<span />
						)}
						{step < 3 && (
							<Button
								type="button"
								onClick={() => setStep(step + 1)}
								disabled={step === 1 ? !sinif : !hedef}
								className="rounded-xl"
							>
								İleri <ArrowRight aria-hidden="true" />
							</Button>
						)}
					</div>
				)}

				{!verify && (
					<p className="text-muted-foreground mt-6 border-t pt-5 text-center text-sm">
						Zaten hesabın var mı?{" "}
						<Link
							href="/giris"
							onNavigate={(event) => {
								event.preventDefault();
								router.push(authHref("/giris", returnTo()));
							}}
							className="text-primary font-semibold hover:underline"
						>
							Giriş yap
						</Link>
					</p>
				)}
			</section>
		</div>
	);
}
