"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { type SubmitEvent, useState } from "react";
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
import { type AccountSummary, renameAccount, USERNAME_MAX, usernameProblem } from "@/lib/account";
import { type Hedef, updateProfile } from "@/lib/auth";
import { GRADES, HEDEFLER } from "@/lib/onboarding";
import { useAuthStore } from "@/stores/auth-store";
import { problemText, SettingsSection } from "./settings-section";

const joined = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" });

type Props = Readonly<{
	account: AccountSummary;
	jwt: string;
	onChange: (changes: Partial<AccountSummary>) => void;
}>;

/** Username, and the facts about the account that cannot be changed here. */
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
			<p className="text-muted-foreground mt-4 text-sm">
				E-posta adresi buradan değiştirilemiyor.{" "}
				<Link href="/iletisim" className="text-primary font-semibold hover:underline">
					Bize yaz
				</Link>
			</p>
		</SettingsSection>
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
