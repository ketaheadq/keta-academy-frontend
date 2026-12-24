"use client";

import { AlertCircle, CheckCircle, Loader2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useEffect } from "react";
import { BrandMark } from "@/components/ui/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { authHref } from "@/lib/redirect";
import { useAuthStore } from "@/stores/auth-store";

interface CallbackStateCardProps {
	eyebrow: string;
	title: string;
	description: ReactNode;
	icon: LucideIcon;
	tone: "accent" | "destructive";
	actions?: ReactNode;
	busy?: boolean;
}

function CallbackStateCard({
	eyebrow,
	title,
	description,
	icon: Icon,
	tone,
	actions,
	busy = false,
}: Readonly<CallbackStateCardProps>) {
	const isError = tone === "destructive";

	return (
		<div className="animate-rise mx-auto w-full max-w-md py-2 sm:py-4">
			<div className="mb-7 flex items-center justify-between gap-4">
				<Link href="/" className="inline-flex items-center gap-3" aria-label="KetaLearn ana sayfa">
					<BrandMark className="size-10" />
					<span className="text-xl font-extrabold tracking-[-0.05em]">KetaLearn</span>
				</Link>
				<span className="text-muted-foreground font-mono text-[0.6rem] tracking-[0.16em] uppercase">
					Güvenli üyelik
				</span>
			</div>

			<Card
				className="overflow-hidden py-0"
				role={isError ? "alert" : "status"}
				aria-live={isError ? "assertive" : "polite"}
				aria-atomic="true"
				aria-busy={busy || undefined}
			>
				<div className={isError ? "bg-destructive h-1" : "bg-accent h-1"} aria-hidden="true" />
				<CardContent className="px-6 py-9 text-center sm:px-8 sm:py-10">
					<p className="text-muted-foreground font-mono text-[0.65rem] font-medium tracking-[0.18em] uppercase">
						{eyebrow}
					</p>
					<div
						className={
							isError
								? "bg-destructive/10 text-destructive border-destructive/20 mx-auto mt-7 flex size-16 items-center justify-center rounded-2xl border"
								: "bg-accent text-accent-foreground mx-auto mt-7 flex size-16 items-center justify-center rounded-2xl"
						}
					>
						<Icon className={busy ? "size-7 animate-spin" : "size-7"} aria-hidden="true" />
					</div>
					<h1 className="mt-6 text-3xl font-semibold tracking-[-0.045em] text-balance">{title}</h1>
					<p className="text-muted-foreground mt-3 text-sm leading-relaxed">{description}</p>
					{actions && <div className="mt-8 grid gap-3">{actions}</div>}
				</CardContent>
			</Card>
			<p className="text-muted-foreground mt-6 text-center font-mono text-[0.6rem] tracking-[0.14em] uppercase">
				KetaLearn / Kimlik doğrulama
			</p>
		</div>
	);
}

function AuthCallbackContent() {
	const searchParams = useSearchParams();
	const { handleAuthRedirect, error, isLoading } = useAuthStore();

	useEffect(() => {
		const processCallback = async () => {
			// Check if we have any parameters (error or success)
			const hasParams = searchParams.toString().length > 0;

			if (!hasParams) {
				console.error("No parameters found in callback URL");
				return;
			}

			// Process the authentication with all search parameters
			await handleAuthRedirect(searchParams);
		};

		void processCallback();
	}, [searchParams, handleAuthRedirect]);

	if (error) {
		return (
			<CallbackStateCard
				eyebrow="Giriş hatası"
				title="Giriş Başarısız"
				description={error}
				icon={AlertCircle}
				tone="destructive"
				actions={
					<>
						<Button
							type="button"
							size="lg"
							onClick={() => {
								globalThis.location.href = authHref(
									"/giris",
									sessionStorage.getItem("auth_redirect"),
								);
							}}
							className="w-full"
						>
							Tekrar Deneyin
						</Button>
						<Button
							type="button"
							size="lg"
							variant="outline"
							onClick={() => {
								globalThis.location.href = "/";
							}}
							className="w-full"
						>
							Ana Sayfaya Dön
						</Button>
					</>
				}
			/>
		);
	}

	if (isLoading) {
		return (
			<CallbackStateCard
				eyebrow="Kimlik doğrulanıyor"
				title="Giriş Yapılıyor..."
				description="Hesabınız doğrulanıyor, lütfen bekleyin."
				icon={Loader2}
				tone="accent"
				busy
			/>
		);
	}

	// Success state (this should be brief as user gets redirected)
	return (
		<CallbackStateCard
			eyebrow="Giriş tamamlandı"
			title="Giriş Başarılı!"
			description="Yönlendiriliyorsunuz..."
			icon={CheckCircle}
			tone="accent"
		/>
	);
}

export default function AuthCallbackPage() {
	return (
		<Suspense
			fallback={
				<CallbackStateCard
					eyebrow="Sayfa hazırlanıyor"
					title="Giriş kontrol ediliyor"
					description="Güvenli bağlantınız doğrulanıyor, lütfen bekleyin."
					icon={Loader2}
					tone="accent"
					busy
				/>
			}
		>
			<AuthCallbackContent />
		</Suspense>
	);
}
