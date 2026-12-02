"use client";

import { Check } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { HESAP_METNI_SURUMU, saveHesapOnayi, useHesapOnayi } from "@/lib/consent";
import { EASE_OUT } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The two statements an account needs before it is created (email sign-up, or Google, which
 * creates the account on first sign-in):
 *
 * - Hizmet Şartları: a contract, so it is accepted ("okudum ve kabul ediyorum").
 * - Aydınlatma metni: information, never "accepted"; per KVKK decision 2026/347 the statement
 *   is "okudum ve anladım". No açık rıza is asked: an account rests on the contract.
 *
 * Once given, this browser remembers it (current text version, 12 months), so returning
 * visitors on the login page are not asked again.
 */
export function useAccountConsent({ remember = false }: Readonly<{ remember?: boolean }> = {}) {
	const remembered = useHesapOnayi();
	const [sartlar, setSartlar] = useState(false);
	const [aydinlatma, setAydinlatma] = useState(false);
	const [attempts, setAttempts] = useState(0);
	const sartlarRef = useRef<HTMLInputElement>(null);
	const aydinlatmaRef = useRef<HTMLInputElement>(null);

	const skip = remember && remembered;
	const given = skip || (sartlar && aydinlatma);

	/** Call before creating or signing in to an account; false (and a visible hint) if missing. */
	const require = () => {
		if (given) {
			saveHesapOnayi();
			return true;
		}
		setAttempts((count) => count + 1);
		(sartlar ? aydinlatmaRef : sartlarRef).current?.focus();
		return false;
	};

	return {
		skip,
		given,
		require,
		sartlar,
		setSartlar,
		aydinlatma,
		setAydinlatma,
		attempts,
		sartlarRef,
		aydinlatmaRef,
	};
}

type AccountConsent = ReturnType<typeof useAccountConsent>;

export function AccountConsentFields({
	consent,
	note,
}: Readonly<{ consent: AccountConsent; note?: string }>) {
	const errorId = useId();
	const showError = consent.attempts > 0 && !consent.given;

	if (consent.skip) {
		return (
			<p className="text-muted-foreground flex items-start gap-2 text-xs leading-relaxed">
				<Check className="text-primary mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
				<span>
					Bu cihazda{" "}
					<Link href="/hizmet-sartlari" target="_blank" className="text-primary hover:underline">
						Hizmet Şartları
					</Link>
					’nı kabul ettin ve{" "}
					<Link
						href="/gizlilik-politikasi"
						target="_blank"
						className="text-primary hover:underline"
					>
						aydınlatma metnini
					</Link>{" "}
					okudun (sürüm {HESAP_METNI_SURUMU}).
				</span>
			</p>
		);
	}

	return (
		<m.fieldset
			// A new keyframe list on every attempt, so the shake replays each time.
			animate={
				showError
					? { x: consent.attempts % 2 ? [0, -8, 7, -5, 3, 0] : [0, 8, -7, 5, -3, 0] }
					: { x: 0 }
			}
			transition={{ duration: 0.45, ease: EASE_OUT }}
			aria-describedby={showError ? errorId : undefined}
			className={cn(
				"flex flex-col gap-3 rounded-2xl border p-4 transition-colors duration-300",
				showError ? "border-destructive/60 bg-destructive/5" : "bg-background/60",
			)}
		>
			<legend className="sr-only">Hesap metinleri</legend>
			{note && <p className="text-muted-foreground text-xs leading-relaxed">{note}</p>}
			<label className="flex cursor-pointer items-start gap-3 text-sm leading-snug">
				<input
					ref={consent.sartlarRef}
					type="checkbox"
					checked={consent.sartlar}
					onChange={(event) => consent.setSartlar(event.target.checked)}
					aria-invalid={showError && !consent.sartlar}
					className="accent-primary mt-0.5 size-4 shrink-0 cursor-pointer"
				/>
				<span>
					<Link href="/hizmet-sartlari" target="_blank" className="text-primary underline">
						Hizmet Şartları
					</Link>
					’nı okudum ve kabul ediyorum.
				</span>
			</label>
			<label className="flex cursor-pointer items-start gap-3 text-sm leading-snug">
				<input
					ref={consent.aydinlatmaRef}
					type="checkbox"
					checked={consent.aydinlatma}
					onChange={(event) => consent.setAydinlatma(event.target.checked)}
					aria-invalid={showError && !consent.aydinlatma}
					className="accent-primary mt-0.5 size-4 shrink-0 cursor-pointer"
				/>
				<span>
					Kişisel verilerimin nasıl işlendiğini anlatan{" "}
					<Link href="/gizlilik-politikasi" target="_blank" className="text-primary underline">
						aydınlatma metnini
					</Link>{" "}
					okudum ve anladım.
				</span>
			</label>
			<AnimatePresence initial={false}>
				{showError && (
					<m.p
						id={errorId}
						role="alert"
						initial={{ opacity: 0, y: -4 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0 }}
						className="text-destructive text-xs font-medium"
					>
						Devam etmek için iki kutuyu da işaretle.
					</m.p>
				)}
			</AnimatePresence>
		</m.fieldset>
	);
}
