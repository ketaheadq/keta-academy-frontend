# -*- coding: utf-8 -*-
"""
Blog yazısının arama motoru denetimi. create-blog.py her çalıştığında sonucu yazdırır; hiçbir şeyi
durdurmaz. Search Console verisi burada değil, blog-yazari becerisindedir.

  py scripts/blog_seo.py                                # content/blogs içindeki bütün yazılar
  py scripts/blog_seo.py ..\\content\\blogs\\yazim.md
"""
import re
import sys
import unicodedata
from pathlib import Path
from typing import Any, Dict, List, Set

DEFAULT_FOLDER = Path(__file__).resolve().parent.parent.parent / "content" / "blogs"
SITE = "ketalearn.cloud"
LINK = re.compile(r"(?<!!)\[[^\]]+\]\(([^)\s]+)\)")
# docs/pazarlama/marketing-brief.md: KetaLearn için kullanılmayacak ya da söz verilmeyecek ifadeler
# ("garantisi değildir" gibi olumsuz cümleler sorun değil)
SENSITIVE = re.compile(r"\b(garanti\w*(?![^.!?]{0,60}\b(?:değil|etmez|vermez|yok|sunmaz|olmaz|sayılmaz))|dershane\w*|etüt\w*|kursumuz\w*|kurslarımız\w*|en iyi site\w*)", re.I)
COMMON = {"nasil", "neden", "nedir", "icin", "rehberi", "rehber", "dogru", "ogrenci", "2026", "2027", "2028"}


def plain(text: str) -> str:
    """Karşılaştırma için: küçük harf, Türkçe işaretler ve noktalama olmadan."""
    text = text.replace("İ", "i").replace("I", "ı").lower().replace("ı", "i")
    text = "".join(c for c in unicodedata.normalize("NFKD", text) if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", text).strip()


def has_phrase(phrase: str, text: str) -> bool:
    """İfadenin her kelimesi metinde var mı? Türkçe ekler için kelimenin kökü (ilk 5 harf) aranır."""
    words = plain(text).split()
    return all(any(word.startswith(part[:5]) for word in words) for part in plain(phrase).split())


def topic(text: str) -> Set[str]:
    return {word[:5] for word in plain(text).split() if len(word) > 2 and word not in COMMON}


def front_matter(path: Path) -> Dict[str, str]:
    head = path.read_text(encoding="utf-8").split("\n---", 1)[0]
    pairs = (line.split(":", 1) for line in head.splitlines() if ":" in line)
    return {key.strip(): value.strip().strip("\"'") for key, value in pairs}


def similar_posts(slug: str, title: str, folder: Path) -> List[str]:
    """Aynı aramaya oynayan yazılar: başlık konuları büyük ölçüde örtüşenler."""
    mine = topic(title)
    found = []
    for path in sorted(folder.glob("*.md")):
        meta = front_matter(path)
        other = topic(meta.get("title", ""))
        if meta.get("slug", path.stem) != slug and mine and other and len(mine & other) / len(mine | other) >= 0.5:
            found.append(meta.get("slug", path.stem))
    return found


def check(slug: str, title: str, seo: Dict[str, Any], body: str, alt: str = "", folder: Path = DEFAULT_FOLDER) -> List[str]:
    """Düzeltilmesi iyi olacak noktalar; liste boşsa sorun yok."""
    issues: List[str] = []
    meta_title, description = seo["metaTitle"], seo["metaDescription"]
    if not 30 <= len(meta_title) <= 60:
        issues.append(f"metaTitle {len(meta_title)} karakter (30-60 olmalı)")
    if not 110 <= len(description) <= 160:
        issues.append(f"metaDescription {len(description)} karakter (110-160 olmalı)")

    text = re.sub(r"[*_>#`]", "", LINK.sub(lambda m: m.group(0)[1:].split("]")[0], body))
    words = text.split()
    headings = re.findall(r"^(#{1,6})[ \t]+(.+)$", body, re.M)
    if len(words) < 600:
        issues.append(f"yazı kısa: {len(words)} kelime (en az 600)")
    if len(headings) < 3:
        issues.append(f"yalnızca {len(headings)} ara başlık var (en az 3)")
    if any(level == "#" for level, _ in headings):
        issues.append("gövdede # başlık var; başlık zaten h1, ara başlıklar ## ile başlamalı")

    keyword = seo["keywords"].split(",")[0].strip()
    if not has_phrase(keyword, f"{title} {meta_title}"):
        issues.append(f'ana anahtar kelime başlıkta yok: "{keyword}" (keywords alanının ilki)')
    if not has_phrase(keyword, " ".join(words[:120])):
        issues.append(f'ana anahtar kelime ilk paragraflarda yok: "{keyword}"')

    links = LINK.findall(body)
    internal = [url for url in links if url.startswith("/") or SITE in url]
    if len(internal) < 2:
        issues.append(
            f"{len(internal)} site içi bağlantı (en az 2): /deneme-sinavlari, /yazili-sorulari/<sinif>/<ders>, /hesaplama/… ya da ilgili yazı")
    if not alt:
        issues.append("imageAlt boş")
    sensitive = sorted({m.group(0).lower() for m in SENSITIVE.finditer(text)})
    if sensitive:
        issues.append(f"bu ifadeleri kontrol et (marketing-brief.md): {', '.join(sensitive)}")
    similar = similar_posts(slug, title, folder)
    if similar:
        issues.append(f"aynı konuda yazı var, birbirinin sırasını düşürebilir: {', '.join(similar)}")
    return issues


def report(issues: List[str]) -> None:
    print("\n📈 SEO denetimi:" + (" sorun yok" if not issues else ""))
    for issue in issues:
        print(f"  • {issue}")


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    files = [Path(arg) for arg in sys.argv[1:]] or sorted(DEFAULT_FOLDER.glob("*.md"))
    for path in files:
        meta = front_matter(path)
        body = path.read_text(encoding="utf-8").split("\n---", 1)[-1]
        seo = {key: meta.get(key, "") for key in ("metaTitle", "metaDescription", "keywords")}
        print(f"\n{path.stem}", end="")
        report(check(meta.get("slug", path.stem), meta.get("title", ""), seo, body, meta.get("imageAlt", "")))


if __name__ == "__main__":
    main()
