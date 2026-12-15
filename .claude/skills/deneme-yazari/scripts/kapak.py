"""KetaLearn deneme kapağı (paylaşım görseli, SEO > metaImage): 1200x630 PNG.

The house style chosen on 2026-12-15 (v2):
  - left: a tilted exam sheet drawn from the exam's own deneme.json (a few real questions,
    one with its figure), in the printable PDF's look;
  - right: one pill per line, tilted a little as a group: grade (white, blue text),
    subject (ink), term (white), and the one amber highlight (ink text) for the exam;
  - brand blue gradient with a faint grid, the on-blue lockup top right, a meta line.

Usage:
  python kapak.py <deneme.json> [--cikti kapak.png] [--satir "9. SINIF" --satir ...]
                  [--sorular 1,4,7]

Lines come from the title ("9. Sınıf Matematik – 1. Dönem 2. Yazılı ..."); --satir
overrides them (the last one is the amber one). --sorular picks the question numbers on
the sheet. Needs Pillow and numpy; SVG figures are rasterised with the deneme-yazari
`keta.mjs onizle` next to this file (sharp) when no <name>.onizleme.png exists yet.
"""

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SCRIPTS = Path(__file__).resolve().parent
REPO = SCRIPTS.parents[3]  # scripts -> deneme-yazari -> skills -> .claude -> repo
KETA_MJS = SCRIPTS / "keta.mjs"
KIT = REPO / "marketing/brand-kit"
DEJAVU = REPO / "assets/fonts"

W, H = 1200, 630
S = 2  # supersample

BLUE = (41, 82, 227)
AMBER = (245, 165, 36)
INK = (15, 23, 42)
SLATE = (91, 100, 120)
LINE = (226, 232, 240)
WHITE = (255, 255, 255)

SHEET_W, SHEET_H, SHEET_M = 500, 707, 34


def tr_upper(text: str) -> str:
    return text.replace("i", "İ").replace("ı", "I").upper()


def jakarta(weight: str, size: float) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(KIT / "fonts" / f"PlusJakartaSans_{weight}.ttf"), round(size * S))


