"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DeleteAccount } from "@/components/features/settings/delete-account";
import { PasswordForm } from "@/components/features/settings/password-form";
import { Appearance, PrivacyAndData } from "@/components/features/settings/preferences";
import { AccountDetails, GradeAndGoal } from "@/components/features/settings/profile-settings";
import { SettingsSection } from "@/components/features/settings/settings-section";
import { BreadcrumbNav } from "@/components/layout/breadcrum-nav";
import { LoadingRegion } from "@/components/shared/loading-skeletons";
import { PageHeader } from "@/components/shared/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { type AccountSummary, getAccount } from "@/lib/account";
import { clearPendingProfile } from "@/lib/onboarding";
import { clearSavedReports } from "@/lib/saved-reports";
import { useAuthStore } from "@/stores/auth-store";

const BREADCRUMBS = [{ label: "Ayarlar", href: "/ayarlar" }];

/** The member's settings: account, grade and goal, password, theme, privacy, and deleting the account. */
export default function AyarlarPage() {
	const jwt = useAuthStore((state) => state.jwt);
	const signOut = useAuthStore((state) => state.signOut);
	const refreshUser = useAuthStore((state) => state.refreshUser);
	// The saved session is read in the browser only: render nothing member-specific before that.
	const [hydrated, setHydrated] = useState(false);
	const [account, setAccount] = useState<AccountSummary | null>(null);
	const [failed, setFailed] = useState(false);
	const [deleted, setDeleted] = useState(false);

	useEffect(() => setHydrated(true), []);

	const load = useCallback(async () => {
		if (!jwt) return;
		setFailed(false);
		try {
			setAccount(await getAccount(jwt));
		} catch (error) {
			// A refused token: let the store forget the session, and the sign-in prompt shows.
			if ((error as { status?: number }).status === 401) await refreshUser();
			else setFailed(true);
		}
	}, [jwt, refreshUser]);

	useEffect(() => {
		void load();
	}, [load]);

	const handleDeleted = () => {
		setDeleted(true);
		// Nothing of the account stays in this browser either.
		clearSavedReports();
		clearPendingProfile();
		useAuthStore.setState({ user: null, jwt: null, isAuthenticated: false, error: null });
		// The delete button sits at the foot of a long page; the confirmation is a short one.
		window.scrollTo(0, 0);
	};

	if (deleted) {
		return (
			<section className="mx-auto max-w-md py-10 text-center" aria-live="polite">
				<h1 className="font-display text-3xl font-extrabold tracking-[-0.03em]">Hesabın silindi</h1>
				<p className="text-muted-foreground mt-3 leading-relaxed">
					Hesabın ve hesabındaki bilgiler kalıcı olarak silindi. Seni yeniden görmek isteriz.
				</p>
				<Button asChild size="lg" className="mt-6">
					{/* A full page load, so nothing of the old session is left in memory. */}
					<a href="/">Ana sayfaya dön</a>
				</Button>
			</section>
		);
	}

	if (!hydrated) return <SettingsSkeleton />;

	if (!jwt) {
		return (
			<>
				<BreadcrumbNav breadcrumbs={BREADCRUMBS} />
				<PageHeader
					title="Ayarlar"
					description="Hesap ayarlarını görmek için KetaLearn hesabına giriş yap."
					actions={
						<Button asChild size="lg">
							<Link href="/giris?redirect=/ayarlar">Giriş yap</Link>
						</Button>
					}
				/>
			</>
		);
	}

	if (failed) {
		return (
			<>
				<BreadcrumbNav breadcrumbs={BREADCRUMBS} />
				<PageHeader title="Ayarlar" />
				<Alert variant="destructive" className="max-w-3xl">
					<AlertDescription>
						<p>Ayarların yüklenemedi. Bağlantını kontrol edip tekrar dene.</p>
						<Button type="button" variant="outline" size="sm" onClick={load} className="mt-2">
							Tekrar dene
						</Button>
					</AlertDescription>
				</Alert>
			</>
		);
	}

	if (!account) return <SettingsSkeleton />;

	const update = (changes: Partial<AccountSummary>) =>
		setAccount((current) => (current ? { ...current, ...changes } : current));

	return (
		<>
			<BreadcrumbNav breadcrumbs={BREADCRUMBS} />
			<PageHeader title="Ayarlar" description="Hesabın, tercihlerin ve verilerin tek yerde." />
			<div className="after-skeleton flex max-w-3xl flex-col gap-5">
				{account.demo && (
					<Alert>
						<AlertDescription>
							Demo hesabındasın: kullanıcı adı, şifre ve hesap silme bu hesapta kapalı.
						</AlertDescription>
					</Alert>
				)}
				<AccountDetails account={account} jwt={jwt} onChange={update} />
				<GradeAndGoal account={account} jwt={jwt} onChange={update} />
				<PasswordForm account={account} jwt={jwt} />
				<Appearance />
				<PrivacyAndData jwt={jwt} />
				<SettingsSection
					id="ayar-oturum"
					title="Oturum"
					description="Bu tarayıcıdaki oturumunu kapatır. Derslerin ve sonuçların hesabında kalır."
				>
					<Button type="button" variant="outline" onClick={signOut}>
						<LogOut aria-hidden="true" />
						Çıkış yap
					</Button>
				</SettingsSection>
				<DeleteAccount account={account} jwt={jwt} onDeleted={handleDeleted} />
			</div>
		</>
	);
}

/** The page's shape while the session and the account load: a title and a few blocks. */
function SettingsSkeleton() {
	return (
		<LoadingRegion label="Ayarlar yükleniyor">
			<Skeleton className="mb-3 h-10 w-48" />
			<Skeleton className="mb-10 h-5 w-72 max-w-full" />
			<div className="flex max-w-3xl flex-col gap-5">
				<Skeleton className="h-56 rounded-2xl" />
				<Skeleton className="h-44 rounded-2xl" />
				<Skeleton className="h-44 rounded-2xl" />
			</div>
		</LoadingRegion>
	);
}
