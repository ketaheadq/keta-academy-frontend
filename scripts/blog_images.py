# -*- coding: utf-8 -*-
"""
Blog kapağı için ücretsiz kullanılabilir fotoğraf bulur (create-blog.py ve publish-blogs.py kullanır).

Kaynaklar, sırasıyla:
  Pexels      PEXELS_API_KEY varsa.   Ücretsiz anahtar: https://www.pexels.com/api/
  Pixabay     PIXABAY_API_KEY varsa.  Ücretsiz anahtar: https://pixabay.com/api/docs/
  Openverse   Anahtarsız günde yalnızca 10 arama; OPENVERSE_CLIENT_ID + OPENVERSE_CLIENT_SECRET ile çok daha fazlası.
  Wikimedia   Anahtarsız.
  NASA        Anahtarsız; yalnızca uzay konularında.
Hiçbiri uygun fotoğraf vermezse ve yazıda aiImage varsa kapak yapay zekâyla üretilir (create-blog.py:
Cloudflare Workers AI ücretsiz kotası ya da OpenAI); o da yoksa markalı kapak çizilir.
Unsplash bilerek yok: API kuralları görselin kendi adresinden gösterilmesini şart koşuyor, biz ise
siteye kopyasını yüklüyoruz.

Sorgu biçimi: "|" ile ayrılmış kısa İngilizce seçenekler, her biri 2-3 kelime:
  imageQuery: student planner | desk calendar | notebook pen
Openverse ve Wikimedia bütün kelimeleri birden aradığı için uzun sorgular sonuç vermez; uzun yazılmışsa
kısaltılarak denenir.

Adaylar sorguya uygunluk, biçim (yatay), çözünürlük ve kaynağa göre puanlanır. MIN_SCORE altında kalanlar
kullanılmaz: ilgisiz bir fotoğraf yerine markalı kapak (blog_cover.py) konur.
"""
import hashlib
import io
import json
import os
import re
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Set, Tuple

# Dış servislere sitenin adı gönderilmez
USER_AGENT = "BlogCoverFinder/2.0"
COVER_SIZE = (1600, 1000)  # sitedeki kapak alanı 16:10
MIN_WIDTH = 1200  # Google Discover büyük görsel için en az 1200 piksel ister
MIN_SCORE = 50
MAX_BYTES = 40_000_000

CACHE_DIR = Path(tempfile.gettempdir()) / "ketalearn-blog-images"
CACHE_SECONDS = 7 * 24 * 3600
MANIFEST_NAME = "kaynaklar.json"

STOPWORDS = {"a", "an", "and", "at", "by", "for", "from", "in", "into", "of", "on", "or", "the", "to", "using", "with"}
# Aramayı daraltıp görsele bir şey katmayan sıfat ve fiiller
WEAK = {
    "analyzing", "calm", "checking", "collaborating", "eighth", "evening", "grade", "healthy", "high", "international",
    "marking", "modern", "new", "planning", "practice", "preparing", "protecting", "reading", "reviewing", "school",
    "solving", "studying", "suspicious", "turkish", "verifying", "worried", "writing", "young",
}
PEOPLE = {"student", "students", "teenager", "teenagers", "teen", "parent", "people", "person", "teacher", "kids"}
SPACE = {"space", "satellite", "satellites", "rocket", "astronaut", "orbit", "nasa"}
# Kapak olamayacak kayıtlar: belge taramaları, haritalar, logolar, arşiv fotoğrafları
UNSUITABLE = re.compile(
    r"\b(map|logo|diagram|chart|graph|flag|stamp|poster|scan|page|manuscript|coat of arms|screenshot|icon|painting|"
    r"engraving|drawing|archive|vintage|circa|cemetery|grave|protest|building|plaque|1[89]\d\d)\b", re.I)
# Model izni olmayan açık lisanslı arşivlerde tanınabilir kişilerden kaçın
PORTRAIT = re.compile(r"\b(portrait|selfie|smiling|smile|headshot|mr|mrs|president|minister|girl|boy)\b", re.I)


