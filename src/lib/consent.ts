"use client";

import { useSyncExternalStore } from "react";
import { META_PIXEL_ID } from "./meta-pixel";

/**
 * Visitor choices the KVKK cookie guide and decision 2026/347 require us to ask for, kept in
 * this browser only:
 *
 * - Cookie preference: analytics (Google Analytics 4 through Tag Manager, and Vercel Web
 *   Analytics and Speed Insights) and, when the Meta Pixel is configured, marketing are off
 *   until the visitor turns them on. Asked again when the texts change (new version) or after
 *   a year.
 * - Account texts: accepting the Hizmet Şartları and having read the aydınlatma metni, before
 *   an account is created (email sign-up, or Google sign-in, which creates the account on
 *   first use).
 *
 * Bump a version whenever its text changes, and keep the old text: the version says which
 * text a visitor saw.
 */
// Turning the Meta Pixel on adds the marketing category to the notice: a new text, so everyone
// is asked again.
const CEREZ_METNI_SURUMU = META_PIXEL_ID ? "2026-12-29-2-pazarlama" : "2026-12-29-2";
/** Whether the notice offers the marketing (Meta Pixel) category at all. */
export const PAZARLAMA_CEREZLERI_VAR = Boolean(META_PIXEL_ID);
export const HESAP_METNI_SURUMU = "2026-12-30";

const CEREZ_KEY = "keta-cerez-tercihi";
const HESAP_KEY = "keta-hesap-onayi";
const YIL_MS = 365 * 24 * 60 * 60 * 1000;
const CHANGE_EVENT = "keta:onay-degisti";
const OPEN_EVENT = "keta:cerez-tercihlerini-ac";

type CerezTercihi = { analitik: boolean; pazarlama?: boolean; tarih: string; surum: string };
type HesapOnayi = { tarih: string; surum: string };

/**
 * What this page view wrote, read before storage. Where the browser refuses storage (private
 * mode, storage full, some in-app browsers) a choice then still holds until the page is left,
 * instead of the notice ignoring every button.
 */
const memory = new Map<string, string>();

function readJson<T>(key: string): T | null {
	try {
		return JSON.parse(memory.get(key) ?? localStorage.getItem(key) ?? "null") as T | null;
	} catch {
		return null;
	}
}

function writeJson(key: string, value: unknown) {
	const json = JSON.stringify(value);
	memory.set(key, json);
	try {
		localStorage.setItem(key, json);
	} catch {
		// Private mode or storage full: `memory` keeps the choice for this page view.
	}
	cache.clear();
	window.dispatchEvent(new Event(CHANGE_EVENT));
}

function isCurrent(value: { tarih?: unknown; surum?: unknown } | null, surum: string) {
	if (value?.surum !== surum || typeof value.tarih !== "string") return false;
	const age = Date.now() - Date.parse(value.tarih);
	return age >= 0 && age < YIL_MS;
}

// useSyncExternalStore needs the same object back while nothing changed.
const cache = new Map<string, unknown>();

function readCerezTercihi(): CerezTercihi | null {
	if (!cache.has(CEREZ_KEY)) {
		const value = readJson<CerezTercihi>(CEREZ_KEY);
		cache.set(CEREZ_KEY, isCurrent(value, CEREZ_METNI_SURUMU) ? value : null);
	}
	return cache.get(CEREZ_KEY) as CerezTercihi | null;
}

function readHesapOnayi(): boolean {
	if (!cache.has(HESAP_KEY)) {
		cache.set(HESAP_KEY, isCurrent(readJson<HesapOnayi>(HESAP_KEY), HESAP_METNI_SURUMU));
	}
	return cache.get(HESAP_KEY) as boolean;
}

function subscribe(listener: () => void) {
	const onStorage = (event: StorageEvent) => {
		if (event.key !== CEREZ_KEY && event.key !== HESAP_KEY) return;
		// Another tab chose: its choice is newer than this page's.
		memory.delete(event.key);
		cache.clear();
		listener();
	};
	window.addEventListener(CHANGE_EVENT, listener);
	window.addEventListener("storage", onStorage);
	return () => {
		window.removeEventListener(CHANGE_EVENT, listener);
		window.removeEventListener("storage", onStorage);
	};
}

/**
 * Runs in <head>, before the first paint. The cookie notice is part of every page's HTML, so it
 * shows without waiting for the scripts; this hides it (`data-cerez`, see globals.css) for a
 * visitor who has already chosen, by the same rules as `isCurrent`. It also keeps a tap on the
 * notice's buttons made before the page is interactive, for `erkenCerezSecimi`.
 *
 * A tap on "Reddet" or "Kabul et" before then also saves the choice and hides the notice at once:
 * on a slow phone, or in an in-app browser too old for the page's scripts, they may run late or
 * never, and the notice would otherwise stay over the page with buttons that seem to do nothing.
 * The record is the one `saveCerezTercihi` writes.
 */
