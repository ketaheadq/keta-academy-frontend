# -*- coding: utf-8 -*-
"""
Markalı blog kapağı çizer: 1600x1000 JPEG, "Gece Mavisi" zemin. Solda logo, kategori, başlık ve kısa
açıklama; sağda yazının bölümleri ve okuma süresi. Uygun fotoğraf bulunamayınca ya da `cover: marka`
yazılınca kullanılır (create-blog.py). Pillow gerekir.

Tek başına denemek için:
  py scripts/blog_cover.py "Başlık" --ust "YKS" --alt "Kısa açıklama" --bolum "Bir" --bolum "İki" --cikti kapak.jpg
"""
import argparse
import io
import re
from pathlib import Path
from typing import List, Sequence, Tuple

from PIL import Image, ImageDraw, ImageFilter, ImageFont

KIT = Path(__file__).resolve().parent.parent / "marketing" / "brand-kit"
W, H = 1600, 1000
S = 2  # kenarlar yumuşak çıksın diye iki kat çizilip küçültülür

INK, BLUE, AMBER = (15, 23, 42), (41, 82, 227), (253, 185, 30)
WHITE, PERIWINKLE, MUTED, LINE = (247, 248, 252), (142, 164, 255), (142, 153, 176), (42, 53, 84)
PANEL = (18, 26, 47)
LEFT, TEXT_WIDTH = 110, 710
CARD = (890, 150, 1490, 850)

# Kapakta bilgi vermeyen bölüm başlıkları
SKIP = re.compile(r"^(sonuç|son söz|kaynak|özet|giriş|sık(ça)? sorulan)", re.I)


def font(weight: str, size: float) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(KIT / "fonts" / f"PlusJakartaSans_{weight}.ttf"), round(size * S))


def tr_upper(text: str) -> str:
    return text.replace("i", "İ").replace("ı", "I").upper()


