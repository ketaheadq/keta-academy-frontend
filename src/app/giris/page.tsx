"use client";

import { BookOpen, Loader2, Shield, Users } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AccountConsentFields, useAccountConsent } from "@/components/onboarding/account-consent";
import { LoadingRegion, SignInSkeleton } from "@/components/shared/loading-skeletons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { GoogleIcon } from "@/components/ui/brand-icons";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { userFromApi } from "@/lib/auth";
import { HESAP_METNI_SURUMU } from "@/lib/consent";
import { authHref, safeRedirect } from "@/lib/redirect";
import { useAuthError, useAuthLoading, useAuthStore } from "@/stores/auth-store";
import { demoSignIn } from "./actions";
import { EmailSignIn } from "./email-sign-in";

const loginBenefits = [
	{
		icon: Shield,
		text: "Güvenli ve şifrelenmiş kimlik doğrulama",
	},
	{
		icon: Users,
		text: "Google ile tek tıkla ya da e-postanla giriş",
	},
	{
		icon: BookOpen,
		text: "İlerlemenizi tüm cihazlarda senkronize edin",
	},
];

function LoginContent() {
	const { signInWithGoogle, clearError } = useAuthStore();
	const searchParams = useSearchParams();
	const router = useRouter();
	const isLoading = useAuthLoading();
	const error = useAuthError();
	const [isSigningIn, setIsSigningIn] = useState(false);
	const [demoError, setDemoError] = useState(false);
	// Google creates the account on a first sign-in, so the login page asks too; a browser
	// that already agreed to the current texts is not asked again.
	const consent = useAccountConsent({ remember: true });

	const redirect = searchParams.get("redirect");
	const mobile = searchParams.get("mobile");
	const isMobileFlow = mobile === "true";

	// mobile=true: an app opened this page in its browser. Once the account texts are agreed
	// (now, or earlier in this browser), go straight on to Google without another tap.
	const mobileReady = isMobileFlow && Boolean(redirect) && consent.skip;
	useEffect(() => {
		clearError();

		if (mobileReady && redirect) {
			const googleUrl = `/api/auth/google?redirect=${encodeURIComponent(redirect)}&mobile=true&onay=${HESAP_METNI_SURUMU}`;
			// Small delay so user sees the loading state, then redirect
			const timer = setTimeout(() => {
				window.location.href = googleUrl;
			}, 300);
			return () => clearTimeout(timer);
		}
	}, [mobileReady, redirect, clearError]);

	const handleGoogleSignIn = () => {
		if (!consent.require()) return;
		setIsSigningIn(true);
		clearError();
		try {
			signInWithGoogle(redirect, isMobileFlow, HESAP_METNI_SURUMU);
		} finally {
			setIsSigningIn(false);
		}
	};

	const handleDemoSignIn = async () => {
		setIsSigningIn(true);
		setDemoError(false);
		try {
			const session = await demoSignIn();
			if (!session) throw new Error("Demo login failed");
			const { jwt, user } = session;
			useAuthStore.setState({ jwt, user: userFromApi(user), isAuthenticated: true });
			router.push(redirect ? safeRedirect(redirect) : "/kurslar/demo-kesirler");
		} catch {
			setDemoError(true);
		} finally {
			setIsSigningIn(false);
		}
	};

	// Mobile flow, texts not agreed yet in this browser: ask before going to Google.
	if (isMobileFlow && !consent.skip) {
		return (
			<div className="animate-rise mx-auto w-full max-w-md">
				<Link href="/" className="inline-flex items-center gap-3" aria-label="KetaLearn ana sayfa">
					<BrandMark className="size-10" />
					<span className="text-xl font-extrabold tracking-[-0.05em]">KetaLearn</span>
				</Link>
				<Card className="mt-8 overflow-hidden py-0">
					<div className="bg-accent h-1" aria-hidden="true" />
					<CardContent className="flex flex-col gap-5 px-6 py-8 sm:px-8">
						<div>
							<p className="eyebrow">Google ile devam et</p>
							<h1 className="mt-3 text-2xl font-semibold tracking-[-0.04em]">Hesabına bağlan</h1>
						</div>
						{error && (
							<Alert variant="destructive">
								<AlertDescription>{error}</AlertDescription>
							</Alert>
						)}
						<AccountConsentFields
							consent={consent}
							note="Google ile ilk girişinde hesabın oluşturulur. Devam etmeden önce:"
						/>
						<Button
							type="button"
							size="lg"
							onClick={() => consent.require()}
							className="w-full rounded-xl"
						>
							<GoogleIcon size={20} />
							Google ile devam et
						</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	// Mobile flow: show a loading state while the automatic redirect is prepared.
	if (isMobileFlow) {
		return (
			<div className="animate-rise mx-auto w-full max-w-md">
				<Link href="/" className="inline-flex items-center gap-3" aria-label="KetaLearn ana sayfa">
					<BrandMark className="size-10" />
					<span className="text-xl font-extrabold tracking-[-0.05em]">KetaLearn</span>
				</Link>
				<Card className="mt-8 overflow-hidden py-0" aria-busy="true">
					<div className="bg-accent h-1" aria-hidden="true" />
					<CardContent className="px-6 py-10 text-center sm:px-8">
						<p className="eyebrow">Güvenli yönlendirme</p>
						<div className="bg-accent text-accent-foreground mx-auto mt-7 flex size-16 items-center justify-center rounded-2xl">
							<Loader2 className="size-7 animate-spin" aria-hidden="true" />
						</div>
						<h1 className="mt-6 text-2xl font-semibold tracking-[-0.04em]">Giriş yapılıyor</h1>
						<p
							className="text-muted-foreground mt-3 leading-relaxed"
							role="status"
							aria-live="polite"
						>
							Google&apos;a yönlendiriliyorsunuz...
						</p>
						{error && (
							<Alert variant="destructive" className="mt-6 text-left">
								<AlertDescription>{error}</AlertDescription>
							</Alert>
						)}
					</CardContent>
				</Card>
			</div>
		);
	}

	// Normal web login UI
	return (
		<div className="animate-rise mx-auto w-full max-w-6xl">
			<div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-stretch lg:gap-12 xl:gap-16">
				{/* Compact mobile introduction */}
				<div className="lg:hidden">
					<Link
						href="/"
						className="inline-flex items-center gap-3"
						aria-label="KetaLearn ana sayfa"
					>
						<BrandMark className="size-10" />
						<span className="text-xl font-extrabold tracking-[-0.05em]">KetaLearn</span>
					</Link>
					<p className="eyebrow mt-8">Üye girişi</p>
					<h1 className="mt-3 text-[2.5rem] leading-[1.02] font-semibold tracking-[-0.055em] text-balance sm:text-5xl">
						Tekrar hoş geldin.
					</h1>
					<p className="text-muted-foreground mt-4 max-w-md text-sm leading-relaxed sm:text-base">
						Derslerinize erişin, ilerlemenizi takip edin ve öğrenmeye kaldığınız yerden devam edin.
					</p>
				</div>

				{/* Desktop brand panel */}
				<aside
					className="bg-card relative hidden overflow-hidden rounded-[2rem] border p-8 shadow-[var(--shadow-float)] lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12"
					aria-label="KetaLearn giriş avantajları"
				>
					<div>
						<Link
							href="/"
							className="inline-flex items-center gap-3"
							aria-label="KetaLearn ana sayfa"
						>
							<BrandMark className="size-11" />
							<span className="text-2xl font-extrabold tracking-[-0.05em]">KetaLearn</span>
						</Link>
						<div className="mt-14">
							<p className="text-primary font-mono text-[0.65rem] font-medium tracking-[0.2em] uppercase">
								KetaLearn / Üye girişi
							</p>
							<h1 className="mt-6 max-w-xl text-6xl leading-[0.98] font-semibold tracking-[-0.055em] text-balance xl:text-7xl">
								Tekrar hoş geldin.
							</h1>
							<p className="text-muted-foreground mt-6 max-w-md text-base leading-relaxed">
								Derslerinize erişin, ilerlemenizi takip edin ve öğrenmeye kaldığınız yerden devam
								edin.
							</p>
						</div>
					</div>

					<div className="mt-12">
						<ul className="divide-y border-y">
							{loginBenefits.map((benefit) => {
								const Icon = benefit.icon;
								return (
									<li key={benefit.text} className="flex items-center gap-4 py-4">
										<span className="bg-secondary flex size-9 shrink-0 items-center justify-center rounded-full">
											<Icon className="text-primary size-4" aria-hidden="true" />
										</span>
										<span className="text-muted-foreground text-sm leading-relaxed">
											{benefit.text}
										</span>
									</li>
								);
							})}
						</ul>
						<p className="text-muted-foreground mt-7 flex items-center gap-3 font-mono text-[0.65rem] tracking-[0.12em] uppercase">
							<span className="bg-accent size-1.5 shrink-0" aria-hidden="true" />
							<span>Tek hesapla. Her cihazda senkronize.</span>
						</p>
					</div>
				</aside>

				{/* Login card */}
				<div className="mx-auto flex w-full max-w-md flex-col lg:max-w-none">
					<Card
						className="flex-1 rounded-2xl py-0 hover:translate-y-0"
						aria-labelledby="login-card-title"
					>
						<CardHeader className="border-b px-6 py-7 sm:px-8">
							<p className="eyebrow">Hesabına dön</p>
							<CardTitle
								id="login-card-title"
								className="mt-3 text-2xl font-semibold tracking-[-0.04em] sm:text-[1.7rem]"
							>
								KetaLearn&apos;e giriş
							</CardTitle>
							<CardDescription className="mt-3 leading-relaxed">
								Derslerinize erişin, ilerlemenizi takip edin ve öğrenmeye devam edin.
							</CardDescription>
						</CardHeader>
						<CardContent className="flex flex-1 flex-col gap-6 px-6 py-7 sm:px-8 sm:py-8">
							{process.env.NEXT_PUBLIC_KETA_DEMO_LOGIN === "true" && (
								<>
									<Button
										type="button"
										size="lg"
										className="w-full"
										disabled={isSigningIn}
										onClick={handleDemoSignIn}
										aria-busy={isSigningIn}
									>
										Demo öğrenciyle giriş yap
									</Button>
									{demoError && (
										<p role="alert" className="text-destructive text-sm">
											Demo öğrenciyle giriş yapılamadı.
										</p>
									)}
								</>
							)}
							{error && (
								<Alert variant="destructive">
									<AlertDescription>{error}</AlertDescription>
								</Alert>
							)}

							<AccountConsentFields
								consent={consent}
								note="Google ile ilk girişinde hesabın oluşturulur. Devam etmeden önce:"
							/>
							<Button
								type="button"
								onClick={handleGoogleSignIn}
								disabled={isSigningIn || isLoading}
								className="border-border text-foreground hover:bg-secondary bg-card h-12 w-full border"
								variant="outline"
								aria-busy={isSigningIn || isLoading}
							>
								{isSigningIn || isLoading ? (
									<div className="flex items-center space-x-2">
										<Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
										<span>Giriş yapılıyor...</span>
									</div>
								) : (
									<div className="flex items-center space-x-3">
										<GoogleIcon size={20} />
										<span className="font-medium">Google ile Devam Et</span>
									</div>
								)}
							</Button>

							<div className="relative py-1 text-center">
								<div className="absolute inset-0 flex items-center" aria-hidden="true">
									<div className="border-border w-full border-t" />
								</div>
								<span className="text-muted-foreground bg-card relative px-3 font-mono text-[0.65rem] tracking-[0.12em] uppercase">
									ya da e-posta ile
								</span>
							</div>
							<EmailSignIn redirect={redirect} />

							<div className="border-border mt-auto border-t pt-6 text-center">
								<p className="text-muted-foreground text-sm">
									Hesabınız yok mu?{" "}
									<Link
										href={authHref("/kayit-ol", redirect)}
										className="accent-link text-primary inline-block font-semibold"
									>
										Buradan kayıt olun
									</Link>
								</p>
							</div>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
}

export default function LoginPage() {
	return (
		<div className="py-2 sm:py-4 lg:py-6">
			<Suspense
				fallback={
					<LoadingRegion label="Giriş formu yükleniyor">
						<SignInSkeleton />
					</LoadingRegion>
				}
			>
				<LoginContent />
			</Suspense>
		</div>
	);
}