export const CEREZ_SCRIPT = `(() => {
	try {
		const v = JSON.parse(localStorage.getItem("${CEREZ_KEY}") ?? "null");
		const age = Date.now() - Date.parse(v?.tarih);
		if (v?.surum === "${CEREZ_METNI_SURUMU}" && age >= 0 && age < ${YIL_MS})
			document.documentElement.dataset.cerez = "secildi";
	} catch {}
	const keep = (event) => {
		const button = event.target.closest?.("[data-cerez-secim]");
		if (!button) return;
		const secim = button.dataset.cerezSecim;
		window.__cerezSecim = secim;
		if (secim !== "reddet" && secim !== "kabul") return;
		document.documentElement.dataset.cerez = "secildi";
		const izin = secim === "kabul";
		try {
			localStorage.setItem("${CEREZ_KEY}", JSON.stringify({
				analitik: izin,
				pazarlama: ${PAZARLAMA_CEREZLERI_VAR} && izin,
				tarih: new Date().toISOString(),
				surum: "${CEREZ_METNI_SURUMU}",
			}));
		} catch {}
	};
	document.addEventListener("click", keep);
	window.__cerezHazir = () => {
		document.removeEventListener("click", keep);
		return window.__cerezSecim;
	};
})();`;

/** The notice button tapped before the page was interactive, if any; stops listening for one. */
export function erkenCerezSecimi(): string | undefined {
	const win = window as Window & { __cerezHazir?: () => string | undefined };
	const secim = win.__cerezHazir?.();
	win.__cerezHazir = undefined;
	return secim;
}

/**
 * The visitor's cookie choice: `undefined` while rendering on the server and during hydration
 * (nothing is known yet), `null` when they have not chosen, or the choice.
 */
export function useCerezTercihi(): CerezTercihi | null | undefined {
	return useSyncExternalStore(subscribe, readCerezTercihi, () => undefined);
}

/** Whether this browser already accepted the current account texts. */
export function useHesapOnayi(): boolean {
	return useSyncExternalStore(subscribe, readHesapOnayi, () => false);
}

export function saveHesapOnayi() {
	writeJson(HESAP_KEY, { tarih: new Date().toISOString(), surum: HESAP_METNI_SURUMU });
}

type Gtag = (...args: unknown[]) => void;
type AnalyticsWindow = Window & { dataLayer?: unknown[]; gtag?: Gtag };

/** gtag() as Google defines it: the queue only understands the `arguments` object. */
export function gtag(..._args: unknown[]) {
	const win = window as AnalyticsWindow;
	win.dataLayer = win.dataLayer ?? [];
	// biome-ignore lint/complexity/noArguments: gtag commands must be pushed as an Arguments object.
	win.dataLayer.push(arguments);
}

/** Deletes the cookies matching `pattern` on this host and on its parent domains. */
function clearCookies(pattern: RegExp) {
	const names = document.cookie
		.split(";")
		.map((part) => part.split("=")[0].trim())
		.filter((name) => pattern.test(name));
	const labels = window.location.hostname.split(".");
	const domains = labels.map((_, index) => labels.slice(index).join("."));
	for (const name of names) {
		document.cookie = `${name}=; Max-Age=0; path=/`;
		for (const domain of domains) {
			document.cookie = `${name}=; Max-Age=0; path=/; domain=.${domain}`;
		}
	}
}

export function saveCerezTercihi(analitik: boolean, pazarlama = false) {
	const before = readCerezTercihi();
	const pazarlamaIzni = PAZARLAMA_CEREZLERI_VAR && pazarlama;
	writeJson(CEREZ_KEY, {
		analitik,
		pazarlama: pazarlamaIzni,
		tarih: new Date().toISOString(),
		surum: CEREZ_METNI_SURUMU,
	} satisfies CerezTercihi);
	const analitikGeriAlindi = before?.analitik && !analitik;
	const pazarlamaGeriAlindi = before?.pazarlama && !pazarlamaIzni;
	if (analitikGeriAlindi) {
		gtag("consent", "update", { analytics_storage: "denied" });
		clearCookies(/^(_ga|_gid|_gat)/);
	}
	if (pazarlamaGeriAlindi) clearCookies(/^(_fbp|_fbc)$/);
	// Withdrawn: a loaded script cannot be unloaded, so the page reloads without it.
	if (analitikGeriAlindi || pazarlamaGeriAlindi) window.location.reload();
}

/** Opens the cookie preferences (footer link). */
export function openCerezTercihleri() {
	window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenCerezTercihleri(listener: () => void) {
	window.addEventListener(OPEN_EVENT, listener);
	return () => window.removeEventListener(OPEN_EVENT, listener);
}