class SourceError(RuntimeError):
    """Bir kaynak yanıt vermedi; diğerleriyle devam edilir."""


@dataclass
class Photo:
    source: str
    id: str
    title: str
    text: str  # puanlamada aranan metin: başlık + etiketler + açıklama
    width: int
    height: int
    url: str
    thumb: str
    page: str
    creator: str = ""
    license: str = ""
    license_url: str = ""
    rank: int = 0
    score: float = 0

    @property
    def key(self) -> str:
        return f"{self.source}:{self.id}"

    def attribution(self) -> str:
        """Görselin altında görünen satır. Creative Commons lisansları yazar, lisans ve bağlantı ister."""
        line = f"Fotoğraf: {self.creator or 'bilinmeyen'} / {self.source}"
        if self.license:
            line += f" — {self.license}"
        if self.license_url:
            line += f" ({self.license_url})"
        return line


# ─── HTTP ───────────────────────────────────────────────────────────────────

def _open(url: str, headers: Optional[Dict[str, str]] = None, data: Optional[bytes] = None) -> bytes:
    request = urllib.request.Request(url, data=data, headers={"User-Agent": USER_AGENT, **(headers or {})})
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read(MAX_BYTES + 1)


def _reason(err: Exception) -> str:
    """Hatanın kısa açıklaması. Adres yazılmaz: Pixabay'in adresinde anahtar bulunur."""
    if isinstance(err, urllib.error.HTTPError):
        return {401: "anahtar geçersiz (401)", 403: "erişim reddedildi (403)", 429: "arama hakkı doldu (429)"}.get(
            err.code, f"HTTP {err.code}")
    return str(getattr(err, "reason", err)) or type(err).__name__


