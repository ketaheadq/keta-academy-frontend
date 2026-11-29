"use client";

import { BookOpen, Loader2, Shield, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { GoogleIcon } from "@/components/ui/brand-icons";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuthError, useAuthLoading, useAuthStore } from "@/stores/auth-store";

const features = [
	{
		id: 1,
		icon: BookOpen,
		title: "1000+ Kursa Erişim",
		description: "YKS, AYT, LGS, KPSS, DGS ve daha fazlası için hazırlanmış kurslar",
	},
	{
		id: 2,
		icon: Trophy,
		title: "İlerlemenizi Takip Edin",
		description:
			"Başarılar kazanın, etkileşimli quizlerle bilginizi test edin ve sertifikalar alın",
	},
	{
		id: 3,
		icon: Users,
		title: "Topluluk Oluşturun",
		description: "Diğer öğrencilerle birlikte öğrenme deneyimi yaşayın",
	},
];

const membershipBenefits = [
	{
		icon: Shield,
		text: "Tüm kurslara ücretsiz erişim",
	},
	{
		icon: BookOpen,
		text: "İlerleme takibi",
	},
	{
		icon: Users,
		text: "Topluluk desteği ve etkileşim",
	},
];

export default function SignUpPage() {
	const { signInWithGoogle, clearError } = useAuthStore();
	const isLoading = useAuthLoading();
	const error = useAuthError();
	const [isSigningUp, setIsSigningUp] = useState(false);

	// Clear error when component mounts
	useEffect(() => {
		clearError();
	}, [clearError]);

	const handleGoogleSignUp = async () => {
		setIsSigningUp(true);
		clearError();

		try {
			await signInWithGoogle();
		} finally {
			setIsSigningUp(false);
		}
	};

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
					<span className="bg-accent text-accent-foreground mt-8 inline-flex items-center gap-2 rounded-md px-3 py-1.5 font-mono text-[0.65rem] font-semibold tracking-[0.14em] uppercase">
						<span className="bg-accent-foreground size-1.5" aria-hidden="true" />
						Ücretsiz başla
					</span>
					<h1 className="mt-4 text-[2.5rem] leading-[1.02] font-semibold tracking-[-0.055em] text-balance sm:text-5xl">
						Öğrenme yolculuğun burada başlar.
					</h1>
					<p className="text-muted-foreground mt-4 max-w-md text-sm leading-relaxed sm:text-base">
						Kaliteli eğitim içeriklerine erişin, ilerlemenizi takip edin ve akademik hedeflerinize
						ulaşın.
					</p>
				</div>

				{/* Desktop brand panel */}
				<aside
					className="hidden overflow-hidden rounded-2xl border border-white/10 bg-[#171a15] p-8 text-[#f7f9f2] lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12"
					aria-label="KetaLearn üyelik avantajları"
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
						<div className="mt-12">
							<span className="bg-accent text-accent-foreground inline-flex items-center gap-2 rounded-md px-3 py-1.5 font-mono text-[0.65rem] font-semibold tracking-[0.14em] uppercase">
								<span className="bg-accent-foreground size-1.5" aria-hidden="true" />
								Ücretsiz başla
							</span>
							<h1 className="mt-6 max-w-xl text-6xl leading-[0.98] font-semibold tracking-[-0.055em] text-balance xl:text-7xl">
								Öğrenme yolculuğun burada başlar.
							</h1>
							<p className="mt-6 max-w-md text-base leading-relaxed text-white/65">
								Kaliteli eğitim içeriklerine erişin, ilerlemenizi takip edin ve akademik
								hedeflerinize ulaşın.
							</p>
						</div>
					</div>

					<ol className="mt-12 divide-y divide-white/10 border-y border-white/10">
						{features.map((feature, index) => {
							const Icon = feature.icon;
							return (
								<li
									key={feature.id}
									className="grid grid-cols-[2rem_1fr_auto] items-start gap-4 py-5"
								>
									<span className="text-accent pt-0.5 font-mono text-sm font-medium">
										0{index + 1}
									</span>
									<div>
										<h2 className="text-base font-semibold tracking-[-0.02em]">{feature.title}</h2>
										<p className="mt-2 text-sm leading-relaxed text-white/60">
											{feature.description}
										</p>
									</div>
									<Icon className="mt-0.5 size-5 text-white/60" aria-hidden="true" />
								</li>
							);
						})}
					</ol>
				</aside>

				{/* Signup card */}
				<div className="mx-auto flex w-full max-w-md flex-col lg:max-w-none">
					<Card
						className="flex-1 rounded-2xl py-0 hover:translate-y-0"
						aria-labelledby="signup-card-title"
					>
						<CardHeader className="border-b px-6 py-7 sm:px-8">
							<p className="eyebrow">Yeni hesap</p>
							<CardTitle
								id="signup-card-title"
								className="mt-3 text-2xl font-semibold tracking-[-0.04em] sm:text-[1.7rem]"
							>
								Hesabınızı oluşturun
							</CardTitle>
							<CardDescription className="mt-3 leading-relaxed">
								KetaLearn&apos;e katılın ve potansiyelinizi açığa çıkarın.
							</CardDescription>
						</CardHeader>
						<CardContent className="flex flex-1 flex-col gap-6 px-6 py-7 sm:px-8 sm:py-8">
							{error && (
								<Alert variant="destructive">
									<AlertDescription>{error}</AlertDescription>
								</Alert>
							)}

							<Button
								type="button"
								onClick={handleGoogleSignUp}
								disabled={isSigningUp || isLoading}
								className="border-border text-foreground hover:bg-secondary bg-card h-12 w-full border"
								variant="outline"
								aria-busy={isSigningUp || isLoading}
							>
								{isSigningUp || isLoading ? (
									<div className="flex items-center space-x-2">
										<Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
										<span>Hesap oluşturuluyor...</span>
									</div>
								) : (
									<div className="flex items-center space-x-3">
										<GoogleIcon size={20} />
										<span className="font-medium">Google ile Kayıt Ol</span>
									</div>
								)}
							</Button>

							<div className="border-border border-t pt-6">
								<h2 className="eyebrow">Neler elde edeceksiniz</h2>
								<ul className="mt-4 space-y-3">
									{membershipBenefits.map((benefit) => {
										const Icon = benefit.icon;
										return (
											<li
												key={benefit.text}
												className="text-muted-foreground flex items-center gap-3 text-sm"
											>
												<Icon className="text-primary size-4 shrink-0" aria-hidden="true" />
												<span>{benefit.text}</span>
											</li>
										);
									})}
								</ul>
							</div>

							<div className="border-border mt-auto border-t pt-6 text-center">
								<p className="text-muted-foreground text-sm">
									Zaten hesabınız var mı?{" "}
									<Link
										href="/giris"
										className="accent-link text-primary inline-block font-semibold"
									>
										Buradan giriş yapın
									</Link>
								</p>
							</div>
						</CardContent>
					</Card>

					<p className="text-muted-foreground mt-6 text-center text-xs leading-relaxed">
						Hesap oluşturarak{" "}
						<Link href="/hizmet-sartlari" className="accent-link text-primary inline-block">
							Hizmet Şartlarımızı
						</Link>{" "}
						ve{" "}
						<Link href="/gizlilik-politikasi" className="accent-link text-primary inline-block">
							Gizlilik Politikamızı
						</Link>{" "}
						kabul etmiş olursunuz
					</p>
				</div>
			</div>
		</div>
	);
}