def glow(canvas: Image.Image, centre: Tuple[int, int], radius: int, colour: Tuple[int, int, int], alpha: int) -> None:
    """Köşelerdeki yumuşak ışık. Küçük çizilip büyütülür; bulanıklaştırmaktan çok daha hızlıdır."""
    mask = Image.new("L", (W // 10, H // 10), 0)
    x, y, r = centre[0] // 10, centre[1] // 10, radius // 10
    ImageDraw.Draw(mask).ellipse((x - r, y - r, x + r, y + r), fill=alpha)
    mask = mask.filter(ImageFilter.GaussianBlur(r * 0.55)).resize(canvas.size, Image.Resampling.BICUBIC)
    canvas.paste(Image.new("RGB", canvas.size, colour), (0, 0), mask)


def wrap(draw: ImageDraw.ImageDraw, text: str, face: ImageFont.FreeTypeFont, width: float) -> List[str]:
    lines, line = [], ""
    for word in text.split():
        candidate = f"{line} {word}".strip()
        if line and draw.textlength(candidate, font=face) > width * S:
            lines.append(line)
            line = word
        else:
            line = candidate
    return [*lines, line] if line else lines


def clip(draw: ImageDraw.ImageDraw, text: str, face: ImageFont.FreeTypeFont, width: float, rows: int) -> List[str]:
    """En çok `rows` satır; sığmayan yer "…" ile kesilir."""
    lines = wrap(draw, text, face, width)
    if len(lines) <= rows:
        return lines
    last = lines[rows - 1]
    while last and draw.textlength(f"{last}…", font=face) > width * S:
        last = last[:-1]
    return [*lines[: rows - 1], last.rstrip(" ,;:.") + "…"]


def tracked(draw: ImageDraw.ImageDraw, xy: Tuple[float, float], text: str, face: ImageFont.FreeTypeFont,
            fill: Tuple[int, int, int], spacing: float) -> None:
    x, y = xy[0] * S, xy[1] * S
    for char in text:
        draw.text((x, y), char, font=face, fill=fill)
        x += draw.textlength(char, font=face) + spacing * S


def draw_title(draw: ImageDraw.ImageDraw, title: str, y: float) -> float:
    """Başlığı sığan en büyük boyda, ikinci yarısı açık mavi yazar; bittiği yeri döner."""
    head, separator, tail = title.partition(":")
    parts = [f"{head}{separator}", tail.strip()] if tail.strip() else [title]
    for size in range(88, 47, -4):
        face = font("800ExtraBold", size)
        blocks = [wrap(draw, part, face, TEXT_WIDTH) for part in parts]
        lines = [line for block in blocks for line in block]
        longest = max(draw.textlength(word, font=face) for word in title.split())
        if len(lines) <= (3 if size > 72 else 4) and longest <= TEXT_WIDTH * S:
            break
    white = len(blocks[0]) if len(blocks) > 1 else max(1, len(lines) // 2) if len(lines) > 1 else 1
    for i, line in enumerate(lines[:6]):
        draw.text((LEFT * S, y * S), line, font=face, fill=WHITE if i < white else PERIWINKLE)
        y += size * 1.16
    return y


def draw_panel(canvas: Image.Image, sections: Sequence[str], minutes: int) -> None:
    left, top, right, bottom = CARD
    shadow = Image.new("L", canvas.size, 0)
    ImageDraw.Draw(shadow).rounded_rectangle(
        (left * S, (top + 30) * S, right * S, (bottom + 30) * S), 40 * S, fill=150)
    canvas.paste((6, 10, 22), (0, 0), shadow.filter(ImageFilter.GaussianBlur(30 * S)))
    draw = ImageDraw.Draw(canvas)
    draw.rounded_rectangle([v * S for v in CARD], 40 * S, fill=PANEL, outline=LINE, width=S)

    x, inner = left + 48, right - left - 96
    small, body, number = font("600SemiBold", 19), font("600SemiBold", 27), font("600SemiBold", 21)
    y = top + 58
    tracked(draw, (x, y), "BU YAZIDA", small, MUTED, 1.6)
    y += 40
    limit = bottom - 190
    for i, section in enumerate(sections, 1):
        lines = clip(draw, section, body, inner - 56, 2)
        height = 32 + 34 * len(lines)
        if y + height > limit:
            break
        draw.line((x * S, y * S, (x + inner) * S, y * S), fill=LINE, width=S)
        draw.text((x * S, (y + 20) * S), f"{i:02d}", font=number, fill=MUTED)
        for row, line in enumerate(lines):
            draw.text(((x + 56) * S, (y + 15 + 34 * row) * S), line, font=body, fill=WHITE)
        y += height
    draw.line((x * S, y * S, (x + inner) * S, y * S), fill=LINE, width=S)
    tracked(draw, (x, bottom - 160), "OKUMA SÜRESİ", small, MUTED, 1.6)
    draw.text((x * S, (bottom - 138) * S), f"{minutes} dk", font=font("800ExtraBold", 74), fill=AMBER)


def render(title: str, eyebrow: str, subtitle: str, sections: Sequence[str], minutes: int) -> bytes:
    """Kapağı çizer ve JPEG baytlarını döner."""
    canvas = Image.new("RGB", (W * S, H * S), INK)
    glow(canvas, (1500, 0), 620, (58, 72, 128), 120)
    glow(canvas, (0, 1000), 420, (84, 62, 40), 90)
    draw_panel(canvas, [s for s in sections if not SKIP.match(s.strip())], minutes)

    lockup = Image.open(KIT / "logo/lockup/ketalearn-lockup-horizontal-on-dark.png").convert("RGBA")
    lockup = lockup.crop(lockup.getbbox())
    height = 54 * S
    lockup = lockup.resize((round(lockup.width * height / lockup.height), height), Image.Resampling.LANCZOS)
    canvas.paste(lockup, (LEFT * S, 130 * S), lockup)

    draw = ImageDraw.Draw(canvas)
    for i in range(56 * S):  # maviden kehribara kısa çizgi
        t = i / (56 * S)
        draw.line((LEFT * S + i, 263 * S, LEFT * S + i, 267 * S),
                  fill=tuple(round(a + (b - a) * t) for a, b in zip(PERIWINKLE, AMBER)))
    tracked(draw, (LEFT + 74, 249), tr_upper(eyebrow), font("600SemiBold", 25), (200, 207, 224), 1.8)

    y = draw_title(draw, title, 312)
    face = font("500Medium", 30)
    y += 30
    for line in clip(draw, subtitle, face, TEXT_WIDTH - 20, 4):
        draw.text((LEFT * S, y * S), line, font=face, fill=MUTED)
        y += 42

    out = io.BytesIO()
    canvas.resize((W, H), Image.Resampling.LANCZOS).save(out, "JPEG", quality=90, optimize=True, progressive=True)
    return out.getvalue()


def main() -> None:
    parser = argparse.ArgumentParser(description="Markalı blog kapağı çizer.")
    parser.add_argument("title")
    parser.add_argument("--ust", default="Blog", help="Başlığın üstündeki kısa etiket")
    parser.add_argument("--alt", default="", help="Başlığın altındaki açıklama")
    parser.add_argument("--bolum", action="append", default=[], help="Bölüm başlığı (tekrarlanabilir)")
    parser.add_argument("--dakika", type=int, default=5)
    parser.add_argument("--cikti", default="kapak.jpg")
    args = parser.parse_args()
    Path(args.cikti).write_bytes(render(args.title, args.ust, args.alt, args.bolum, args.dakika))
    print(args.cikti)


if __name__ == "__main__":
    main()
