"use client";

import { Eraser, Pencil, Trash2, Undo2, X } from "lucide-react";
import {
	type CSSProperties,
	type PointerEvent,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { cn } from "@/lib/utils";

/**
 * One pen line: x1, y1, x2, y2… in thousandths of the card's width, so a drawing keeps its
 * shape when the card gets wider or narrower.
 */
type Cizgi = number[];
type Cizimler = Record<number, Cizgi[]>;
type Arac = "kalem" | "silgi";

const GENISLIK = 1000;
/** A press that moves less than this many pixels is a tap, not a line. */
const DOKUNMA_PX = 6;
const SILGI_PX = 14;
/** How far round an option a line must go to count as a circle: hand-drawn ones rarely close. */
const HALKA_DERECE = 270;

const storageKey = (slug: string) => `keta-deneme-karalama:${slug}`;

function readCizimler(slug: string): Cizimler {
	try {
		const value: unknown = JSON.parse(sessionStorage.getItem(storageKey(slug)) ?? "{}");
		if (!value || typeof value !== "object" || Array.isArray(value)) return {};
		const sound: Cizimler = {};
		for (const [soru, cizgiler] of Object.entries(value)) {
			if (!Array.isArray(cizgiler)) continue;
			sound[Number(soru)] = cizgiler.filter(
				(cizgi): cizgi is Cizgi =>
					Array.isArray(cizgi) && cizgi.length > 1 && cizgi.every(Number.isFinite),
			);
		}
		return sound;
	} catch {
		return {};
	}
}

/** The scribbles of one sitting, per question. They stay in this browser tab. */
export function useKaralama(slug: string) {
	const [acik, setAcik] = useState(false);
	const [arac, setArac] = useState<Arac>("kalem");
	const [cizimler, setCizimler] = useState<Cizimler>({});
	/** Earlier states of each question, for "Geri al". */
	const [gecmis, setGecmis] = useState<Record<number, Cizgi[][]>>({});

	useEffect(() => setCizimler(readCizimler(slug)), [slug]);

	const store = useCallback(
		(next: Cizimler) => {
			setCizimler(next);
			try {
				sessionStorage.setItem(storageKey(slug), JSON.stringify(next));
			} catch {
				// Storage full or blocked: the drawing still works until the page is reloaded.
			}
		},
		[slug],
	);

	const degistir = (soru: number, cizgiler: Cizgi[]) => {
		setGecmis({ ...gecmis, [soru]: [...(gecmis[soru] ?? []), cizimler[soru] ?? []] });
		store({ ...cizimler, [soru]: cizgiler });
	};
	const geriAl = (soru: number) => {
		const onceki = gecmis[soru]?.at(-1);
		if (!onceki) return;
		setGecmis({ ...gecmis, [soru]: gecmis[soru].slice(0, -1) });
		store({ ...cizimler, [soru]: onceki });
	};
	const sifirla = useCallback(() => {
		sessionStorage.removeItem(storageKey(slug));
		setCizimler({});
		setGecmis({});
		setAcik(false);
	}, [slug]);

	return { acik, setAcik, arac, setArac, cizimler, gecmis, degistir, geriAl, sifirla };
}

type Karalama = ReturnType<typeof useKaralama>;

/** Smooth path through the points: each point bends the line, the midpoints lie on it. */
function yol(c: Cizgi) {
	let d = `M${c[0]} ${c[1]}`;
	for (let i = 2; i + 3 < c.length; i += 2)
		d += `Q${c[i]} ${c[i + 1]} ${(c[i] + c[i + 2]) / 2} ${(c[i + 1] + c[i + 3]) / 2}`;
	return `${d}L${c.at(-2)} ${c.at(-1)}`;
}

/** The button under the drawing at the point of a press. */
function alttakiDugme(event: PointerEvent) {
	return document
		.elementsFromPoint(event.clientX, event.clientY)
		.map((element) => element.closest("button"))
		.find(Boolean);
}

/** Distance from a point to the nearest part of the line. */
function uzaklik(c: Cizgi, x: number, y: number) {
	let nearest = Math.hypot(c[0] - x, c[1] - y);
	for (let i = 0; i + 3 < c.length; i += 2) {
		const dx = c[i + 2] - c[i];
		const dy = c[i + 3] - c[i + 1];
		const length = dx * dx + dy * dy;
		const t = length
			? Math.min(1, Math.max(0, ((x - c[i]) * dx + (y - c[i + 1]) * dy) / length))
			: 0;
		nearest = Math.min(nearest, Math.hypot(c[i] + t * dx - x, c[i + 1] + t * dy - y));
	}
	return nearest;
}

/** Degrees the line turns around a point: about 360 for a circle, near 0 when it passes by. */
function donus(c: Cizgi, x: number, y: number) {
	let toplam = 0;
	for (let i = 0; i + 3 < c.length; i += 2) {
		const ax = c[i] - x;
		const ay = c[i + 1] - y;
		const bx = c[i + 2] - x;
		const by = c[i + 3] - y;
		toplam += Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
	}
	return Math.abs(toplam * 180) / Math.PI;
}

/** The one option the line circles, by its letter or its answer; none when it circles several. */
function halkadakiSik(c: Cizgi, katman: HTMLElement) {
	const box = katman.getBoundingClientRect();
	const scale = GENISLIK / box.width;
	const xs = c.filter((_, i) => i % 2 === 0);
	const genislik = Math.max(...xs) - Math.min(...xs);
	const icinde = (element: Element | null) => {
		if (!element) return false;
		const r = element.getBoundingClientRect();
		// A small ring inside a long answer marks a word, not the answer.
		if (!r.width || genislik < (r.width * scale) / 2) return false;
		const x = (r.left + r.width / 2 - box.left) * scale;
		const y = (r.top + r.height / 2 - box.top) * scale;
		return donus(c, x, y) >= HALKA_DERECE;
	};
	const siklar = [
		...(katman.parentElement?.querySelectorAll<HTMLButtonElement>("button[data-sik]") ?? []),
	].filter((sik) => icinde(sik.firstElementChild) || icinde(sik.lastElementChild));
	return siklar.length === 1 ? siklar[0] : null;
}

type Hareket = {
	id: number;
	x: number;
	y: number;
	moved: boolean;
};

/**
 * The see-through sheet over the question card. One finger, a pen or the mouse draws; two
 * fingers scroll the page; a tap goes through to the option underneath, so the student can
 * answer without putting the pen away. Circling an option picks it too: the hand-drawn line
 * fades into the ring every picked option gets, so changing the answer leaves no old circle.
 */
export function KaralamaKatmani({
	karalama,
	soru,
}: Readonly<{ karalama: Karalama; soru: number }>) {
	const { acik, arac } = karalama;
	const kayitli = karalama.cizimler[soru] ?? [];
	/** The line being drawn, or what is left while erasing; stored when the finger lifts. */
	const [yeni, setYeni] = useState<Cizgi | null>(null);
	const [kalan, setKalan] = useState<Cizgi[] | null>(null);
	/** The circle that just picked an option, fading out. */
	const [sonen, setSonen] = useState<Cizgi | null>(null);
	const hareket = useRef<Hareket | null>(null);
	const parmaklar = useRef(new Map<number, number>());
	/** Once a stylus is used, touches are the resting palm. */
	const kalemVar = useRef(false);

	const nokta = (event: PointerEvent<HTMLDivElement>) => {
		const box = event.currentTarget.getBoundingClientRect();
		const scale = GENISLIK / box.width;
		const round = (n: number) => Math.round(n * scale * 10) / 10;
		return { x: round(event.clientX - box.left), y: round(event.clientY - box.top), scale };
	};
	const birak = () => {
		hareket.current = null;
		setYeni(null);
		setKalan(null);
	};
	const sil = (event: PointerEvent<HTMLDivElement>) => {
		const { x, y, scale } = nokta(event);
		setKalan((once) => (once ?? kayitli).filter((c) => uzaklik(c, x, y) > SILGI_PX * scale));
	};

	const down = (event: PointerEvent<HTMLDivElement>) => {
		if (event.pointerType === "mouse" && event.button !== 0) return;
		if (event.pointerType === "pen") kalemVar.current = true;
		if (event.pointerType === "touch") {
			parmaklar.current.set(event.pointerId, event.clientY);
			if (parmaklar.current.size > 1) return birak();
		}
		event.currentTarget.setPointerCapture(event.pointerId);
		hareket.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
		const { x, y } = nokta(event);
		if (arac === "kalem") setYeni([x, y]);
	};

	const move = (event: PointerEvent<HTMLDivElement>) => {
		const onceki = parmaklar.current.get(event.pointerId);
		if (onceki !== undefined) {
			parmaklar.current.set(event.pointerId, event.clientY);
			if (parmaklar.current.size > 1) {
				window.scrollBy({
					top: (onceki - event.clientY) / parmaklar.current.size,
					behavior: "instant",
				});
				return;
			}
		}
		const h = hareket.current;
		if (h?.id !== event.pointerId) return;
		if (Math.hypot(event.clientX - h.x, event.clientY - h.y) > DOKUNMA_PX) h.moved = true;
		if (kalemVar.current && event.pointerType === "touch") return;
		if (arac === "silgi") {
			if (h.moved) sil(event);
			return;
		}
		const { x, y } = nokta(event);
		setYeni((c) => (c ? [...c, x, y] : c));
	};

	/** A finished pen line picks the option it circles; any other line stays on the page. */
	const bitir = (cizgi: Cizgi, yuzey: HTMLDivElement) => {
		const sik = halkadakiSik(cizgi, yuzey);
		if (!sik) return karalama.degistir(soru, [...kayitli, cizgi]);
		// A click on the picked option would empty it.
		if (sik.getAttribute("aria-pressed") !== "true") sik.click();
		setSonen(cizgi);
	};

	const up = (event: PointerEvent<HTMLDivElement>) => {
		parmaklar.current.delete(event.pointerId);
		const h = hareket.current;
		if (h?.id !== event.pointerId) return;
		const avuc = kalemVar.current && event.pointerType === "touch";
		if (!h.moved) {
			const altta = alttakiDugme(event);
			if (altta) {
				altta.click();
				return birak();
			}
		}
		if (avuc) return birak();
		if (arac === "silgi") {
			const sonuc =
				kalan ??
				kayitli.filter((c) => {
					const { x, y, scale } = nokta(event);
					return uzaklik(c, x, y) > SILGI_PX * scale;
				});
			if (sonuc.length < kayitli.length) karalama.degistir(soru, sonuc);
		} else if (yeni) bitir(yeni, event.currentTarget);
		birak();
	};
	const cancel = (event: PointerEvent<HTMLDivElement>) => {
		parmaklar.current.delete(event.pointerId);
		if (hareket.current?.id === event.pointerId) birak();
	};

	const gorunen = kalan ?? kayitli;
	return (
		<div
			aria-hidden="true"
			onPointerDown={down}
			onPointerMove={move}
			onPointerUp={up}
			onPointerCancel={cancel}
			className={cn(
				"absolute inset-0 z-10 overflow-hidden rounded-2xl",
				acik ? "cursor-crosshair touch-none select-none" : "pointer-events-none",
			)}
		>
			<svg
				viewBox={`0 0 ${GENISLIK} ${GENISLIK}`}
				className="pointer-events-none aspect-square w-full overflow-visible text-[#2952e3] dark:text-[#f0592b]"
				fill="none"
				stroke="currentColor"
				strokeWidth="2.75"
				strokeLinecap="round"
				strokeLinejoin="round"
				aria-hidden="true"
			>
				<path d={gorunen.map(yol).join(" ")} vectorEffect="non-scaling-stroke" />
				{yeni && <path d={yol(yeni)} vectorEffect="non-scaling-stroke" />}
				{sonen && (
					<path
						key={sonen.join()}
						d={yol(sonen)}
						vectorEffect="non-scaling-stroke"
						className="ink-fade"
					/>
				)}
			</svg>
		</div>
	);
}

/** Opens and closes the pen; sits beside the question number. */
export function KaralamaDugmesi({
	karalama,
	vurgula,
}: Readonly<{
	karalama: Karalama;
	/** The pencil underlines its own label once, so a student who just started notices the pen. */
	vurgula?: boolean;
}>) {
	const { acik, setAcik } = karalama;
	/** Over once the pen has been opened; closing it does not play it again. */
	const [ipucu, setIpucu] = useState(vurgula);
	const Icon = acik ? X : Pencil;
	return (
		<button
			type="button"
			onClick={() => {
				setIpucu(false);
				setAcik(!acik);
			}}
			className={cn(
				"relative z-20 inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors",
				acik
					? "border-[#fbbf24] bg-[#fbbf24] text-[#0f172a] hover:bg-[#f5a524]"
					: "bg-card hover:border-primary hover:text-primary",
			)}
		>
			{ipucu ? (
				// As wide as icon and label together: 100% of it is the pencil's whole trip.
				<>
					<span className="size-4" />
					<span className="pen-hint-trip pointer-events-none absolute inset-x-4 z-10">
						<Pencil className="pen-hint-pencil size-4" aria-hidden="true" />
					</span>
				</>
			) : (
				<Icon className="size-4" aria-hidden="true" />
			)}
			<span className="relative whitespace-nowrap">
				{acik ? "Kalemi bırak" : "Üstüne çiz"}
				{ipucu && (
					<svg
						viewBox="0 0 70 8"
						fill="none"
						aria-hidden="true"
						className="pointer-events-none absolute inset-x-0 top-[calc(100%-3px)] w-full overflow-visible"
					>
						<path
							d="M1 4 Q6 0 11 4 T21 4 T31 4 T41 4 T51 4 Q58 1 69 3"
							pathLength={1}
							stroke="#fbbf24"
							strokeWidth="2.5"
							strokeLinecap="round"
							className="pen-draw"
							style={{ "--pen-time": "0.9s", "--pen-delay": "0.9s" } as CSSProperties}
						/>
					</svg>
				)}
			</span>
		</button>
	);
}

/** Pace at which the question makes room for the pen, and the side panel follows after it. */
export const KALEM_GECISI = "duration-700 ease-in-out";

/** Room to work in; it stays while there is a drawing, so the lines keep their place. */
export function KalemYeri({ acik }: Readonly<{ acik: boolean }>) {
	return <div className={cn("transition-[height]", KALEM_GECISI, acik ? "h-40" : "h-0")} />;
}

const aracClass =
	"inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold transition-colors disabled:opacity-40";

/** Pen, eraser, undo and clear; stays in view while the question scrolls. */
export function KaralamaAraclari({
	karalama,
	soru,
}: Readonly<{ karalama: Karalama; soru: number }>) {
	const { acik, arac, setArac } = karalama;
	const secili = (kendisi: Arac) =>
		cn(aracClass, arac === kendisi ? "bg-[#fbbf24] text-[#0f172a]" : "hover:bg-secondary");
	return (
		// Closed, the negative margin is exactly its own height, so it takes no room and the card
		// can grow and shrink smoothly. The phone's hint line makes it taller.
		<div
			inert={!acik}
			className={cn(
				"pointer-events-none sticky bottom-3 z-20 mt-4 flex flex-col items-center gap-1.5 transition-[margin-bottom,opacity,visibility]",
				KALEM_GECISI,
				!acik &&
					"invisible -mb-[calc(4.25rem+2px)] opacity-0 pointer-coarse:-mb-[calc(6.125rem+4px)]",
			)}
		>
			<p className="bg-card text-muted-foreground hidden rounded-full border px-3 py-1 text-xs pointer-coarse:block">
				İki parmakla kaydır, şıkkı daire içine al.
			</p>
			<div
				role="toolbar"
				aria-label="Çizim araçları"
				className="bg-card pointer-events-auto flex items-center gap-1 rounded-full border p-1 shadow-lg"
			>
				<button
					type="button"
					aria-pressed={arac === "kalem"}
					onClick={() => setArac("kalem")}
					className={secili("kalem")}
				>
					<Pencil className="size-4" aria-hidden="true" /> Kalem
				</button>
				<button
					type="button"
					aria-pressed={arac === "silgi"}
					onClick={() => setArac("silgi")}
					className={secili("silgi")}
				>
					<Eraser className="size-4" aria-hidden="true" /> Silgi
				</button>
				<button
					type="button"
					aria-label="Geri al"
					title="Geri al"
					disabled={!karalama.gecmis[soru]?.length}
					onClick={() => karalama.geriAl(soru)}
					className={cn(aracClass, "hover:bg-secondary")}
				>
					<Undo2 className="size-4" aria-hidden="true" />
				</button>
				<button
					type="button"
					aria-label="Hepsini sil"
					title="Hepsini sil"
					disabled={!karalama.cizimler[soru]?.length}
					onClick={() => karalama.degistir(soru, [])}
					className={cn(aracClass, "hover:bg-secondary")}
				>
					<Trash2 className="size-4" aria-hidden="true" />
				</button>
			</div>
		</div>
	);
}
