/** Milliseconds until the last part of the element has started to come apart. */
const SWEEP = 1000;
/** Milliseconds a speck flies, at most. */
const FLIGHT = 1100;
/** Size of one speck in CSS pixels. */
const GRAIN = 2;
/** Width of the soft edge between what still stands and what is already dust. */
const EDGE = 36;
/** Room around the element for the dust, which blows up and to the right. */
const ROOM = { top: 150, right: 200, bottom: 30, left: 20 };

interface Speck {
	x: number;
	y: number;
	color: string;
	start: number;
	flight: number;
	driftX: number;
	driftY: number;
	sway: number;
}

/**
 * Draws the element's box and words on a canvas, so the dust has the colours of what it came
 * from. Browsers cannot copy an element's own pixels; borders, icons and pictures are left out.
 */
function drawCopy(element: HTMLElement, box: DOMRect, background: string) {
	const canvas = document.createElement("canvas");
	canvas.width = Math.ceil(box.width);
	canvas.height = Math.ceil(box.height);
	const context = canvas.getContext("2d", { willReadFrequently: true });
	if (!context) return null;

	context.fillStyle = background;
	context.beginPath();
	context.roundRect(
		0,
		0,
		box.width,
		box.height,
		Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0,
	);
	context.fill();

	const range = document.createRange();
	const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
	while (texts.nextNode()) {
		const text = texts.currentNode as Text;
		if (!text.parentElement) continue;
		const style = getComputedStyle(text.parentElement);
		context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
		context.fillStyle = style.color;
		// Word by word, because the lines wrap.
		for (const match of text.data.matchAll(/\S+/g)) {
			range.setStart(text, match.index);
			range.setEnd(text, match.index + match[0].length);
			const place = range.getBoundingClientRect();
			const word =
				style.textTransform === "uppercase" ? match[0].toLocaleUpperCase("tr-TR") : match[0];
			const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = context.measureText(word);
			const baseline = place.top - box.top + (place.height - up - down) / 2 + up;
			context.fillText(word, place.left - box.left, baseline, place.width);
		}
	}
	return context.getImageData(0, 0, canvas.width, canvas.height);
}

function makeSpecks({ data, width, height }: ImageData, glint: string): Speck[] {
	const specks: Speck[] = [];
	for (let y = 0; y < height; y += GRAIN) {
		for (let x = 0; x < width; x += GRAIN) {
			const at = (y * width + x) * 4;
			const [red, green, blue, alpha] = data.subarray(at, at + 4);
			if (alpha < 128) continue;
			// Every speck of the words, but only a third of the plain background.
			const isWord = red + green + blue > 200;
			if (!isWord && Math.random() > 0.34) continue;
			specks.push({
				x,
				y,
				color: !isWord && Math.random() < 0.4 ? glint : `rgb(${red} ${green} ${blue})`,
				start: (1 - x / width) * SWEEP + Math.random() * 160,
				flight: FLIGHT * (0.55 + Math.random() * 0.45),
				driftX: 30 + Math.random() * 130,
				driftY: -20 - Math.random() * 110,
				sway: Math.random() * Math.PI * 2,
			});
		}
	}
	return specks;
}

/**
 * Turns an element into dust that blows away, from its right edge to its left. The element is
 * only masked; removing it in `onDone` is up to the caller. Returns a function that stops the
 * animation and brings the element back.
 */
export function turnToDust(
	element: HTMLElement,
	{
		background,
		glint,
		onDone,
	}: {
		background: string;
		/** Colour of some of the background's dust, which a page of the same colour would hide. */
		glint: string;
		onDone: () => void;
	},
): () => void {
	const box = element.getBoundingClientRect();
	const copy = drawCopy(element, box, background);
	const canvas = document.createElement("canvas");
	const context = canvas.getContext("2d");
	if (!copy || !context) {
		onDone();
		return () => {};
	}

	const specks = makeSpecks(copy, glint);
	const width = box.width + ROOM.left + ROOM.right;
	const height = box.height + ROOM.top + ROOM.bottom;
	const density = Math.min(2, window.devicePixelRatio || 1);
	canvas.width = Math.ceil(width * density);
	canvas.height = Math.ceil(height * density);
	canvas.setAttribute("aria-hidden", "true");
	// On the body and fixed: there the dust is neither clipped nor able to widen the page.
	canvas.style.cssText = `position:fixed;top:0;left:0;z-index:30;pointer-events:none;width:${width}px;height:${height}px`;
	document.body.append(canvas);
	element.style.pointerEvents = "none";

	let frame = 0;
	let begin: number | null = null;

	const stop = () => {
		cancelAnimationFrame(frame);
		canvas.remove();
		element.style.pointerEvents = "";
		element.style.maskImage = "";
	};

	const paint = (now: number) => {
		begin ??= now;
		const time = now - begin;
		if (time > SWEEP + 160 + FLIGHT) {
			canvas.remove();
			onDone();
			return;
		}

		const gone = (time / SWEEP) * (box.width + EDGE);
		element.style.maskImage = `linear-gradient(to left, transparent ${gone - EDGE}px, black ${gone}px)`;

		// The page may scroll while this plays.
		const { left, top } = element.getBoundingClientRect();
		canvas.style.transform = `translate(${left - ROOM.left}px, ${top - ROOM.top}px)`;

		context.setTransform(density, 0, 0, density, ROOM.left * density, ROOM.top * density);
		context.clearRect(-ROOM.left, -ROOM.top, width, height);
		for (const speck of specks) {
			const progress = (time - speck.start) / speck.flight;
			if (progress <= 0 || progress >= 1) continue;
			const pushed = progress ** 1.6;
			const size = GRAIN * (1 - progress * 0.5);
			context.globalAlpha = 1 - progress ** 2;
			context.fillStyle = speck.color;
			context.fillRect(
				speck.x + speck.driftX * pushed,
				speck.y + speck.driftY * pushed + Math.sin(speck.sway + progress * 5) * 7 * progress,
				size,
				size,
			);
		}
		frame = requestAnimationFrame(paint);
	};
	frame = requestAnimationFrame(paint);

	return stop;
}