def get_json(url: str, headers: Optional[Dict[str, str]] = None, secret: str = "") -> Any:
    """JSON okur. Başarılı yanıtlar bir hafta saklanır: günlük hak boşa gitmesin. `secret` diske yazılmaz."""
    cache_key = url.replace(secret, "") if secret else url
    cached = CACHE_DIR / f"{hashlib.sha256(cache_key.encode()).hexdigest()[:32]}.json"
    try:
        if time.time() - cached.stat().st_mtime < CACHE_SECONDS:
            return json.loads(cached.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        pass
    result: Any = None
    for attempt in range(3):
        try:
            result = json.loads(_open(url, {"Accept": "application/json", **(headers or {})}))
        except urllib.error.HTTPError as err:
            # 429'da beklemek yaramaz (Openverse'te hak ertesi gün yenilenir).
            if err.code < 500 or attempt == 2:
                raise SourceError(_reason(err)) from err
        except (OSError, ValueError) as err:
            if attempt == 2:
                raise SourceError(_reason(err)) from err
        else:
            # Wikimedia yoğunken 200 koduyla {"error": …} döner; biraz bekleyince çalışır.
            if not (isinstance(result, dict) and result.get("error")):
                break
            if attempt == 2:
                raise SourceError(str(result["error"].get("info") or result["error"])[:120])
        time.sleep(3 * (attempt + 1))
    try:
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        cached.write_text(json.dumps(result), encoding="utf-8")
    except OSError:
        pass
    return result


# ─── Sorgular ───────────────────────────────────────────────────────────────

def _words(text: str) -> List[str]:
    return [w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in STOPWORDS]


def query_options(query: str) -> List[str]:
    return [part.strip() for part in query.split("|") if part.strip()]


def short_queries(query: str, limit: int = 4) -> List[str]:
    """Bütün kelimeleri arayan kaynaklar için 2-3 kelimelik sorgular, en belirginden genele."""
    found: List[str] = []

    def add(words: List[str]) -> None:
        text = " ".join(words)
        if text and text not in found:
            found.append(text)

    for option in query_options(query):
        words = _words(option)
        if len(words) <= 3:
            add(words)
    for option in query_options(query):
        words = _words(option)
        core = [w for w in words if w not in WEAK] or words
        things = [w for w in core if w not in PEOPLE]
        person = [w for w in core if w in PEOPLE][:1]
        add(person + things[:2])
        add(things[:2])
        add(person + things[:1])
        add(person + things[-1:])
    return found[:limit]


# ─── Kaynaklar ──────────────────────────────────────────────────────────────

def search_pexels(query: str) -> List[Photo]:
    key = os.environ["PEXELS_API_KEY"]
    params = urllib.parse.urlencode({"query": query, "orientation": "landscape", "per_page": 15})
    data = get_json(f"https://api.pexels.com/v1/search?{params}", {"Authorization": key})
    return [
        Photo("Pexels", str(p["id"]), p.get("alt") or query, p.get("alt") or "", p["width"], p["height"],
              p["src"]["original"] + "?auto=compress&cs=tinysrgb&w=1920", p["src"]["medium"], p["url"],
              p.get("photographer") or "", "Pexels Lisansı", "https://www.pexels.com/license/")
        for p in data.get("photos") or []
    ]


def search_pixabay(query: str) -> List[Photo]:
    key = os.environ["PIXABAY_API_KEY"]
    params = urllib.parse.urlencode({
        "key": key, "q": query[:100], "image_type": "photo", "orientation": "horizontal", "safesearch": "true",
        "min_width": MIN_WIDTH, "per_page": 15,
    })
    data = get_json(f"https://pixabay.com/api/?{params}", secret=key)
    return [
        # largeImageURL en çok 1280 piksel genişliğindedir
        Photo("Pixabay", str(p["id"]), p.get("tags") or query, p.get("tags") or "", 1280,
              round(1280 * p["imageHeight"] / p["imageWidth"]), p["largeImageURL"], p["webformatURL"], p["pageURL"],
              p.get("user") or "", "Pixabay Lisansı", "https://pixabay.com/service/license-summary/")
        for p in data.get("hits") or []
    ]


_openverse_token: Dict[str, str] = {}


def _openverse_headers() -> Dict[str, str]:
    client, secret = os.environ.get("OPENVERSE_CLIENT_ID"), os.environ.get("OPENVERSE_CLIENT_SECRET")
    if not (client and secret):
        return {}
    if not _openverse_token:
        body = urllib.parse.urlencode(
            {"grant_type": "client_credentials", "client_id": client, "client_secret": secret}).encode()
        try:
            answer = json.loads(_open("https://api.openverse.org/v1/auth_tokens/token/", data=body))
            _openverse_token["value"] = answer["access_token"]
        except (OSError, ValueError, KeyError) as err:
            raise SourceError(f"giriş yapılamadı: {_reason(err)}") from err
    return {"Authorization": f"Bearer {_openverse_token['value']}"}


def search_openverse(query: str) -> List[Photo]:
    # commercial: site ticari; modification: kapağı 16:10 kırpıyoruz
    params = urllib.parse.urlencode({
        "q": query, "license_type": "commercial,modification", "mature": "false", "category": "photograph",
        "page_size": 20,
    })
    data = get_json(f"https://api.openverse.org/v1/images/?{params}", _openverse_headers())
    photos = []
    for p in data.get("results") or []:
        code, version = str(p.get("license") or "").lower(), str(p.get("license_version") or "")
        name = {"cc0": "CC0", "pdm": "Kamu malı"}.get(code, f"CC {code.upper()} {version}".strip())
        tags = " ".join(t.get("name", "") for t in p.get("tags") or [])
        photos.append(Photo(
            f"{p.get('source') or 'Openverse'}".capitalize(), str(p["id"]), p.get("title") or query,
            f"{p.get('title') or ''} {tags}", p.get("width") or 0, p.get("height") or 0, p["url"],
            p.get("thumbnail") or p["url"], p.get("foreign_landing_url") or p["url"], p.get("creator") or "",
            name, p.get("license_url") or ""))
    return photos


def search_wikimedia(query: str) -> List[Photo]:
    params = urllib.parse.urlencode({
        "action": "query", "format": "json", "generator": "search", "gsrnamespace": 6, "gsrlimit": 20,
        "gsrsearch": f"{query} filetype:bitmap filew:>{MIN_WIDTH}", "prop": "imageinfo",
        "iiprop": "url|size|extmetadata", "iiurlwidth": 1920,
        "iiextmetadatafilter": "LicenseShortName|LicenseUrl|Artist|ImageDescription|Categories",
    })
    data = get_json(f"https://commons.wikimedia.org/w/api.php?{params}")
    time.sleep(1)  # art arda aramalarda "too busy" döner
    photos = []
    for p in sorted(((data.get("query") or {}).get("pages") or {}).values(), key=lambda p: p.get("index", 0)):
        info = (p.get("imageinfo") or [{}])[0]
        meta = {k: re.sub(r"<[^>]+>", "", str(v.get("value", ""))).strip()
                for k, v in (info.get("extmetadata") or {}).items()}
        license_name = meta.get("LicenseShortName", "")
        if not re.match(r"(CC0|CC BY(-SA)? \d|Public domain)", license_name):
            continue
        title = re.sub(r"\.\w+$", "", p["title"].removeprefix("File:"))
        full = info.get("thumburl") or info["url"]
        photos.append(Photo(
            "Wikimedia", str(p["pageid"]), title, f"{title} {meta.get('ImageDescription', '')[:300]} {meta.get('Categories', '')}",
            info.get("width") or 0, info.get("height") or 0, full, full.replace("/1920px-", "/500px-"),
            info.get("descriptionurl") or "", re.sub(r"\s+", " ", meta.get("Artist", ""))[:80],
            {"Public domain": "Kamu malı"}.get(license_name, license_name), meta.get("LicenseUrl", "")))
    return photos


def search_nasa(query: str) -> List[Photo]:
    params = urllib.parse.urlencode({"q": query, "media_type": "image", "page_size": 15})
    data = get_json(f"https://images-api.nasa.gov/search?{params}")
    photos = []
    for item in (data.get("collection") or {}).get("items") or []:
        info = (item.get("data") or [{}])[0]
        # Her boy her görselde yok; listelenenlerden kapağa yetecek en küçüğünü al
        links = [link for link in item.get("links") or [] if re.search(r"\.(jpe?g|png)$", link.get("href", ""), re.I)]
        if not links or not info.get("nasa_id"):
            continue
        sized = sorted((link for link in links if link.get("width")), key=lambda link: link["width"])
        full = next((link for link in sized if link["width"] >= COVER_SIZE[0]), sized[-1] if sized else links[0])
        thumb = next((link["href"] for link in links if link.get("rel") == "preview"), full["href"])
        photos.append(Photo(
            "NASA", info["nasa_id"], info.get("title") or query,
            f"{info.get('title', '')} {' '.join(info.get('keywords') or [])}",
            full.get("width") or 0, full.get("height") or 0, full["href"].replace(" ", "%20"), thumb.replace(" ", "%20"),
            f"https://images.nasa.gov/details/{urllib.parse.quote(info['nasa_id'])}", "NASA", "Kamu malı"))
    return photos


@dataclass
class Source:
    name: str
    search: Callable[[str], List[Photo]]
    short: bool  # bütün kelimeleri birden arar: kısa sorgu ister
    searches: int  # yazı başına en çok arama
    bonus: int  # hazır stok fotoğraflar kapak için arşivlerden daha uygundur


def available_sources(query: str) -> List[Source]:
    sources = []
    if os.environ.get("PEXELS_API_KEY"):
        sources.append(Source("Pexels", search_pexels, False, 2, 25))
    if os.environ.get("PIXABAY_API_KEY"):
        sources.append(Source("Pixabay", search_pixabay, True, 2, 15))
    if SPACE & set(_words(query)):
        sources.append(Source("NASA", search_nasa, True, 1, 10))
    sources.append(Source("Openverse", search_openverse, True, 2, 0))
    sources.append(Source("Wikimedia", search_wikimedia, True, 3, 0))
    return sources


# ─── Puanlama ───────────────────────────────────────────────────────────────

def _stem(word: str) -> str:
    return re.sub(r"(ies|es|s|ing)$", "", word) if len(word) > 4 else word


def score(photo: Photo, query: str, bonus: int) -> float:
    """0-100 arası uygunluk; kapak olamayacaklar eksiye düşer."""
    if photo.width < MIN_WIDTH or photo.height <= 0 or photo.width / photo.height < 1.2:
        return -1  # küçük, dikey ya da kare
    text = {_stem(w) for w in _words(photo.text)}
    best = 0.0
    for option in query_options(query):
        words = {_stem(w) for w in _words(option)}
        core = {_stem(w) for w in _words(option) if w not in WEAK} or words
        # Asıl nesneler tutmuyorsa sıfatların tutması yetmez.
        best = max(best, 0.8 * len(core & text) / len(core) + 0.2 * len(words & text) / len(words))
    value = 65 * best + bonus - min(photo.rank, 15)
    ratio = photo.width / photo.height
    value += 10 if 1.4 <= ratio <= 1.9 else 0
    if UNSUITABLE.search(photo.title):
        value -= 60
    if not bonus and PORTRAIT.search(photo.title):
        value -= 25
    return round(value, 1)


def find_photos(query: str, used: Optional[Set[str]] = None, limit: int = 12) -> Tuple[List[Photo], List[str]]:
    """(puana göre sıralı adaylar, notlar). `used`: başka yazılarda kullanılmış görseller, elenir."""
    notes: List[str] = []
    found: Dict[str, Photo] = {}
    for source in available_sources(query):
        queries = short_queries(query) if source.short else query_options(query)
        count = 0
        for text in queries[: source.searches]:
            try:
                results = source.search(text)
            except SourceError as err:
                notes.append(f"⚠️  {source.name}: {err}")
                break
            count += len(results)
            for rank, photo in enumerate(results):
                photo.rank = rank
                photo.score = score(photo, query, source.bonus)
                if photo.key not in found or photo.score > found[photo.key].score:
                    found[photo.key] = photo
        notes.append(f"🔎 {source.name}: {count} görsel ({', '.join(queries[: source.searches])})")
    ranked = sorted(found.values(), key=lambda p: -p.score)
    # Aynı çekimin art arda kareleri aday listesini doldurmasın
    picked, titles = [], set()
    for photo in ranked:
        series = re.sub(r"[\W\d_]+", "", photo.title.lower())
        if photo.score < 0 or photo.key in (used or set()) or (series and series in titles):
            continue
        titles.add(series)
        picked.append(photo)
    return picked[:limit], notes


# ─── İndirme ve işleme ──────────────────────────────────────────────────────

def to_cover(raw: bytes, min_width: float = MIN_WIDTH * 0.9) -> bytes:
    """Fotoğrafı 1600x1000 JPEG'e kırpar; konum bilgisi gibi gömülü veriler silinir."""
    from PIL import Image, ImageOps

    image = ImageOps.exif_transpose(Image.open(io.BytesIO(raw)))
    # Zemini silinmiş görseller: saydam yerlerin altında bozuk renkler kalır, kapak olmaz
    if image.has_transparency_data and image.convert("RGBA").getchannel("A").getextrema()[0] < 250:
        raise SourceError("görselin zemini saydam")
    image = image.convert("RGB")
    if image.width < min_width:
        raise SourceError(f"indirilen görsel küçük ({image.width}x{image.height})")
    image = ImageOps.fit(image, COVER_SIZE, Image.Resampling.LANCZOS, centering=(0.5, 0.4))
    out = io.BytesIO()
    image.save(out, "JPEG", quality=84, optimize=True, progressive=True)
    return out.getvalue()


def download(photo: Photo) -> bytes:
    """Görseli indirip kapağa çevirir; olmazsa SourceError."""
    for attempt in range(2):
        try:
            raw = _open(photo.url)
            if len(raw) > MAX_BYTES:
                raise SourceError("dosya çok büyük")
            return to_cover(raw)
        except urllib.error.HTTPError as err:
            if err.code != 429 or attempt:
                raise SourceError(_reason(err)) from err
            time.sleep(5)
        except (urllib.error.URLError, ConnectionError, TimeoutError) as err:  # bağlantı koptu
            if attempt:
                raise SourceError(_reason(err)) from err
            time.sleep(2)
        except (OSError, ValueError) as err:  # Pillow'un açamadığı dosya da OSError'dır
            raise SourceError(_reason(err)) from err
    raise SourceError("indirilemedi")


def contact_sheet(photos: List[Photo], path: Path, first: Optional[Path] = None) -> None:
    """Adayları numaralı tek bir görselde toplar. `first`: 0 numaraya konacak görsel (markalı kapak)."""
    from PIL import Image, ImageDraw, ImageFont, ImageOps

    cell, gap, columns = (400, 250), 10, 4
    entries: List[Tuple[str, Optional[bytes]]] = []
    if first:
        entries.append(("0  markalı kapak", first.read_bytes()))
    for number, photo in enumerate(photos, 1):
        try:
            entries.append((f"{number}  {photo.source}  {photo.score:g}", _open(photo.thumb)))
        except OSError:
            entries.append((f"{number}  {photo.source}  (önizleme yok)", None))
    rows = -(-len(entries) // columns)
    sheet = Image.new("RGB", (columns * (cell[0] + gap) + gap, rows * (cell[1] + 28 + gap) + gap), "white")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(18)
    for i, (label, raw) in enumerate(entries):
        x, y = gap + (i % columns) * (cell[0] + gap), gap + (i // columns) * (cell[1] + 28 + gap)
        draw.text((x, y), label, fill="black", font=font)
        if raw:
            try:
                sheet.paste(ImageOps.fit(Image.open(io.BytesIO(raw)).convert("RGB"), cell), (x, y + 26))
            except OSError:
                pass
    path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(path, quality=85)


# ─── Kaynak kaydı ───────────────────────────────────────────────────────────
# content/images/kaynaklar.json: hangi kapak nereden geldi. Atıf yazının sonraki yüklemelerinde de
# korunur, aynı fotoğraf iki yazıda kullanılmaz.

def read_manifest(image_dir: Path) -> Dict[str, Dict[str, Any]]:
    try:
        return json.loads((image_dir / MANIFEST_NAME).read_text(encoding="utf-8"))
    except FileNotFoundError:
        return {}


def record(image_dir: Path, slug: str, photo: Optional[Photo], query: str = "", source: str = "KetaLearn") -> None:
    """Kapağın kaynağını yazar. photo None ise kapak bizimdir (markalı ya da yapay zekâ) ve atıf gerekmez."""
    manifest = read_manifest(image_dir)
    if photo:
        entry = {k: v for k, v in asdict(photo).items() if k in
                 ("source", "id", "title", "page", "creator", "license", "license_url")}
        manifest[slug] = {**entry, "query": query, "caption": photo.attribution()}
    else:
        manifest[slug] = {"source": source, "caption": "", **({"query": query} if query else {})}
    image_dir.mkdir(parents=True, exist_ok=True)
    (image_dir / MANIFEST_NAME).write_text(
        json.dumps(dict(sorted(manifest.items())), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def used_photos(image_dir: Path, slug: str) -> Set[str]:
    """Diğer yazıların kapaklarında kullanılan fotoğraflar."""
    return {f"{m['source']}:{m['id']}" for s, m in read_manifest(image_dir).items() if s != slug and m.get("id")}