def dejavu(bold: bool, size: float) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(DEJAVU / ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf")), round(size * S))


# ------------------------------------------------------------------ title parsing
TITLE_RE = re.compile(r"(\d+)\. Sınıf (.+?)(?: Denemesi)?\s*[–-]\s*(.+)$")
YAZILI_RE = re.compile(r"(\d)\. Dönem (\d)\. Yazılı")


def parse_title(exam: dict) -> dict:
    title = exam["baslik"]
    m = TITLE_RE.search(title)
    grade = subject = rest = None
    if m:
        grade, subject, rest = m.group(1), m.group(2).strip(), m.group(3).strip()
    y = YAZILI_RE.search(title)
    if grade and subject and y:
        rows = [f"{grade}. SINIF", tr_upper(subject), f"{y.group(1)}. DÖNEM", f"{y.group(2)}. YAZILI"]
    elif grade and subject:
        tur = exam.get("sinavTuru") or "Deneme"
        tur_label = {"Okul": "OKUL SINAVI"}.get(tur, tr_upper(tur))
        if title.startswith(f"{tur} Tarzı"):
            tur_label += " TARZI"
        rows = [f"{grade}. SINIF", tr_upper(subject), tur_label, "DENEME"]
    else:
        rows = None
    header = f"{grade}. Sınıf · {subject}" if grade and subject else ""
    sheet_title = rest if (rest and y) else re.sub(r"\s*\d+\. Sınıf", "", title).strip()
    return {"rows": rows, "header": header, "sheet_title": sheet_title}


# ------------------------------------------------------------------ figures
def figure_png(json_dir: Path, gorsel) -> Path | None:
    name = gorsel if isinstance(gorsel, str) else (gorsel or {}).get("dosya") if isinstance(gorsel, dict) else None
    if not name:
        return None
    path = json_dir / name
    if path.suffix.lower() in (".png", ".jpg", ".jpeg"):
        return path if path.exists() else None
    if path.suffix.lower() != ".svg" or not path.exists():
        return None
    preview = path.with_name(path.stem + ".onizleme.png")
    if not preview.exists():
        subprocess.run(["node", str(KETA_MJS), "onizle", str(path)], cwd=REPO, capture_output=True, text=True)
    return preview if preview.exists() else None


def pick_questions(exam: dict, json_dir: Path, wanted):
    qs = exam["sorular"]

    def has_opt_img(q):
        return any(o.get("gorsel") for o in q.get("secenekler", []))

    if wanted:
        return [(n, qs[n - 1], figure_png(json_dir, qs[n - 1].get("gorsel"))) for n in wanted]
    text_q = [
        i for i, q in enumerate(qs)
        if not q.get("gorsel") and not has_opt_img(q) and len(q["metin"]) <= 140
        and max(len(o.get("metin") or "") for o in q["secenekler"]) <= 26
    ]
    fig_q = next((i for i, q in enumerate(qs)
                  if q.get("gorsel") and not has_opt_img(q) and figure_png(json_dir, q["gorsel"])), None)
    chosen = sorted(set(text_q[:2] + ([fig_q] if fig_q is not None else text_q[2:4])))
    return [(i + 1, qs[i], figure_png(json_dir, qs[i].get("gorsel")) if i == fig_q else None) for i in chosen]


# ------------------------------------------------------------------ drawing
def background() -> Image.Image:
    y, x = np.mgrid[0 : H * S, 0 : W * S].astype(np.float32) / S
    d = np.sqrt((x - W * 0.85) ** 2 + y**2) / np.hypot(W, H)
    t = np.clip(d / 0.95, 0, 1) ** 0.9
    light, dark = np.array([84, 108, 212], np.float32), np.array([38, 56, 150], np.float32)
    bg = Image.fromarray((light * (1 - t[..., None]) + dark * t[..., None]).astype(np.uint8), "RGB").convert("RGBA")
    grid = Image.new("RGBA", bg.size, (0, 0, 0, 0))
    g = ImageDraw.Draw(grid)
    for gx in range(0, W * S, 36 * S):
        g.line([(gx, 0), (gx, H * S)], fill=(255, 255, 255, 20), width=S)
    for gy in range(0, H * S, 36 * S):
        g.line([(0, gy), (W * S, gy)], fill=(255, 255, 255, 20), width=S)
    fade = np.tile(np.clip(1.25 - np.linspace(0, 1, W * S) * 1.1, 0, 1), (H * S, 1))
    grid.putalpha(Image.fromarray((np.array(grid.getchannel("A")) * fade).astype(np.uint8)))
    return Image.alpha_composite(bg, grid)


def wrap(draw, text, fnt, width):
    lines, line = [], ""
    for word in text.split(" "):
        test = f"{line} {word}".strip()
        if line and draw.textlength(test, font=fnt) > width:
            lines.append(line)
            line = word
        else:
            line = test
    lines.append(line)
    return lines


def sheet(info: dict, exam: dict, questions) -> Image.Image:
    sw, sh, m = SHEET_W, SHEET_H, SHEET_M
    img = Image.new("RGBA", (sw * S, sh * S), (255, 255, 255, 255))
    d = ImageDraw.Draw(img)
    inner = (sw - 2 * m) * S

    tile = Image.open(KIT / "logo/tile/ketalearn-tile-blue.png").convert("RGBA").resize((22 * S, 22 * S), Image.LANCZOS)
    img.alpha_composite(tile, (m * S, (m - 2) * S))
    d.text(((m + 30) * S, (m - 1) * S), "KetaLearn", font=jakarta("800ExtraBold", 15), fill=INK)
    f = dejavu(False, 10.5)
    d.text(((sw - m) * S - d.textlength(info["header"], font=f), (m + 3) * S), info["header"], font=f, fill=SLATE)

    y = m + 40
    d.text((m * S, y * S), "DENEME SINAVI", font=dejavu(True, 9), fill=BLUE)
    y += 17
    ft = dejavu(True, 17)
    for ln in wrap(d, info["sheet_title"], ft, inner):
        d.text((m * S, y * S), ln, font=ft, fill=INK)
        y += 24
    d.text((m * S, (y + 2) * S), f"{len(exam['sorular'])} soru · {exam['sureDakika']} dakika", font=f, fill=SLATE)
    y += 26
    d.line([(m * S, y * S), ((sw - m) * S, y * S)], fill=LINE, width=2 * S)
    y += 16

    fq, fqb, fo = dejavu(False, 11.5), dejavu(True, 11.5), dejavu(False, 11)
    text_w = inner - 26 * S
    for no, q, fig in questions:
        if y > sh:
            break
        d.text((m * S, y * S), f"{no}.", font=fqb, fill=INK)
        for para in q["metin"].split("\n"):
            for ln in wrap(d, para, fq, text_w):
                d.text(((m + 26) * S, y * S), ln, font=fq, fill=INK)
                y += 17
        y += 4
        if fig:
            pic = Image.open(fig).convert("RGBA")
            fw = sw - 2 * m - 40
            fh = round(pic.height * fw / pic.width)
            if fh > 300:  # tall figures: cap the height instead
                fh, fw = 300, round(pic.width * 300 / pic.height)
            img.alpha_composite(pic.resize((fw * S, fh * S), Image.LANCZOS), ((m + 10) * S, y * S))
            y += fh + 6
        opts = [f"{'ABCDE'[i]}) {o.get('metin') or ''}" for i, o in enumerate(q["secenekler"])]
        widest = max(d.textlength(o, font=fo) for o in opts) / S
        room = sw - 2 * m - 26
        cols = 3 if widest < room / 3 - 8 else 2 if widest < room / 2 - 8 else 1
        colw = room / cols
        for i, o in enumerate(opts):
            d.text(((m + 26 + (i % cols) * colw) * S, (y + (i // cols) * 18) * S), o, font=fo, fill=INK)
        y += -(-len(opts) // cols) * 18 + 14
    return img


def paste(canvas, layer, x, y):
    tmp = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    tmp.paste(layer, (x, y), layer)
    canvas.alpha_composite(tmp)


def place_sheet(canvas, sh, angle, xy):
    rot = sh.rotate(angle, resample=Image.BICUBIC, expand=True)
    x, y = xy[0] * S, xy[1] * S
    pad = 60 * S
    shadow = Image.new("RGBA", (rot.width + 2 * pad, rot.height + 2 * pad), (0, 0, 0, 0))
    sha = Image.new("RGBA", rot.size, (10, 18, 60, 0))
    sha.putalpha(rot.getchannel("A").point(lambda v: v * 0.42))
    shadow.alpha_composite(sha, (pad, pad))
    paste(canvas, shadow.filter(ImageFilter.GaussianBlur(16 * S)), x - pad + 10 * S, y - pad + 22 * S)
    paste(canvas, rot, x, y)


def spaced(d, x, y, text, fnt, fill, tracking):
    for ch in text:
        d.text((x, y), ch, font=fnt, fill=fill)
        x += d.textlength(ch, font=fnt) + tracking * S


def text_width(d, text, fnt, tracking):
    return sum(d.textlength(ch, font=fnt) for ch in text) + tracking * S * (len(text) - 1)


def pills(img: Image.Image, rows: list[str]):
    x0, tr, padx, pady, gap = 596, -1.5, 26, 19, 14
    stagger = [0, 22, 8, 34, 14, 28]
    max_w = W - x0 - 40 - max(stagger[: len(rows)])
    probe = ImageDraw.Draw(img)
    size = 70.0
    while size > 40 and max(text_width(probe, r, jakarta("800ExtraBold", size), tr) / S for r in rows) + 2 * padx > max_w:
        size -= 2
    fnt = jakarta("800ExtraBold", size)
    styles = [(WHITE, BLUE), (INK, WHITE), (WHITE, INK)]
    colours = [styles[i % 3] for i in range(len(rows) - 1)] + [(AMBER, INK)]

    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    shadows = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ld, sd = ImageDraw.Draw(layer), ImageDraw.Draw(shadows)
    cap = ld.textbbox((0, 0), "E", font=fnt)  # align on cap height, not the İ dot
    cap_top, cap_h = cap[1], (cap[3] - cap[1]) / S
    pill_h = cap_h + 2 * pady
    y = 116
    for i, (text, (bg, fg)) in enumerate(zip(rows, colours)):
        x = x0 + stagger[i % len(stagger)]
        box = (x, y, x + text_width(ld, text, fnt, tr) / S + 2 * padx, y + pill_h)
        sd.rounded_rectangle([(box[0] + 6) * S, (box[1] + 10) * S, (box[2] + 6) * S, (box[3] + 10) * S],
                             radius=pill_h / 2 * S, fill=(8, 14, 50, 110))
        ld.rounded_rectangle([v * S for v in box], radius=pill_h / 2 * S, fill=bg)
        spaced(ld, (x + padx) * S, (y + pady) * S - cap_top, text, fnt, fg, tr)
        y += pill_h + gap
    group = Image.alpha_composite(shadows.filter(ImageFilter.GaussianBlur(9 * S)), layer)
    group = group.rotate(4, resample=Image.BICUBIC, center=((x0 + 260) * S, 300 * S))
    return Image.alpha_composite(img, group), y


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("deneme")
    ap.add_argument("--cikti")
    ap.add_argument("--satir", action="append")
    ap.add_argument("--sorular")
    args = ap.parse_args()

    path = Path(args.deneme).resolve()
    exam = json.loads(path.read_text(encoding="utf-8"))
    info = parse_title(exam)
    rows = args.satir or info["rows"]
    if not rows:
        sys.exit(f"Başlıktan satır çıkarılamadı: {exam['baslik']!r}. --satir ile ver.")
    wanted = [int(n) for n in args.sorular.split(",")] if args.sorular else None
    questions = pick_questions(exam, path.parent, wanted)

    img = background()
    place_sheet(img, Image.new("RGBA", (SHEET_W * S, SHEET_H * S), (236, 240, 250, 255)), 3.5, (58, 92))
    place_sheet(img, sheet(info, exam, questions), -6, (18, 58))
    img, bottom = pills(img, rows)

    d = ImageDraw.Draw(img)
    meta = f"{len(exam['sorular'])} soru · {exam['sureDakika']} dakika · Ücretsiz"
    d.text(((596 + 8) * S, (bottom + 22) * S), meta, font=jakarta("700Bold", 26), fill=(232, 237, 255))

    lock = Image.open(KIT / "logo/lockup/ketalearn-lockup-horizontal-on-blue.png").convert("RGBA")
    lh = 40 * S
    lock = lock.resize((round(lock.width * lh / lock.height), lh), Image.LANCZOS)
    img.alpha_composite(lock, (W * S - lock.width - 48 * S, 40 * S))

    out = Path(args.cikti) if args.cikti else path.parent / "kapak-1200x630.png"
    img.resize((W, H), Image.LANCZOS).convert("RGB").save(out, optimize=True)
    print(f"{out}  satırlar={rows}  sorular={[n for n, _, _ in questions]}")


if __name__ == "__main__":
    main()
