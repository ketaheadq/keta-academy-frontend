# -*- coding: utf-8 -*-
"""
Blog yazısının dil denetimi ("insanlaştırma"nın ölçülen kısmı). Yapay zekâ yazısını ele veren,
bütün yazılarda aynı çıkan kalıpları sayar ve geçtikleri cümleyi gösterir. Amaç bir "yapay zekâ
dedektörünü" kandırmak değil, okurun her yazıda aynı cümleyi okumamasıdır. Nasıl düzeltileceği
blog-yazari becerisinin "İnsanlaştır" bölümündedir.

  py scripts/blog_dil.py                              # content/blogs içindeki bütün yazılar, özet
  py scripts/blog_dil.py ..\\content\\blogs\\yazim.md   # tek yazı, cümleleriyle

blog_seo.py --kapi bunu da çalıştırır: sınırı aşan yazı kimse okumadan yayınlanmaz.
"""
import re
import sys
from pathlib import Path
from typing import Dict, List, NamedTuple, Set

DEFAULT_FOLDER = Path(__file__).resolve().parent.parent.parent / "content" / "blogs"


class Pattern(NamedTuple):
    name: str
    regex: "re.Pattern[str]"
    limit: int  # bir yazıda en çok bu kadar


PATTERNS = [
    Pattern('"X değil, Y" karşıtlığı', re.compile(r"\bdeğil(?:dir)?\s*[,;:]", re.I), 2),
    Pattern("hazır söz", re.compile(
        r"\bunutma(?:yın)?\b|önemli olan|büyük önem|önem taşı|günümüz(?:de|ün)|sonuç olarak|özetle\b|şüphesiz|"
        r"göz önünde bulundur|rol oyna|anahtarı(?:dır)?\b|bir adım öne|yolculuğ|ipuçları", re.I), 1),
    Pattern("yazının kendini anlatması", re.compile(
        r"\bbu (?:rehber|yazı|içerik)(?:de|da|nin|nın|yi|yı)?\b", re.I), 1),
    Pattern("cümle ortasında uzun çizgi", re.compile(r"\s[—–]\s|—"), 1),
]
# Kimsenin yaşamadığı deneyim: yazıları bir öğretmen yazmıyor, yazmış gibi de gösterilmez.
FAKE = re.compile(
    r"\b(?:öğrencilerim\w*|derslerim(?:de|den)|sınıfım(?:da|dan)|yıllardır|tecrübe(?:me|mize|lerim\w*)|deneyim(?:ime|imize|lerim\w*)|"
    r"öğretmenlerimiz\w*|bir öğretmen olarak)\b", re.I)
CLOSING = re.compile(r"^(?:sonuç|son söz|özet|kapanış|kaynaklar ve son kontrol)\b", re.I)
HEDGE = re.compile(r"\w(?:abilir|ebilir)\w*", re.I)
SHARED = 8  # bu kadar kelimesi art arda aynı olan parça "kopya" sayılır


def lower(text: str) -> str:
    return text.replace("İ", "i").replace("I", "ı").lower()


def prose(body: str) -> str:
    """Yalnızca paragraflar: başlık, liste ve bağlantı adresi olmadan."""
    lines = [line for line in body.splitlines() if not re.match(r"\s*(?:#|[-*] |\d+\. |>|\||\*\*Son güncelleme)", line)]
    return re.sub(r"[*_`]", "", re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", "\n".join(lines)))


def sentences(text: str) -> List[str]:
    return [part.strip() for part in re.split(r"(?<=[.!?])\s+|\n+", text) if len(part.split()) > 1]


def shingles(body: str) -> Set[str]:
    words = re.findall(r"\w+", lower(prose(body)))
    return {" ".join(words[i:i + SHARED]) for i in range(len(words) - SHARED + 1)}


def body_of(path: Path) -> str:
    return path.read_text(encoding="utf-8").split("\n---", 1)[-1]


def problems(body: str, slug: str = "", folder: Path = DEFAULT_FOLDER) -> List[str]:
    """Sınırı aşan kalıplar, örnekleriyle; liste boşsa yazı geçer."""
    found: List[str] = []
    text = prose(body)
    parts = sentences(text)
    for name, regex, limit in PATTERNS:
        hits = [part for part in parts if regex.search(part)]
        if len(hits) > limit:
            shown = " / ".join(f"“{hit[:90]}”" for hit in hits[:4])
            found.append(f"{name}: {len(hits)} kez (en çok {limit}): {shown}")
    fake = FAKE.search(text)
    if fake:
        found.append(f'olmayan deneyim: "{fake.group(0)}"; yazıyı bir öğretmen yazmış gibi gösterme')
    headings = re.findall(r"^#{2,6}[ \t]+(.+)$", body, re.M)
    closing = [heading for heading in headings if CLOSING.match(heading.strip())]
    if closing:
        found.append(f'kalıp kapanış başlığı: "{closing[-1]}"; son bilgiyle bitir, kaynakları geçtikleri yerde ver')
    if len(parts) >= 15:
        lengths = [len(part.split()) for part in parts]
        mean = sum(lengths) / len(lengths)
        spread = (sum((n - mean) ** 2 for n in lengths) / len(lengths)) ** 0.5
        if spread < 4.5:
            found.append(f"cümleler tekdüze: hepsi {mean:.0f} kelime civarında; kısa ve uzun cümleyi karıştır")
        hedged = sum(1 for part in parts if HEDGE.search(part)) / len(parts)
        if hedged > 0.25:
            found.append(f"cümlelerin %{hedged * 100:.0f}'i \"-ebilir\" diyor (en çok %25); bildiğini düz söyle")
    items = re.findall(r"^\s*(?:[-*]|\d+\.) (.+)$", body, re.M)
    bold = [item for item in items if item.startswith("**")]
    if len(bold) > 12:
        found.append(f"{len(bold)} madde kalın etiketle başlıyor (en çok 12); bir kısmını düz cümleye çevir")
    mine = shingles(body)
    for path in sorted(folder.glob("*.md")):
        if path.stem == slug:
            continue
        shared = mine & shingles(body_of(path))
        if len(shared) > 3:
            found.append(f'{path.stem} ile aynı cümleler var: "{sorted(shared)[0]}…"')
    return found


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    files = [Path(arg) for arg in sys.argv[1:]]
    if files:
        for path in files:
            found = problems(body_of(path), path.stem, path.parent)
            print(f"\n🗣 {path.stem}:" + (" temiz" if not found else ""))
            for item in found:
                print(f"  ✗ {item}")
        return
    totals: Dict[str, int] = {}
    clean = 0
    files = sorted(DEFAULT_FOLDER.glob("*.md"))
    for path in files:
        found = problems(body_of(path), path.stem)
        clean += not found
        print(f"{len(found)}  {path.stem}")
        for item in found:
            name = re.sub(r"\s+", " ", re.sub(r"\d+", "N", item.split(":")[0].split(";")[0]))
            totals[name] = totals.get(name, 0) + 1
    print(f"\n{clean}/{len(files)} yazı temiz")
    for name, count in sorted(totals.items(), key=lambda pair: -pair[1]):
        print(f"  {count:3} yazıda  {name}")


if __name__ == "__main__":
    main()
