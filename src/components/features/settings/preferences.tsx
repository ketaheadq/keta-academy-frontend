"use client";

import { Download, Loader2, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useTheme } from "@/components/theme/theme-provider";
import { Button } from "@/components/ui/button";
import { downloadAccountData } from "@/lib/account";
import { openCerezTercihleri } from "@/lib/consent";
import { cn } from "@/lib/utils";
import { problemText, SettingsSection } from "./settings-section";

const THEMES = [
	{ value: "light", label: "Açık", icon: Sun },
	{ value: "dark", label: "Koyu", icon: Moon },
] as const;

/** Light or dark, kept in this browser (the same switch as the one in the header). */
export function Appearance() {
	const { theme, toggleTheme } = useTheme();
	return (
		<SettingsSection
			id="ayar-gorunum"
			title="Görünüm"
			description="Tema seçimin bu tarayıcıda saklanır."
		>
			<div className="bg-secondary inline-flex gap-1 rounded-full p-1">
				{THEMES.map(({ value, label, icon: Icon }) => (
					<button
						key={value}
						type="button"
						aria-pressed={theme === value}
						onClick={() => {
							if (theme !== value) toggleTheme();
						}}
						className={cn(
							"focus-visible:ring-ring/40 flex h-10 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-semibold outline-none focus-visible:ring-[3px]",
							theme === value
								? "bg-card text-foreground shadow-sm"
								: "text-muted-foreground hover:text-foreground",
						)}
					>
						<Icon className="size-4" aria-hidden="true" />
						{label}
					</button>
				))}
			</div>
		</SettingsSection>
	);
}

/** Cookie preferences, a copy of the member's own data, and the texts they agreed to. */
export function PrivacyAndData({ jwt }: Readonly<{ jwt: string }>) {
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);

	const download = async () => {
		setBusy(true);
		setProblem(null);
		try {
			const url = URL.createObjectURL(await downloadAccountData(jwt));
			const link = document.createElement("a");
			link.href = url;
			link.download = "ketalearn-verilerim.json";
			link.click();
			URL.revokeObjectURL(url);
		} catch (error) {
			setProblem(problemText(error));
		} finally {
			setBusy(false);
		}
	};

	return (
		<SettingsSection id="ayar-gizlilik" title="Gizlilik ve veriler">
			<div className="flex flex-col divide-y">
				<div className="flex flex-col gap-3 pb-5 sm:flex-row sm:items-center sm:justify-between">
					<div className="max-w-prose">
						<h3 className="font-semibold">Verilerimi indir</h3>
						<p className="text-muted-foreground mt-0.5 text-sm leading-relaxed">
							Hesap bilgilerin, ders ilerlemen, puanların, deneme sonuçların ve formlarda bıraktığın
							bilgiler tek bir JSON dosyasında.
						</p>
						{problem && (
							<p role="alert" className="text-destructive mt-2 text-sm">
								{problem}
							</p>
						)}
					</div>
					<Button
						type="button"
						variant="outline"
						onClick={download}
						disabled={busy}
						aria-busy={busy}
						className="shrink-0"
					>
						{busy ? (
							<Loader2 className="animate-spin" aria-hidden="true" />
						) : (
							<Download aria-hidden="true" />
						)}
						Dosyayı indir
					</Button>
				</div>
				<div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
					<div className="max-w-prose">
						<h3 className="font-semibold">Çerez tercihleri</h3>
						<p className="text-muted-foreground mt-0.5 text-sm leading-relaxed">
							Çerezlere verdiğin izni istediğin zaman değiştirebilirsin.
						</p>
					</div>
					<Button
						type="button"
						variant="outline"
						onClick={openCerezTercihleri}
						className="shrink-0"
					>
						Tercihleri aç
					</Button>
				</div>
				<p className="text-muted-foreground pt-5 text-sm">
					<Link href="/gizlilik-politikasi" className="text-primary font-semibold hover:underline">
						Gizlilik Politikası
					</Link>
					{" · "}
					<Link href="/hizmet-sartlari" className="text-primary font-semibold hover:underline">
						Hizmet Şartları
					</Link>
				</p>
			</div>
		</SettingsSection>
	);
}
