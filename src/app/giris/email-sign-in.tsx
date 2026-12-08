"use client";

import { Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { convertStrapiUser, type StrapiAuthResponse } from "@/lib/auth";
import { useAuthStore } from "@/stores/auth-store";

/** Sign-in goes to this site's own API. */
const STRAPI_URL = "";

const input =
	"bg-background focus-visible:border-primary focus-visible:ring-primary/20 h-12 w-full rounded-xl border px-4 text-base outline-none focus-visible:ring-[3px]";

type Problem = { message: string; unconfirmed?: boolean };

/** Strapi's English sign-in errors, in Turkish. */
function signInProblem(status: number, message: string | undefined): Problem {
	if (status === 429)
		return { message: "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene." };
	if (message && /not confirmed/i.test(message)) {
		return {
			message: "E-posta adresini henüz doğrulamadın. Gelen kutundaki bağlantıya tıkla.",
			unconfirmed: true,
		};
	}
	if (message && /blocked/i.test(message)) {
		return { message: "Bu hesap kullanıma kapatılmış. Bize iletişim sayfasından ulaş." };
	}
	return { message: "E-posta, kullanıcı adı ya da şifre hatalı." };
}

/** Only paths on this site, so a crafted `?redirect=` cannot send someone elsewhere. */
function safeRedirect(redirect: string | null): string {
	if (redirect?.startsWith("/") && !redirect.startsWith("//") && !redirect.startsWith("/\\")) {
		return redirect;
	}
	return "/";
}

/** Sign-in for accounts made with e-mail and password on /kayit-ol (Strapi `auth/local`). */
export function EmailSignIn({ redirect }: Readonly<{ redirect: string | null }>) {
	const router = useRouter();
	const [identifier, setIdentifier] = useState("");
	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<Problem | null>(null);
	const [resent, setResent] = useState<"sent" | "failed" | null>(null);

	const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setBusy(true);
		setProblem(null);
		setResent(null);
		try {
			const response = await fetch(`${STRAPI_URL}/api/auth/local`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ identifier: identifier.trim(), password }),
			});
			const body = (await response.json().catch(() => ({}))) as Partial<StrapiAuthResponse> & {
				error?: { message?: string };
			};
			if (!response.ok || !body.jwt || !body.user) {
				setProblem(signInProblem(response.status, body.error?.message));
				return;
			}
			useAuthStore.setState({
				jwt: body.jwt,
				user: convertStrapiUser(body.user),
				isAuthenticated: true,
				error: null,
			});
			router.push(safeRedirect(redirect));
		} catch {
			setProblem({
				message: "Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.",
			});
		} finally {
			setBusy(false);
		}
	};

	const resendConfirmation = async () => {
		setResent(null);
		try {
			const response = await fetch(`${STRAPI_URL}/api/auth/send-email-confirmation`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ email: identifier.trim() }),
			});
			setResent(response.ok ? "sent" : "failed");
		} catch {
			setResent("failed");
		}
	};

	const canResend = problem?.unconfirmed && identifier.includes("@");

	return (
		<form onSubmit={handleSubmit} className="flex flex-col gap-4">
			<AnimatePresence initial={false}>
				{problem && (
					<m.div
						initial={{ opacity: 0, y: -6 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0 }}
					>
						<Alert variant="destructive">
							<AlertDescription className="flex flex-col items-start gap-2">
								<span>{problem.message}</span>
								{canResend && resent !== "sent" && (
									<button
										type="button"
										onClick={resendConfirmation}
										className="cursor-pointer font-semibold underline underline-offset-2"
									>
										Doğrulama e-postasını yeniden gönder
									</button>
								)}
								{resent === "failed" && (
									<span>E-posta gönderilemedi. Biraz sonra tekrar dene.</span>
								)}
							</AlertDescription>
						</Alert>
					</m.div>
				)}
			</AnimatePresence>
			{resent === "sent" && (
				<p
					role="status"
					className="bg-secondary flex items-start gap-2 rounded-xl px-4 py-3 text-sm"
				>
					<MailCheck className="text-primary mt-0.5 size-4 shrink-0" aria-hidden="true" />
					Doğrulama bağlantısını {identifier.trim()} adresine yeniden gönderdik.
				</p>
			)}
			<div className="flex flex-col gap-1.5">
				<label htmlFor="identifier" className="text-sm font-semibold">
					E-posta ya da kullanıcı adı
				</label>
				<input
					id="identifier"
					name="identifier"
					required
					autoComplete="username"
					value={identifier}
					onChange={(event) => setIdentifier(event.target.value)}
					aria-invalid={problem ? true : undefined}
					className={input}
				/>
			</div>
			<div className="flex flex-col gap-1.5">
				<label htmlFor="password" className="text-sm font-semibold">
					Şifre
				</label>
				<div className="relative">
					<input
						id="password"
						name="password"
						type={showPassword ? "text" : "password"}
						required
						autoComplete="current-password"
						value={password}
						onChange={(event) => setPassword(event.target.value)}
						aria-invalid={problem ? true : undefined}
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
			</div>
			<Button type="submit" size="lg" disabled={busy} aria-busy={busy} className="rounded-xl">
				{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
				E-posta ile giriş yap
			</Button>
		</form>
	);
}
