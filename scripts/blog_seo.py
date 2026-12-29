# -*- coding: utf-8 -*-
"""
Blog yazısının arama motoru denetimi ve yayın kapısı. create-blog.py her çalıştığında denetimi
yazdırır; bu hiçbir şeyi durdurmaz. Yayın kapısı (--kapi; create-blog.py --kalite, publish-blogs.py
--gunluk) ise kimsenin okumadan yayınladığı yazılar içindir: engelleyen bir sorun varsa yazı
yayınlanmaz. Search Console verisi burada değil, blog-yazari becerisindedir.

  py scripts/blog_seo.py                                # content/blogs içindeki bütün yazılar
  py scripts/blog_seo.py ..\\content\\blogs\\yazim.md
  py scripts/blog_seo.py --kapi ..\\content\\blogs\\yazim.md   # yayın kapısı; bağlantıları da açar. Sorun varsa çıkış kodu 2
"""
import re
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Set, Tuple

import blog_dil

DEFAULT_FOLDER = Path(__file__).resolve().parent.parent.parent / "content" / "blogs"
SITE = "ketalearn.cloud"
LINK = re.compile(r"(?<!!)\[[^\]]+\]\(([^)\s]+)\)")
# KetaLearn için kullanılmayacak ya da söz verilmeyecek ifadeler
# ("garantisi değildir" gibi olumsuz cümleler sorun değil)
SENSITIVE = re.compile(r"\b(garanti\w*(?![^.!?]{0,60}\b(?:değil|etmez|vermez|yok|sunmaz|olmaz|sayılmaz|yerine))|dershane\w*|etüt\w*|kursumuz\w*|kurslarımız\w*|en iyi site\w*)", re.I)
# Gün ve ay adıyla yazılmış tarih: başvuru, sınav, sonuç günü gibi yanlış olursa zarar veren bilgi
DATE = re.compile(r"\b\d{1,2}\s+(?:Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\b")
# Yazının kendi bakım tarihleri sayılmaz: "Son güncelleme: …", "… 27 Kasım 2026'da yeniden kontrol edildi"
UPDATED = re.compile(r"son güncelleme[^\n]*|[^.\n]*\b(?:kontrol edildi|güncellendi|doğrulandı)\b", re.I)
OFFICIAL = re.compile(r"^https?://[^/]*\.(?:gov|edu|k12)(?:\.tr)?(?:[/:?#]|$)|^https?://[^/]*\.europa\.eu(?:[/:?#]|$)", re.I)
# Yazarken bırakılıp unutulan yer tutucular
PLACEHOLDER = re.compile(r"\b(?:TODO|TBD|XXX|lorem ipsum)\b|\[(?:kaynak|link|bağlantı|tarih)[^\]]*\](?!\()|\{\{", re.I)
# Dış servislere sitenin adı gönderilmez
USER_AGENT = "Mozilla/5.0 (compatible; LinkCheck/1.0)"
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


def visible_text(body: str) -> str:
    """Okurun gördüğü metin: bağlantı adresleri ve biçim işaretleri olmadan."""
    return re.sub(r"[*_>#`]", "", LINK.sub(lambda m: m.group(0)[1:].split("]")[0], body))


