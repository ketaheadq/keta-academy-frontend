"use client";

import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GoalStep, GradeStep, StepProgress } from "@/components/onboarding/profile-steps";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { type Hedef, updateProfile } from "@/lib/auth";
import { catalogPath } from "@/lib/catalog";
import { suggestedHedef } from "@/lib/onboarding";
import { useAuthStore } from "@/stores/auth-store";

/** For signed-in students without a grade (older accounts, Google sign-ups): grade, then goal. */
export default function WelcomePage() {
	const router = useRouter();
	const jwt = useAuthStore((state) => state.jwt);
	const user = useAuthStore((state) => state.user);
	const [step, setStep] = useState(1);
	const [sinif, setSinif] = useState<number | null>(user?.sinif ?? null);
	const [hedef, setHedef] = useState<Hedef | null>(user?.hedef ?? null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [hydrated, setHydrated] = useState(false);

	useEffect(() => setHydrated(true), []);

	// The saved session loads after the first render: preselect the current grade and goal then.
	const savedSinif = user?.sinif ?? null;
	const savedHedef = user?.hedef ?? null;
	useEffect(() => {
		if (savedSinif) setSinif((current) => current ?? savedSinif);
		if (savedHedef) setHedef((current) => current ?? savedHedef);
	}, [savedSinif, savedHedef]);

	if (hydrated && !jwt) {
		return (
			<section className="mx-auto max-w-md text-center">
				<h1 className="font-display text-3xl font-extrabold">Önce giriş yap</h1>
				<p className="text-muted-foreground mt-3">
					Sınıfını kaydetmek için hesabına giriş yapmalısın.
				</p>
				<Button asChild size="lg" className="mt-6 rounded-xl">
					<Link href="/giris?redirect=/hosgeldin">Giriş yap</Link>
				</Button>
			</section>
		);
	}

	const save = async () => {
		if (!jwt || !sinif || !hedef) return;
		setBusy(true);
		setError(null);
		try {
			const saved = await updateProfile(jwt, { sinif, hedef });
			useAuthStore.setState((state) => ({
				user: state.user ? { ...state.user, ...saved } : state.user,
			}));
			router.push(catalogPath({ sinif: saved.sinif }));
		} catch {
			setError("Kaydedilemedi. Lütfen tekrar deneyin.");
		} finally {
			setBusy(false);
		}
	};

	return (
		<section
			aria-labelledby="welcome-title"
			className="bg-card mx-auto w-full max-w-xl rounded-3xl border p-6 shadow-[var(--shadow-float)] sm:p-8"
		>
			<h1 id="welcome-title" className="font-display text-3xl font-extrabold tracking-[-0.03em]">
				Hoş geldin{user?.name ? `, ${user.name}` : ""}!
			</h1>
			<p className="text-muted-foreground mt-2">
				İki kısa soru, sonra sana uygun derslere geçelim.
			</p>
			<div className="mt-6">
				<StepProgress step={step} total={2} />
			</div>
			<div className="mt-7">
				{step === 1 ? (
					<GradeStep
						value={sinif}
						onChange={(grade) => {
							setSinif(grade);
							setHedef(suggestedHedef(grade));
						}}
					/>
				) : (
					<GoalStep value={hedef} onChange={setHedef} />
				)}
			</div>
			{error && (
				<Alert variant="destructive" className="mt-5">
					<AlertDescription>{error}</AlertDescription>
				</Alert>
			)}
			<div className="mt-8 flex items-center justify-between gap-3">
				{step === 2 ? (
					<Button type="button" variant="ghost" onClick={() => setStep(1)} className="rounded-xl">
						<ArrowLeft aria-hidden="true" /> Geri
					</Button>
				) : (
					<Link href="/" className="text-muted-foreground text-sm font-semibold hover:underline">
						Şimdilik geç
					</Link>
				)}
				{step === 1 ? (
					<Button type="button" onClick={() => setStep(2)} disabled={!sinif} className="rounded-xl">
						İleri <ArrowRight aria-hidden="true" />
					</Button>
				) : (
					<Button
						type="button"
						onClick={save}
						disabled={!hedef || busy}
						aria-busy={busy}
						className="rounded-xl"
					>
						{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
						Derslerime git
					</Button>
				)}
			</div>
		</section>
	);
}
