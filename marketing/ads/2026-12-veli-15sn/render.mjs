// Renders ad.html to an MP4, frame by frame (30 fps, 15 s, silent audio track).
//
//   node render.mjs [--square] [out.mp4]      vertical 1080×1920, or square 1080×1080 with --square
//
// The MP4 goes to renders/ (git-ignored) unless another path is given.
//
// Needs, outside this repo (nothing is added to package.json):
//   PUPPETEER_DIR  a folder where `npm i puppeteer-core` was run   (default: this folder)
//   CHROME         path to chrome.exe / msedge.exe                  (default: Chrome's usual place)
//   FFMPEG         path to ffmpeg                                   (default: "ffmpeg" on PATH)
// Stills instead of a video:  node render.mjs [--square] --stills 1.5,5.6,10.5,13.5 <folder>

import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(process.env.PUPPETEER_DIR ?? here, "x.js"));
const puppeteer = require("puppeteer-core");

const FPS = 30;
const SECONDS = 15;
const W = 1080;

const chrome = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const ffmpeg = process.env.FFMPEG ?? "ffmpeg";

const argv = process.argv.slice(2);
const square = argv.includes("--square");
const args = argv.filter((a) => a !== "--square");
const H = square ? 1080 : 1920;
const stills = args[0] === "--stills" ? args[1].split(",").map(Number) : null;
const out = path.resolve(
	stills
		? (args[2] ?? "stills")
		: (args[0] ?? path.join(here, "renders", `veli-15sn-${W}x${H}.mp4`)),
);

const browser = await puppeteer.launch({
	executablePath: chrome,
	headless: true,
	args: ["--force-color-profile=srgb", "--hide-scrollbars"],
});
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
await page.goto(
	`${pathToFileURL(path.join(here, "ad.html")).href}?render${square ? "&format=square" : ""}`,
	{
		waitUntil: "networkidle0",
	},
);
await page.evaluate(() => document.fonts.ready);

const frame = async (t) => {
	await page.evaluate((t) => {
		window.seek(t);
		return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
	}, t);
	return page.screenshot({ type: "png", clip: { x: 0, y: 0, width: W, height: H } });
};

mkdirSync(stills ? out : path.dirname(out), { recursive: true });
if (stills) {
	for (const t of stills) writeFileSync(path.join(out, `t${t.toFixed(2)}.png`), await frame(t));
} else {
	const ff = spawn(
		ffmpeg,
		[
			"-y",
			"-loglevel",
			"error",
			"-f",
			"image2pipe",
			"-framerate",
			String(FPS),
			"-c:v",
			"png",
			"-i",
			"-",
			"-f",
			"lavfi",
			"-i",
			"anullsrc=r=48000:cl=stereo",
			"-c:v",
			"libx264",
			"-preset",
			"slow",
			"-crf",
			"15",
			"-pix_fmt",
			"yuv420p",
			"-colorspace",
			"bt709",
			"-color_primaries",
			"bt709",
			"-color_trc",
			"bt709",
			"-c:a",
			"aac",
			"-b:a",
			"128k",
			"-shortest",
			"-movflags",
			"+faststart",
			out,
		],
		{ stdio: ["pipe", "inherit", "inherit"] },
	);
	const done = new Promise((res, rej) =>
		ff.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`)))),
	);
	const total = FPS * SECONDS;
	for (let i = 0; i < total; i++) {
		const png = await frame(i / FPS);
		if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once("drain", r));
		if (i % 60 === 0) console.log(`frame ${i}/${total}`);
	}
	ff.stdin.end();
	await done;
}
await browser.close();
console.log("wrote", out);