def link_status(url: str, site_url: str) -> int:
    """Bağlantının HTTP durumu; site içi yollar site_url'e göre açılır. Hiç açılamadıysa 0."""
    full = url if url.startswith(("http://", "https://")) else site_url.rstrip("/") + url
    full = urllib.parse.quote(full, safe="/:?=&%#@+,;~()!$'*")
    request = urllib.request.Request(full, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(request, timeout=25) as response:
            return response.status
    except urllib.error.HTTPError as err:
        return err.code
    except (urllib.error.URLError, TimeoutError, OSError, ValueError):
        return 0


def check_links(body: str, site_url: str) -> Tuple[List[str], List[str]]:
    """(kırık, doğrulanamayan) bağlantılar. Site içi bağlantı 200 dönmeli; dış bağlantıda yalnızca
    "sayfa yok" (404, 410) ve açılmayan alan adı kırık sayılır, robotları geri çeviren siteler değil."""
    broken, unverified = [], []
    for url in dict.fromkeys(LINK.findall(body)):
        internal = url.startswith("/") or SITE in urllib.parse.urlparse(url).netloc
        if not internal and not url.startswith(("http://", "https://")):
            continue  # mailto:, #bölüm
        status = link_status(url, site_url)
        if status == 200:
            continue
        if internal or status in (404, 410):
            broken.append(f"{url} → {status or 'açılmadı'}")
        else:
            unverified.append(f"{url} → {status or 'açılmadı'}")
    return broken, unverified


def blockers(slug: str, title: str, body: str, folder: Path = DEFAULT_FOLDER, site_url: str = "") -> List[str]:
    """Yayın kapısı: yazının okunmadan yayınlanmasına engel olan sorunlar. site_url verilirse bağlantılar da açılır."""
    found: List[str] = []
    text = visible_text(body)
    words = len(text.split())
    headings = re.findall(r"^(#{1,6})[ \t]+(.+)$", body, re.M)
    links = LINK.findall(body)
    internal = [url for url in links if url.startswith("/") or SITE in url]
    if words < 600:
        found.append(f"yazı kısa: {words} kelime (en az 600)")
    if len(headings) < 3:
        found.append(f"yalnızca {len(headings)} ara başlık var (en az 3)")
    if any(level == "#" for level, _ in headings):
        found.append("gövdede # başlık var; ara başlıklar ## ile başlamalı")
    if len(internal) < 2:
        found.append(f"{len(internal)} site içi bağlantı (en az 2)")
    placeholder = PLACEHOLDER.search(body)
    if placeholder:
        found.append(f'yer tutucu kalmış: "{placeholder.group(0)}"')
    sensitive = sorted({m.group(0).lower() for m in SENSITIVE.finditer(text)})
    if sensitive:
        found.append(f"söylenmemesi gereken ifade: {', '.join(sensitive)}")
    dates = sorted({m.group(0) for m in DATE.finditer(UPDATED.sub("", text))})
    if dates and not any(OFFICIAL.match(url) for url in links):
        found.append(f"tarih var ({', '.join(dates[:3])}) ama resmî kaynağa (gov.tr, edu.tr gibi) bağlantı yok")
    similar = similar_posts(slug, title, folder)
    if similar:
        found.append(f"aynı konuda yazı var: {', '.join(similar)}")
    found.extend(blog_dil.problems(body, slug, folder))
    if site_url:
        broken, unverified = check_links(body, site_url)
        found.extend(f"kırık bağlantı: {link}" for link in broken)
        for link in unverified:
            print(f"  (doğrulanamadı, elle bak: {link})")
    return found


def report_blockers(found: List[str]) -> None:
    print("\n🚦 Yayın kapısı:" + (" geçti" if not found else " GEÇMEDİ"))
    for item in found:
        print(f"  ✗ {item}")


def check(slug: str, title: str, seo: Dict[str, Any], body: str, alt: str = "", folder: Path = DEFAULT_FOLDER) -> List[str]:
    """Düzeltilmesi iyi olacak noktalar; liste boşsa sorun yok."""
    issues: List[str] = []
    meta_title, description = seo["metaTitle"], seo["metaDescription"]
    if not 30 <= len(meta_title) <= 60:
        issues.append(f"metaTitle {len(meta_title)} karakter (30-60 olmalı)")
    if not 110 <= len(description) <= 160:
        issues.append(f"metaDescription {len(description)} karakter (110-160 olmalı)")

    text = visible_text(body)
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
        issues.append(f"bu ifadeleri kontrol et: {', '.join(sensitive)}")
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
    arguments = [arg for arg in sys.argv[1:] if arg != "--kapi"]
    gate = len(arguments) != len(sys.argv) - 1
    files = [Path(arg) for arg in arguments] or sorted(DEFAULT_FOLDER.glob("*.md"))
    blocked = False
    for path in files:
        meta = front_matter(path)
        body = path.read_text(encoding="utf-8").split("\n---", 1)[-1]
        seo = {key: meta.get(key, "") for key in ("metaTitle", "metaDescription", "keywords")}
        slug, title = meta.get("slug", path.stem), meta.get("title", "")
        print(f"\n{path.stem}", end="")
        report(check(slug, title, seo, body, meta.get("imageAlt", ""), path.parent))
        if gate:
            found = blockers(slug, title, body, path.parent, f"https://{SITE}")
            report_blockers(found)
            blocked = blocked or bool(found)
    sys.exit(2 if blocked else 0)


if __name__ == "__main__":
    main()
