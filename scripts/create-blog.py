# -*- coding: utf-8 -*-
"""
Markdown dosyasını (veya komut satırı argümanlarını) sitenin "blocks" formatına
çevirip içerik API'siyle (/api/icerik, bkz. BACKEND.md) blog yazısı olarak yükler. Başlıklar, listeler, alıntılar ve görseller
otomatik dönüştürülür; SEO alanları verilmezse üretilir. Blog yazılarında kod
bloğu veya satır içi kod kullanma; içeriği başlıklar, paragraflar, listeler,
alıntılar ve görsellerle anlat.

Kullanım (PowerShell):
  # 0. Bir kez: frontend/.env.local dosyasına canlı sitenin anahtarı
  #    (Vercel'deki ICERIK_API_TOKEN ile aynı değer)
  #      ICERIK_API_TOKEN_PROD=...

  # 1. Markdown dosyasından blog oluştur ve yayınla:
  python scripts/create-blog.py bloglarim/sinav-kaygisi.md

  # 2. Her şeyi komut satırından ver:
  python scripts/create-blog.py `
      --title "Sınav Kaygısıyla Başa Çıkma" `
      --body-file icerik.md `
      --category Lise `
      --image ./kapak.png `
      --meta-title "Sınav Kaygısı | KetaLearn" `
      --meta-description "Sınav kaygısını azaltmanın 5 pratik yolu." `
      --keywords "sınav kaygısı, motivasyon, lise"

  # 3. Kapak: hiçbir şey belirtilmezse ücretsiz fotoğraf aranır (Pexels, Pixabay, Openverse,
  #    Wikimedia, NASA; bkz. blog_images.py), yeterince uygunu yoksa markalı kapak çizilir.
  #    Seçimi kendin yapmak için (siteye dokunmaz):
  python scripts/create-blog.py yazi.md --adaylar     # numaralı aday sayfası: content/images/adaylar/
  python scripts/create-blog.py yazi.md --aday 3      # 3 numarayı kapak yap (0 = markalı kapak)
  python scripts/create-blog.py yazi.md --stock-image "exam desk | notebook pen"   # yeniden ara

  # 4. Kapak görselini yapay zekâ ile üret. Ücretsiz: CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN
  #    (Workers AI); onlar yoksa OPENAI_API_KEY (ücretli). İstem İngilizce olmalı:
  python scripts/create-blog.py icerik.md --ai-image "tidy study desk with open notebook and calendar, morning light"
  #    Yazıya aiImage: yazarsan yalnızca uygun fotoğraf bulunamadığında kullanılır.

  # 5. Siteye yazmadan dönüştürmeyi önizle (sunucuya yalnızca okuma isteği gider):
  python scripts/create-blog.py icerik.md --dry-run --save-json payload.json

  # 6. Taslak olarak kaydet / mevcut slug'ı güncelle:
  python scripts/create-blog.py icerik.md --draft
  python scripts/create-blog.py icerik.md --update

  # 7. Yayın kapısı: yazıyı kimse okumadan yayınlıyorsan. Engelleyen sorun (kısa yazı, kırık
  #    bağlantı, kaynaksız tarih, benzer yazı…) varsa siteye hiçbir şey yazmaz, çıkış kodu 2:
  python scripts/create-blog.py icerik.md --kalite

  # Yereldeki siteye (pnpm dev) karşı çalıştırmak için; anahtar ICERIK_API_TOKEN'dan okunur:
  python scripts/create-blog.py icerik.md --api-url http://localhost:3000

  Hedef: --canli ya da --api-url verilmezse KETA_API_URL, o da yoksa canlı site.

  DİKKAT: --draft verilmediğinde yazı doğrudan YAYINLANIR. Sitede her yazının tek bir
  kopyası vardır: yayındaki bir yazıyı --update --draft ile kaydetmek onu siteden KALDIRIR.

Dosya düzeni:
  ../content/blogs/yazim.md   → yazının markdown'ı (sen yazarsın, script üretmez)
  ../content/images/yazim.jpg → web'den bulunan veya AI ile üretilen kapak görseli
                                (script buraya kaydeder; bir sonraki çalıştırmada
                                 aynı görseli bulur ve yeniden arama yapmaz)

  --image VERMEZSEN script kapağı kendisi bulur ya da çizer, ../content/images altına kaydeder ve
  siteye yükler. --image ./kapak.png verirsen o dosyanın gerçekten var olması gerekir (markdown
  dosyasının klasörüne göre aranır). Fotoğrafların kaynağı ve atfı content/images/kaynaklar.json'da
  tutulur. Klasördeki bütün yazıları birden yüklemek için: publish-blogs.py.

Markdown biçimi (ön bilgi bloğu isteğe bağlıdır):
  ---
  title: Sınav Kaygısıyla Başa Çıkma
  slug: sinav-kaygisiyla-basa-cikma        # verilmezse title'dan üretilir
  category: Lise                            # Lise | Üniversite | Mezun | Doktora | Üniversite Hazırlık
  isPopular: false
  page: sinavlar                            # yazının bölümü: adresi /sayfalar/<page>/<slug> olur, sitede olmalı
  image: ./kapak.png                        # yerel yol veya http(s) URL (verilirse stok arama atlanır)
  imageQuery: exam desk | student notebook  # kısa İngilizce seçenekler, "|" ile ayrılır (2-3 kelime)
  cover: marka                              # fotoğraf arama, markalı kapak çiz
  aiImage: tidy study desk, open notebook    # İngilizce; uygun fotoğraf yoksa AI ile üretilir (anahtar yoksa markalı kapak)
  imageAlt: Sınav kaygısı kapak görseli
  imageCaption: Fotoğraf: ...               # verilmezse stok atfı otomatik yazılır
  metaTitle: ...
  metaDescription: ...
  keywords: a, b, c
  ---

  # Başlık                 -> heading (level 1)
  ## Alt başlık            -> heading (level 2)
  ### Küçük başlık         -> heading (level 3)
  Paragraf, **kalın**, *italik*, ~~üstü çizili~~, [bağlantı](https://...)
  - madde                  -> unordered list
  1. madde                 -> ordered list
  > alıntı                 -> quote
  ![alt](./gorsel.png)     -> image block (dosya siteye yüklenir)

  Kod bloğu ve satır içi kod kullanma. Blog sayfasında başlıklar, listeler,
  alıntılar, paragraflar ve görselleri tercih et.
"""

import argparse
import base64
import hashlib
import json
import mimetypes
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

import blog_images
import blog_seo
from safe_path import path_argument, safe_path

SITE_NAME = "KetaLearn"
DEFAULT_API_URL = "https://ketalearn.cloud"
CATEGORIES = ["Lise", "Üniversite", "Mezun", "Doktora", "Üniversite Hazırlık"]

# İçerik bu deponun dışında, ketalearn/content altında tutulur:
# markdown content/blogs/, kapak görselleri content/images/.
CONTENT_ROOT = Path(__file__).resolve().parent.parent.parent
DEFAULT_IMAGE_DIR = CONTENT_ROOT / "content" / "images"
PUBLISH_LOG = ".yayin.json"  # content/blogs içinde: hangi yazının hangi hâli yüklendi
IMAGE_EXTENSIONS = (".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif")
OPENAI_IMAGES_URL = "https://api.openai.com/v1/images/generations"
CLOUDFLARE_AI_URL = "https://api.cloudflare.com/client/v4/accounts/{account}/ai/run/{model}"
CLOUDFLARE_IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell"
# Üretilen kapakta yazı, logo ve tanınabilir yüz istemiyoruz
AI_STYLE = " Realistic editorial photograph, natural light, landscape orientation. No text, no letters, no logos, no watermark, no recognizable faces."
AI_CAPTION = "Görsel yapay zekâ ile üretilmiştir."
JSON_MIME = "application/json"
HTTP_PREFIXES = ("http://", "https://")

for stream in (sys.stdout, sys.stderr):
    try:
        stream.reconfigure(encoding="utf-8")
    except Exception:
        pass


# ─── .env ve Ortam Değişkenleri ──────────────────────────────────────────────

def load_env_file(env_file: Path) -> None:
    """Dosyadaki ANAHTAR=değer satırlarını, ortamda tanımlı değillerse ortama ekler."""
    try:
        with open(env_file, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                k, v = k.strip(), v.strip().strip("\"'")
                if k not in os.environ:
                    os.environ[k] = v
    except Exception:
        pass


def load_dotenv() -> None:
    """Çalışma dizini veya üst dizinlerdeki .env.local / .env dosyalarını ortama ekler."""
    search_dirs = [
        Path.cwd(),
        Path.cwd().parent,
        Path(__file__).resolve().parent.parent,
        Path(__file__).resolve().parent.parent.parent,
    ]
    for env_file in (d / name for d in search_dirs for name in (".env.local", ".env")):
        if env_file.is_file():
            load_env_file(env_file)


# ─── Metin Yardımcıları ──────────────────────────────────────────────────────

TR_MAP = str.maketrans({
    "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u",
    "Ç": "c", "Ğ": "g", "I": "i", "İ": "i", "Ö": "o", "Ş": "s", "Ü": "u",
})


def slugify(text: str) -> str:
    """Türkçe karakterleri dönüştürerek URL uyumlu slug üretir."""
    text = text.translate(TR_MAP).lower()
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-") or "blog"


def truncate(text: str, max_len: int = 155) -> str:
    """Metni kelime sınırından keser."""
    clean = re.sub(r"\s+", " ", text).strip()
    if len(clean) <= max_len:
        return clean
    cut = clean[: max_len - 1]
    last_space = cut.rfind(" ")
    split_point = last_space if last_space >= max_len // 2 else max_len - 1
    return cut[:split_point].strip() + "…"


def ascii_filename(name: str, fallback: str = "gorsel") -> str:
    """HTTP başlığında güvenli, ASCII bir dosya adı üretir."""
    base = slugify(Path(name).stem) or fallback
    ext = Path(name).suffix.lower() or ".png"
    if not re.fullmatch(r"\.[a-z0-9]{2,5}", ext):
        ext = ".png"
    return f"{base}{ext}"


def guess_mime(source: str, raw: bytes) -> str:
    mime = mimetypes.guess_type(source)[0]
    if mime:
        return mime
    if raw[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if raw[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if raw[:6] in (b"GIF87a", b"GIF89a"):
        return "image/gif"
    if raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return "image/webp"
    return "application/octet-stream"


# ─── Markdown → Blocks ────────────────────────────────────────────────

INLINE_PATTERN = re.compile(
    r"\*\*\*(?P<bold_italic>.+?)\*\*\*"
    r"|\*\*(?P<bold>.+?)\*\*"
    r"|__(?P<bold_us>.+?)__"
    r"|\*(?P<italic>[^*\n]+?)\*"
    r"|(?<!\w)_(?P<italic_us>[^_\n]+?)_(?!\w)"
    r"|~~(?P<strike>.+?)~~"
    r"|`(?P<code>[^`\n]+?)`"
    r"|\[(?P<link_text>[^\]]+)\]\((?P<link_url>[^)\s]+)\)"
)

MODIFIER_GROUPS = {
    "bold": {"bold": True},
    "bold_us": {"bold": True},
    "italic": {"italic": True},
    "italic_us": {"italic": True},
    "strike": {"strikethrough": True},
    "code": {"code": True},
    "bold_italic": {"bold": True, "italic": True},
}

LIST_ITEM_RE = re.compile(r"^(?P<indent>[ \t]*)(?P<marker>[-*+]|\d+[.)])[ \t](?P<text>.*)$")
HEADING_RE = re.compile(r"^(?P<hashes>#{1,6})[ \t](?P<text>.*)$")
IMAGE_RE = re.compile(r"^!\[(?P<alt>[^\]]*)\]\((?P<src>[^)\s]+)(?:[ \t]+\"(?P<title>[^\"]*)\")?\)$")
FENCE_RE = re.compile(r"^(?P<fence>`{3,}|~{3,})[ \t]*(?P<syntax>[A-Za-z0-9_+-]*)$")
HR_RE = re.compile(r"^([ \t]*)(-{3,}|\*{3,}|_{3,})[ \t]*$")


def text_node(text: str, **modifiers: bool) -> Dict[str, Any]:
    node: Dict[str, Any] = {"type": "text", "text": text}
    node.update({k: True for k, v in modifiers.items() if v})
    return node


def normalize_link_url(url: str) -> str:
    """Site içi yollar (/...) aynen kalır; şeması olmayan adreslerin başına https:// eklenir."""
    if not url.startswith("/"):
        try:
            urllib.parse.urlparse(url)
            if "://" not in url:
                url = f"https://{url}"
        except ValueError:
            url = "/"
    return url


def append_modifier_node(nodes: List[Dict[str, Any]], match: "re.Match[str]") -> None:
    """Eşleşen biçim grubunun (kalın, italik, üstü çizili…) "text" düğümünü ekler."""
    for group, modifiers in MODIFIER_GROUPS.items():
        value = match.group(group)
        if value is not None:
            nodes.append(text_node(value, **modifiers))
            break


def parse_inline(text: str) -> List[Dict[str, Any]]:
    """Satır içi markdown biçimlendirmesini blocks "text"/"link" düğümlerine çevirir."""
    nodes: List[Dict[str, Any]] = []
    pos = 0
    for match in INLINE_PATTERN.finditer(text):
        if match.start() > pos:
            nodes.append(text_node(text[pos: match.start()]))

        if match.group("link_text") is not None:
            nodes.append({
                "type": "link",
                "url": normalize_link_url(match.group("link_url")),
                "children": parse_inline_plain(match.group("link_text")),
            })
        else:
            append_modifier_node(nodes, match)
        pos = match.end()

    if pos < len(text):
        nodes.append(text_node(text[pos:]))
    if not nodes:
        nodes.append(text_node(text))
    return nodes


def parse_inline_plain(text: str) -> List[Dict[str, Any]]:
    """Bağlantı metinleri için yalnızca "text" düğümleri üretir (iç içe link yasak)."""
    nodes: List[Dict[str, Any]] = []
    pos = 0
    for match in INLINE_PATTERN.finditer(text):
        if match.start() > pos:
            nodes.append(text_node(text[pos: match.start()]))
        if match.group("link_text") is not None:
            nodes.append(text_node(match.group("link_text")))
        else:
            append_modifier_node(nodes, match)
        pos = match.end()
    if pos < len(text):
        nodes.append(text_node(text[pos:]))
    return nodes or [text_node(text)]


def expand_indent(indent: str) -> int:
    """Sekmeyi 4 boşluk sayarak girinti genişliğini verir."""
    return sum(4 if c == "\t" else 1 for c in indent)


def build_list(items: List[Tuple[int, bool, str]], index: int, indent: int) -> Tuple[Dict[str, Any], int]:
    """Girinti düzeylerine göre (iç içe olabilen) liste bloğu kurar."""
    node: Dict[str, Any] = {
        "type": "list",
        "format": "ordered" if items[index][1] else "unordered",
        "children": [],
    }
    while index < len(items):
        item_indent, _, text = items[index]
        if item_indent < indent:
            break
        if item_indent > indent:
            child, index = build_list(items, index, item_indent)
            node["children"].append(child)
            continue
        node["children"].append({"type": "list-item", "children": parse_inline(text)})
        index += 1
    return node, index


def parse_frontmatter(raw: str) -> Tuple[Dict[str, Any], str]:
    """--- ile çevrili ön bilgi bloğunu ayırır (PyYAML gerektirmez)."""
    if not raw.startswith("---"):
        return {}, raw
    lines = raw.splitlines()
    if len(lines) < 2:
        return {}, raw
    meta: Dict[str, Any] = {}
    for idx in range(1, len(lines)):
        if lines[idx].strip() in ("---", "..."):
            body = "\n".join(lines[idx + 1:]).lstrip("\n")
            return meta, body
        line = lines[idx].strip()
        if not line or line.startswith("#") or ":" not in line:
            continue
        key, value = line.split(":", 1)
        value = value.strip()
        if value[:1] in ("'", '"'):
            value = value.strip("\"'")
        else:
            # YAML'daki gibi satır sonu yorumlarını at: "slug: ornek  # yorum"
            value = re.split(r"\s#", value, maxsplit=1)[0].strip().strip("\"'")
        lowered = value.lower()
        if lowered in ("true", "yes"):
            meta[key.strip()] = True
        elif lowered in ("false", "no"):
            meta[key.strip()] = False
        else:
            meta[key.strip()] = value
    return {}, raw


class BlockParser:
    """markdown_to_blocks'un durumu: satırlar, üretilen bloklar, uyarılar ve açık paragraf."""

    def __init__(
        self,
        markdown: str,
        resolve_image: Optional[Callable[[str, str], Optional[Dict[str, Any]]]] = None,
    ):
        self.lines = markdown.splitlines()
        self.resolve_image = resolve_image
        self.blocks: List[Dict[str, Any]] = []
        self.warnings: List[str] = []
        self.paragraph: List[str] = []

    def flush_paragraph(self) -> None:
        text = " ".join(part.strip() for part in self.paragraph).strip()
        if text:
            self.blocks.append({"type": "paragraph", "children": parse_inline(text)})
        self.paragraph.clear()

    def code_block(self, i: int, fence: "re.Match[str]") -> int:
        lines = self.lines
        closing = fence.group("fence")[0] * len(fence.group("fence"))
        code_lines: List[str] = []
        i += 1
        while i < len(lines):
            candidate = lines[i].strip()
            if candidate.startswith(closing) and FENCE_RE.match(candidate):
                i += 1
                break
            code_lines.append(lines[i])
            i += 1
        else:
            self.warnings.append("Kapanmayan kod bloğu: dosya sonuna kadar okundu.")
        self.blocks.append({
            "type": "code",
            "syntax": fence.group("syntax") or None,
            "children": [text_node("\n".join(code_lines))],
        })
        return i

    def heading(self, heading: "re.Match[str]") -> None:
        # "## Başlık ##" biçimindeki kapanış işaretleri metne girmez
        text = heading.group("text").strip().rstrip("#").strip()
        if text:
            self.blocks.append({
                "type": "heading",
                "level": len(heading.group("hashes")),
                "children": parse_inline(text),
            })

    def quote(self, i: int) -> int:
        lines = self.lines
        quote_lines: List[str] = []
        while i < len(lines) and lines[i].strip().startswith(">"):
            quote_lines.append(re.sub(r"^[ \t]*>[ \t]?", "", lines[i]))
            i += 1
        text = " ".join(q.strip() for q in quote_lines).strip()
        if text:
            self.blocks.append({"type": "quote", "children": parse_inline(text)})
        return i

    def image(self, i: int, image: "re.Match[str]") -> None:
        src = image.group("src")
        alt = image.group("alt") or image.group("title") or ""
        file_object = self.resolve_image(src, alt) if self.resolve_image else None
        if file_object:
            self.blocks.append({
                "type": "image",
                "image": file_object,
                "children": [text_node("")],
            })
        else:
            self.warnings.append(f"Satır {i + 1}: görsel yüklenemedi, blok atlandı → {src}")

    def list_block(self, i: int) -> int:
        lines = self.lines
        items: List[Tuple[int, bool, str]] = []
        while i < len(lines):
            item = LIST_ITEM_RE.match(lines[i])
            if not item:
                # Liste maddesinin devam satırı (girintili metin)
                if lines[i].strip() and (items and expand_indent(lines[i][: len(lines[i]) - len(lines[i].lstrip())]) > items[-1][0]):
                    items[-1] = (items[-1][0], items[-1][1], f"{items[-1][2]} {lines[i].strip()}")
                    i += 1
                    continue
                break
            marker = item.group("marker")
            items.append((
                expand_indent(item.group("indent")),
                marker[0].isdigit(),
                item.group("text").strip(),
            ))
            i += 1
        if items:
            base_indent = items[0][0]
            node, _ = build_list(items, 0, base_indent)
            self.blocks.append(node)
        return i

    def parse_line(self, i: int) -> int:
        """i. satırda başlayan bloğu işler; sıradaki işlenecek satırın numarasını döner."""
        line = self.lines[i]
        stripped = line.strip()

        # Kod bloğu
        fence = FENCE_RE.match(stripped)
        if fence:
            self.flush_paragraph()
            return self.code_block(i, fence)

        # Boş satır
        if not stripped:
            self.flush_paragraph()
            return i + 1

        # Yatay çizgi (blocks'ta karşılığı yok)
        if HR_RE.match(stripped) and not LIST_ITEM_RE.match(stripped):
            self.flush_paragraph()
            self.warnings.append(f"Satır {i + 1}: yatay çizgi atlandı (blocks'ta 'hr' tipi yok).")
            return i + 1

        # Başlık
        heading = HEADING_RE.match(stripped)
        if heading:
            self.flush_paragraph()
            self.heading(heading)
            return i + 1

        # Alıntı
        if stripped.startswith(">"):
            self.flush_paragraph()
            return self.quote(i)

        # Görsel (tek başına satır)
        image = IMAGE_RE.match(stripped)
        if image:
            self.flush_paragraph()
            self.image(i, image)
            return i + 1

        # Liste
        if LIST_ITEM_RE.match(line) and not IMAGE_RE.match(stripped):
            self.flush_paragraph()
            return self.list_block(i)

        self.paragraph.append(stripped)
        return i + 1


def markdown_to_blocks(
    markdown: str,
    resolve_image: Optional[Callable[[str, str], Optional[Dict[str, Any]]]] = None,
) -> Tuple[List[Dict[str, Any]], List[str]]:
    """Markdown gövdesini blocks dizisine çevirir; (blocks, uyarılar) döner."""
    parser = BlockParser(markdown, resolve_image)
    i = 0
    while i < len(parser.lines):
        i = parser.parse_line(i)
    parser.flush_paragraph()

    blocks = parser.blocks
    if not blocks:
        blocks.append({"type": "paragraph", "children": [text_node(markdown.strip())]})
    return blocks, parser.warnings


def collect_text(nodes: Any, parts: List[str]) -> None:
    """Blok ağacındaki metinleri sırayla parts'a ekler; liste maddelerinin sonuna boşluk koyar."""
    if isinstance(nodes, list):
        for item in nodes:
            collect_text(item, parts)
        return
    if not isinstance(nodes, dict):
        return
    if nodes.get("type") == "list-item":
        collect_text(nodes.get("children"), parts)
        parts.append(" ")
        return
    if nodes.get("type") == "text" and isinstance(nodes.get("text"), str):
        parts.append(nodes["text"])
    for key in ("children", "image"):
        if key in nodes:
            collect_text(nodes[key], parts)


def blocks_plain_text(blocks: List[Dict[str, Any]]) -> str:
    """Bloklardan düz metin çıkarır (SEO açıklaması ve özet için).

    Satır içi düğümler boşluksuz birleştirilir: boşluklar zaten text düğümlerinin
    içinde taşınır, aksi halde "tanırsın ." gibi bozuk metinler oluşur.
    """
    sentences: List[str] = []
    for block in blocks:
        parts: List[str] = []
        collect_text(block, parts)
        text = re.sub(r"\s+", " ", "".join(parts)).strip()
        if text:
            sentences.append(text)
    return " ".join(sentences)


# ─── İçerik API istemcisi ───────────────────────────────────────────────────

class SiteClient:
    def __init__(self, base_url: str, token: str):
        self.base_url = base_url.rstrip("/")
        self.token = token

    def request(self, path: str, method: str = "GET", data: Optional[Dict[str, Any]] = None) -> Any:
        url = f"{self.base_url}/api/icerik/{path.lstrip('/')}"
        headers = {"Authorization": f"Bearer {self.token}", "Content-Type": JSON_MIME}
        body = json.dumps(data).encode("utf-8") if data is not None else None
        req = urllib.request.Request(url, data=body, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                text = resp.read().decode("utf-8")
                return json.loads(text) if text else {}
        except urllib.error.HTTPError as err:
            raise RuntimeError(f"{method} /api/icerik/{path} → {err.code}: {err.read().decode('utf-8', 'replace')[:300]}")
        except urllib.error.URLError as err:
            raise RuntimeError(f"{method} /api/icerik/{path} → bağlantı hatası: {err.reason}")

    def upload(self, filename: str, content: bytes, mime: str, alt: str = "", caption: str = "") -> Dict[str, Any]:
        """Dosyayı /api/icerik/upload üzerinden yükler ve tam dosya nesnesini döner."""
        boundary = uuid.uuid4().hex
        safe_name = ascii_filename(filename)
        file_info = {"name": Path(filename).stem or safe_name, "alternativeText": alt, "caption": caption}

        chunks = [
            (
                # fileInfo düz bir metin alanıdır; Content-Type eklenirse dosya sayılır ve
                # alternativeText/caption okunmaz.
                f"--{boundary}\r\n"
                f'Content-Disposition: form-data; name="fileInfo"\r\n\r\n'
                f"{json.dumps(file_info, ensure_ascii=False)}\r\n"
            ).encode("utf-8"),
            (
                f"--{boundary}\r\n"
                f'Content-Disposition: form-data; name="files"; filename="{safe_name}"\r\n'
                f"Content-Type: {mime}\r\n\r\n"
            ).encode("utf-8"),
            content,
            f"\r\n--{boundary}--\r\n".encode("utf-8"),
        ]
        payload = b"".join(chunks)
        req = urllib.request.Request(
            f"{self.base_url}/api/icerik/upload",
            data=payload,
            headers={
                "Authorization": f"Bearer {self.token}",
                "Content-Type": f"multipart/form-data; boundary={boundary}",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=300) as resp:
                result = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as err:
            raise RuntimeError(f"POST /api/icerik/upload → {err.code}: {err.read().decode('utf-8', 'replace')[:300]}")

        file_object = result[0] if isinstance(result, list) else result
        if not isinstance(file_object, dict) or "url" not in file_object:
            raise RuntimeError(f"Beklenmeyen yükleme yanıtı: {json.dumps(result)[:400]}")
        return file_object

    def find_file_by_url(self, url: str) -> Optional[Dict[str, Any]]:
        """Sitenin dosyaları arasında aynı URL'ye sahip dosyayı arar."""
        encoded = urllib.parse.quote(url, safe="")
        try:
            res = self.request(f"upload/files?filters[url][$eq]={encoded}&pagination[pageSize]=1")
        except RuntimeError:
            return None
        # upload/files düz bir dizi döndürür, {data: [...]} değil.
        data = res if isinstance(res, list) else (res.get("data") or [])
        return data[0] if data else None

    def find_file_by_name(self, name: str) -> Optional[Dict[str, Any]]:
        """Medya kütüphanesinde aynı ada sahip dosyayı arar.

        Bu script kapak görsellerini daima slug adıyla yükler; böylece aynı yazı
        yeniden çalıştırıldığında aynı medya kaydı kullanılır, yeni kopya oluşmaz.
        """
        encoded = urllib.parse.quote(name, safe="")
        try:
            res = self.request(
                f"upload/files?filters[name][$eq]={encoded}&sort=id:desc&pagination[pageSize]=1"
            )
        except RuntimeError:
            return None
        data = res if isinstance(res, list) else (res.get("data") or [])
        return data[0] if data else None

    def find_one(self, collection: str, field: str, value: str, status: str = "draft") -> Optional[Dict[str, Any]]:
        encoded = urllib.parse.quote(value)
        path = (
            f"{collection}?filters[{field}][$eq]={encoded}&status={status}"
            f"&fields[0]=documentId&fields[1]=slug&fields[2]=title&pagination[pageSize]=1"
        )
        res = self.request(path)
        data = res.get("data") or []
        return data[0] if data else None


def download_bytes(url: str, retries: int = 3) -> bytes:
    """URL'den baytları indirir; 429/5xx durumlarında geri çekilerek yeniden dener.

    Wikimedia gibi sağlayıcılar kimliksiz istemcileri hızla 429'lar; bu yüzden
    aracı tanıtan bir User-Agent gönderilir.
    """
    last_error: Optional[Exception] = None
    user_agent = blog_images.USER_AGENT
    for attempt in range(retries):
        req = urllib.request.Request(
            url,
            headers={"User-Agent": user_agent, "Accept": "image/*,*/*;q=0.8"},
        )
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                return resp.read()
        except urllib.error.HTTPError as err:
            last_error = err
            if err.code not in (429, 500, 502, 503, 504) or attempt == retries - 1:
                raise
        except urllib.error.URLError as err:
            last_error = err
            if attempt == retries - 1:
                raise
        time.sleep(3 * (attempt + 1))
    raise last_error or RuntimeError(f"İndirilemedi: {url}")


# ─── Görsel Kaynakları ───────────────────────────────────────────────────────

def generate_cloudflare_image(prompt: str, account: str, token: str) -> Tuple[bytes, str]:
    """Cloudflare Workers AI ile görsel üretir (günlük ücretsiz kota; FLUX.1 schnell, 1024x1024 JPEG)."""
    model = os.environ.get("CLOUDFLARE_IMAGE_MODEL", CLOUDFLARE_IMAGE_MODEL)
    req = urllib.request.Request(
        CLOUDFLARE_AI_URL.format(account=urllib.parse.quote(account), model=model),
        data=json.dumps({"prompt": prompt[:2048], "steps": 8}).encode("utf-8"),
        headers={"Authorization": f"Bearer {token}", "Content-Type": JSON_MIME},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=300) as resp:
            result = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        raise RuntimeError(f"Cloudflare görsel üretimi başarısız → {err.code}: {err.read().decode('utf-8', 'replace')[:300]}")
    except (urllib.error.URLError, TimeoutError) as err:
        raise RuntimeError(f"Cloudflare görsel üretimi başarısız → {err}")
    image = (result.get("result") or {}).get("image")
    if not image:
        raise RuntimeError(f"Cloudflare görsel üretimi boş yanıt döndü: {json.dumps(result)[:300]}")
    return base64.b64decode(image), "image/jpeg"


def generate_ai_image(prompt: str, size: str = "1536x1024") -> Tuple[bytes, str]:
    """Kapak görseli üretir: Cloudflare anahtarları varsa Workers AI (ücretsiz kota), yoksa OpenAI."""
    account, token = os.environ.get("CLOUDFLARE_ACCOUNT_ID"), os.environ.get("CLOUDFLARE_API_TOKEN")
    if account and token:
        return generate_cloudflare_image(prompt, account, token)
    api_key = os.environ.get("OPENAI_API_KEY") or os.environ.get("IMAGEGEN_API_KEY")
    if not api_key:
        raise RuntimeError(
            "AI görsel üretimi için anahtar yok: CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN (ücretsiz kota) "
            "ya da OPENAI_API_KEY. Anahtarı .env.local dosyasına ekleyin ya da --image <dosya|url> kullanın."
        )
    model = os.environ.get("OPENAI_IMAGE_MODEL", "gpt-image-1")
    payload = {"model": model, "prompt": prompt, "size": size, "n": 1}
    req = urllib.request.Request(
        OPENAI_IMAGES_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": JSON_MIME},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=300) as resp:
            result = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        raise RuntimeError(f"AI görsel üretimi başarısız → {err.code}: {err.read().decode('utf-8', 'replace')[:300]}")

    items = result.get("data") or []
    if not items:
        raise RuntimeError(f"AI görsel üretimi boş yanıt döndü: {json.dumps(result)[:300]}")
    item = items[0]
    if item.get("b64_json"):
        return base64.b64decode(item["b64_json"]), "image/png"
    if item.get("url"):
        raw = download_bytes(item["url"])
        return raw, guess_mime(item["url"], raw)
    raise RuntimeError("AI görsel üretimi yanıtında ne b64_json ne de url var.")


def default_image_dir(base_dir: Path) -> Path:
    """Markdown content/blogs/ içindeyse görseller content/images/ altına gider."""
    sibling = base_dir.parent / "images"
    return sibling if base_dir.name == "blogs" else DEFAULT_IMAGE_DIR


def find_cached_cover(image_dir: Path, slug: str) -> Optional[Path]:
    """Daha önce indirilmiş/üretilmiş kapak görselini (images/<slug>.*) bulur."""
    if not image_dir.is_dir():
        return None
    for ext in IMAGE_EXTENSIONS:
        candidate = image_dir / f"{slug}{ext}"
        if candidate.is_file():
            return candidate
    return None


def save_local_image(image_dir: Optional[Path], slug: str, raw: bytes, mime: str) -> Optional[Path]:
    """Web'den bulunan ya da üretilen görselin bir kopyasını content/images altına yazar."""
    if not image_dir:
        return None
    try:
        image_dir.mkdir(parents=True, exist_ok=True)  # NOSONAR safe_path() denetledi
        path = image_dir / f"{slug}{ext_from_mime(mime)}"
        path.write_bytes(raw)  # NOSONAR safe_path() denetledi
        return path
    except OSError:
        return None


def normalize_media(file_object: Dict[str, Any]) -> Dict[str, Any]:
    """Bloğa gömülecek medya nesnesinin eksik alanlarını doldurur.

    Yeni yüklenen görsellerde `formats`, bazılarında genişlik/yükseklik boştur; siteyi ve
    uygulamayı çizen kod bu alanların var olduğunu varsayar.
    """
    media = dict(file_object or {})
    if not isinstance(media.get("formats"), dict):
        media["formats"] = {}
    for key in ("width", "height", "size"):
        if not isinstance(media.get(key), (int, float)):
            media[key] = 0
    for key in ("name", "url", "hash", "ext", "mime", "provider"):
        if not isinstance(media.get(key), str):
            media[key] = ""
    return media


def load_image_source(source: str, base_dir: Path) -> Tuple[bytes, str, str]:
    """Yerel dosya veya http(s) URL'sinden (bytes, mime, isim) üçlüsü üretir."""
    if source.startswith(HTTP_PREFIXES):
        raw = download_bytes(source)
        name = Path(urllib.parse.urlparse(source).path).name or "gorsel"
        return raw, guess_mime(source, raw), name

    path = safe_path(source, IMAGE_EXTENSIONS, base=base_dir)
    if not path.is_file():
        raise RuntimeError(f"Görsel dosyası bulunamadı: {path}")
    raw = path.read_bytes()  # NOSONAR safe_path() denetledi
    return raw, guess_mime(str(path), raw[:16]), path.name


# ─── Kapak Araması ───────────────────────────────────────────────────────────

# imageQuery yazılmamış yazılar için: başlıktaki kelime kökleri → arama sorgusu. Özelden genele.
STOCK_QUERY_HINTS: List[Tuple[Tuple[str, ...], str]] = [
    (("kaygi", "stres", "motivasyon", "odak", "dikkat"), "student focus | desk notebook | quiet library"),
    (("uyku", "ekran"), "alarm clock bedroom | phone nightstand"),
    (("beslenme", "kahvalti", "kafein", "icecek"), "healthy breakfast | water bottle desk"),
    (("matematik", "geometri", "fizik", "kimya"), "math formulas notebook | calculator pencil"),
    (("yapay", "dijital", "siber", "deepfake", "yazilim"), "student laptop | laptop keyboard hands"),
    (("uzay", "uydu"), "satellite orbit | rocket launch"),
    (("burs", "erasmus", "yurt"), "passport map | university campus students"),
    (("universite", "tercih", "bolum", "kampus", "meslek"), "university campus students | university library"),
    (("turkce", "edebiyat", "kitap", "paragraf"), "open book | book desk"),
    (("sinav", "yks", "tyt", "ayt", "lgs", "deneme", "yazili"), "exam pencil | student exam desk"),
    (("ders", "calisma", "odev", "plan", "program"), "planner notebook | student desk"),
]
DEFAULT_STOCK_QUERY = "student notebook | study desk"


def default_stock_query(title: str) -> str:
    """Başlıktaki Türkçe kelimelerden İngilizce bir arama sorgusu üretir."""
    words = slugify(title).split("-")
    for roots, query in STOCK_QUERY_HINTS:
        if any(word.startswith(root) for word in words for root in roots):
            return query
    return DEFAULT_STOCK_QUERY


def ext_from_mime(mime: str) -> str:
    return mimetypes.guess_extension(mime.split(";")[0]) or ".png"


# ─── SEO ─────────────────────────────────────────────────────────────────────

def default_keywords(title: str, headings: List[str], category: Optional[str]) -> str:
    """Başlık, ilk dört alt başlık, kategori ve site adından tekrarsız anahtar kelime listesi."""
    seed = [title, *(headings[:4]), category or "", SITE_NAME, "blog"]
    seen: List[str] = []
    for item in seed:
        item = (item or "").strip()
        if item and item.lower() not in [s.lower() for s in seen]:
            seen.append(item)
    return ", ".join(seen)


def build_seo(
    title: str,
    plain_text: str,
    headings: List[str],
    category: Optional[str],
    meta: Dict[str, Any],
) -> Dict[str, Any]:
    """Verilmeyen SEO alanlarını başlık ve içerikten üretir."""
    meta_title = str(meta.get("metaTitle") or "").strip()
    if not meta_title:
        candidate = f"{title} | {SITE_NAME}"
        meta_title = candidate if len(candidate) <= 60 else truncate(f"{title} | {SITE_NAME}", 60)

    meta_description = str(meta.get("metaDescription") or "").strip()
    if not meta_description:
        source = plain_text or f"{title} hakkında {SITE_NAME} blog yazısı."
        if category:
            source = f"{source} ({category})"
        meta_description = truncate(source, 155)

    keywords = str(meta.get("keywords") or "").strip()
    if not keywords:
        keywords = default_keywords(title, headings, category)

    seo: Dict[str, Any] = {"metaTitle": meta_title, "metaDescription": meta_description, "keywords": keywords}
    return seo


def collect_headings(blocks: List[Dict[str, Any]]) -> List[str]:
    headings: List[str] = []
    for block in blocks:
        if block.get("type") == "heading":
            headings.append(blocks_plain_text([block]))
    return headings


# ─── Ana Akış ────────────────────────────────────────────────────────────────

def read_markdown(args: argparse.Namespace) -> Tuple[Dict[str, Any], str, Path]:
    """Markdown dosyası veya --title/--body argümanlarından (ön bilgi, gövde, temel dizin) üretir."""
    if args.markdown_file:
        path = Path(args.markdown_file)
        if not path.is_file():
            raise RuntimeError(f"Markdown dosyası bulunamadı: {path}")
        raw = path.read_text(encoding="utf-8")  # NOSONAR safe_path() denetledi
        meta, body = parse_frontmatter(raw)
        return meta, body, path.parent

    body = ""
    if args.body_file:
        body_path = Path(args.body_file)
        if not body_path.is_file():
            raise RuntimeError(f"Gövde dosyası bulunamadı: {body_path}")
        raw = body_path.read_text(encoding="utf-8")  # NOSONAR safe_path() denetledi
        meta_from_file, body = parse_frontmatter(raw)
    elif args.body:
        meta_from_file, body = parse_frontmatter(args.body)
    else:
        raise RuntimeError("Markdown dosyası, --body-file veya --body belirtilmelidir.")
    return meta_from_file, body, Path.cwd()


def find_uploaded_cover(site: Optional[SiteClient], slug: str, local: Path, notes: List[str]) -> Optional[Dict[str, Any]]:
    """Yereldeki kapak slug adıyla zaten yüklüyse kaydını döner. Kapak sonradan değiştiyse (boyut tutmaz) None."""
    if site is None:
        return None
    uploaded = site.find_file_by_name(slug)
    size = local.stat().st_size
    if not uploaded or not any(abs((uploaded.get("size") or 0) - size / unit) < 0.02 for unit in (1000, 1024)):
        return None
    notes.append(f"♻️ Medya kütüphanesinde de mevcut: {uploaded.get('url')}")
    return normalize_media(uploaded)


def cover_requests(
    meta: Dict[str, Any],
    args: argparse.Namespace,
    title: str,
    source: str,
) -> Tuple[Optional[str], Optional[str]]:
    """(stok arama sorgusu, AI istemi): komut satırı ön bilgi bloğunu ezer; istenmeyen None'dır."""
    stock_query = args.stock_image
    if stock_query is None:
        stock_query = str(meta.get("imageQuery") or "").strip() or None
    ai_prompt = args.ai_image
    if ai_prompt is None:
        ai_prompt = str(meta.get("aiImage") or "").strip() or None
    if ai_prompt == "":
        # Dış servise sitenin adı gönderilmez
        ai_prompt = f'Cover image for an education blog article for students, titled "{title}". Calm study scene.'

    # Görsel kaynağı belirtilmediyse açık lisanslı arama varsayılan davranıştır
    # Yazıdaki aiImage yalnızca yedektir: önce fotoğraf aranır. --ai-image ise aramayı atlar.
    if not source and stock_query is None and (not ai_prompt or args.ai_image is None):
        stock_query = ""
    return stock_query, ai_prompt


class CoverUploader:
    """Kapağı bulur, çizer ya da okur ve siteye yükler; yaptıklarını notes'a yazar."""

    def __init__(
        self,
        site: Optional[SiteClient],
        slug: str,
        image_dir: Path,
        alt: str,
        caption: str,
        dry_run: bool,
        notes: List[str],
    ):
        self.site = site
        self.slug = slug
        self.image_dir = image_dir
        self.alt = alt
        self.caption = caption
        self.dry_run = dry_run
        self.notes = notes

    def save(self, raw: bytes, photo: Optional[blog_images.Photo], query: str = "") -> None:
        """Kapağı ve kaynağını content/images altına yazar; eski uzantılı kopyayı bırakmaz."""
        old = find_cached_cover(self.image_dir, self.slug)
        if old and old.suffix != ".jpg":
            old.unlink()
        self.image_dir.mkdir(parents=True, exist_ok=True)  # NOSONAR safe_path() denetledi
        path = self.image_dir / f"{self.slug}.jpg"
        path.write_bytes(raw)  # NOSONAR safe_path() denetledi
        blog_images.record(self.image_dir, self.slug, photo, query)
        self.notes.append(f"   💾 Yerel kopya: {path}")

    def upload(self, raw: bytes, caption: str) -> Optional[Dict[str, Any]]:
        if self.site is None:
            return None
        file_object = self.site.upload(f"{self.slug}.jpg", raw, "image/jpeg", alt=self.alt, caption=caption)
        self.notes.append(f"   ✅ Yüklendi: {file_object.get('url')}")
        return file_object

    def from_stock(self, query: str) -> Optional[Dict[str, Any]]:
        """Yeterince uygun ilk fotoğrafı kapak yapar; yoksa None."""
        used = blog_images.used_photos(self.image_dir, self.slug)
        photos, notes = blog_images.find_photos(query, used)
        self.notes.extend(notes)
        for photo in photos:
            if photo.score < blog_images.MIN_SCORE:
                break
            self.notes.append(f"   🖼  \"{truncate(photo.title, 70)}\" · {photo.score:g} puan · {photo.page}")
            if self.dry_run or self.site is None:
                self.notes.append("   ⚠️  --dry-run: görsel indirilmedi ve yüklenmedi.")
                return {}
            try:
                raw = blog_images.download(photo)
            except blog_images.SourceError as err:
                self.notes.append(f"   ⚠️  {err}")
                continue
            self.save(raw, photo, query)
            return self.upload(raw, self.caption or photo.attribution())
        self.notes.append("   Yeterince uygun fotoğraf yok.")
        return None

    def from_brand(self, draw: Callable[[], bytes]) -> Optional[Dict[str, Any]]:
        """Markalı kapağı çizip yükler."""
        self.notes.append("🎨 Markalı kapak çiziliyor (blog_cover.py)")
        if self.dry_run or self.site is None:
            self.notes.append("   ⚠️  --dry-run: kapak yüklenmedi.")
            return None
        raw = draw()
        self.save(raw, None)
        return self.upload(raw, self.caption)

    def from_ai(self, ai_prompt: str, size: str) -> Optional[Dict[str, Any]]:
        """Görseli AI ile üretip yükler."""
        notes = self.notes
        if self.dry_run or self.site is None:
            notes.append("⚠️  --dry-run: AI görseli üretilmedi.")
            return None
        notes.append(f"🎨 AI görseli üretiliyor: {truncate(ai_prompt, 90)}")
        raw, _ = generate_ai_image(ai_prompt + AI_STYLE, size=size)
        raw = blog_images.to_cover(raw, min_width=0)  # her üretici aynı boyutu vermez; kapak hep 1600x1000
        old = find_cached_cover(self.image_dir, self.slug)
        if old and old.suffix != ".jpg":
            old.unlink()
        self.image_dir.mkdir(parents=True, exist_ok=True)  # NOSONAR safe_path() denetledi
        path = self.image_dir / f"{self.slug}.jpg"
        path.write_bytes(raw)  # NOSONAR safe_path() denetledi
        blog_images.record(self.image_dir, self.slug, None, ai_prompt, source="Yapay zekâ")
        notes.append(f"   💾 Yerel kopya: {path}")
        return self.upload(raw, self.caption or AI_CAPTION)

    def from_source(self, source: str, base_dir: Path) -> Optional[Dict[str, Any]]:
        """Yerel dosyayı ya da URL'yi yükler; medya kütüphanesinde zaten varsa onu kullanır."""
        notes, site = self.notes, self.site
        if not source:
            return None

        existing = None
        if site is not None and source.startswith(
            ("/uploads/", site.base_url, *HTTP_PREFIXES)
        ):
            # Yereldeki dosyalar /uploads/… yoluyla, canlıdakiler tam Cloudinary adresiyle kayıtlıdır
            existing = site.find_file_by_url(source.replace(site.base_url, ""))
        if existing:
            notes.append(f"♻️  Medya kütüphanesindeki mevcut görsel kullanılıyor: {existing.get('url')}")
            return existing

        if self.dry_run or site is None:
            notes.append("⚠️  --dry-run: görsel yüklenmedi, kapak atlandı.")
            return None

        raw, mime, filename = load_image_source(source, base_dir)
        if source.startswith(HTTP_PREFIXES):
            saved = save_local_image(self.image_dir, self.slug, raw, mime)
            if saved:
                notes.append(f"💾 Yerel kopya kaydedildi: {saved}")
        notes.append(f"🖼️  Görsel yükleniyor: {filename}")
        file_object = site.upload(ascii_filename(filename, self.slug), raw, mime, alt=self.alt, caption=self.caption)
        notes.append(f"✅ Kapak görseli yüklendi: {file_object.get('url')}")
        return file_object


def resolve_cover(
    meta: Dict[str, Any],
    args: argparse.Namespace,
    base_dir: Path,
    site: Optional[SiteClient],
    title: str,
    slug: str,
    draw_brand: Callable[[], bytes],
    dry_run: bool = False,
) -> Tuple[Optional[Dict[str, Any]], List[str]]:
    """
    Kapak görselini hazırlar. Öncelik sırası:
      1. --image / image: (yerel dosya, URL veya medya kütüphanesindeki mevcut dosya)
      2. content/images/<slug>.*: daha önce bulunmuş ya da --aday ile seçilmiş kapak
      3. --marka-kapak / cover: marka
      4. --stock-image / imageQuery: ücretsiz fotoğraf araması (sorgu yoksa başlıktan üretilir)
      5. --ai-image / aiImage: AI ile üretim (Cloudflare Workers AI ya da OpenAI). aiImage yazıdan
         geliyorsa ve anahtar yoksa ya da üretim olmazsa hata verilmez, 6'ya geçilir.
      6. Hiçbiri olmadıysa markalı kapak: yazı kapaksız kalmaz.
    """
    notes: List[str] = []
    if args.no_image:
        return None, notes

    image_dir = Path(args.image_dir) if args.image_dir else default_image_dir(base_dir)
    source = args.image or str(meta.get("image") or "").strip()

    # Daha önce indirilen/üretilen görsel duruyorsa yeniden arama yapma.
    # --stock-image veya --ai-image komut satırından verildiyse yeni görsel isteniyordur.
    cached = find_cached_cover(image_dir, slug)
    saved_caption = ""
    if cached and not source and args.stock_image is None and args.ai_image is None and not args.marka_kapak:
        notes.append(f"♻️ Hazır görsel kullanılıyor, yeni arama yapılmadı: {cached}")
        already_uploaded = find_uploaded_cover(site, slug, cached, notes)
        if already_uploaded:
            return already_uploaded, notes
        source = str(cached.resolve())
        saved_caption = blog_images.read_manifest(image_dir).get(slug, {}).get("caption", "")

    stock_query, ai_prompt = cover_requests(meta, args, title, source)
    alt = args.image_alt or str(meta.get("imageAlt") or "").strip() or title
    caption = str(meta.get("imageCaption") or "").strip() or saved_caption
    uploader = CoverUploader(site, slug, image_dir, alt, caption, dry_run, notes)
    if source:
        return uploader.from_source(source, base_dir), notes
    # Yazıdaki atıf eski bir fotoğrafındır; yeni bulunan kapağın altına yazılmaz.
    uploader.caption = ""
    cover = None
    if not (args.marka_kapak or str(meta.get("cover") or "").lower() == "marka"):
        if stock_query is not None:
            cover = uploader.from_stock(stock_query or default_stock_query(title))
        if cover is None and ai_prompt:
            try:
                cover = uploader.from_ai(ai_prompt, args.ai_image_size)
            except (RuntimeError, blog_images.SourceError) as err:
                if args.ai_image is not None:  # komut satırından açıkça istendi
                    raise RuntimeError(str(err))
                notes.append(f"   ⚠️  AI kapak üretilemedi, markalı kapağa geçiliyor: {err}")
            if cover is None and dry_run:
                return None, notes
    if cover is None:
        cover = uploader.from_brand(draw_brand)
    return cover or None, notes


def brand_cover(meta: Dict[str, Any], title: str, body: str) -> bytes:
    """Yazının başlığı, açıklaması ve bölümleriyle markalı kapak çizer."""
    import blog_cover

    blocks, _ = markdown_to_blocks(body)
    text = blocks_plain_text(blocks)
    levels = [b["level"] for b in blocks if b["type"] == "heading"]
    sections = [blocks_plain_text([b]) for b in blocks if b["type"] == "heading" and b["level"] == min(levels)]
    return blog_cover.render(
        title,
        str(meta.get("coverLabel") or meta.get("category") or "Blog"),
        str(meta.get("metaDescription") or "").strip() or truncate(text, 140),
        sections,
        max(1, round(len(text.split()) / 200)),
    )


def candidate_files(image_dir: Path, slug: str) -> Tuple[Path, Path, Path]:
    """Aday sayfası, aday listesi ve denenmiş markalı kapak."""
    folder = image_dir / "adaylar"
    return folder / f"{slug}.jpg", folder / f"{slug}.json", folder / f"{slug}-marka.jpg"


def list_candidates(meta: Dict[str, Any], args: argparse.Namespace, title: str, slug: str, body: str, image_dir: Path) -> None:
    """--adaylar: fotoğrafları arar, markalı kapakla birlikte numaralı tek görselde gösterir."""
    query = args.stock_image or str(meta.get("imageQuery") or "").strip() or default_stock_query(title)
    photos, notes = blog_images.find_photos(query, blog_images.used_photos(image_dir, slug))
    sheet, listing, brand = candidate_files(image_dir, slug)
    sheet.parent.mkdir(parents=True, exist_ok=True)
    brand.write_bytes(brand_cover(meta, title, body))
    blog_images.contact_sheet(photos, sheet, first=brand)
    listing.write_text(
        json.dumps({"query": query, "photos": [vars(p) for p in photos]}, ensure_ascii=False, indent=2), encoding="utf-8")
    print("\n".join(notes))
    print("  0. markalı kapak")
    for number, photo in enumerate(photos, 1):
        mark = "" if photo.score >= blog_images.MIN_SCORE else "  (zayıf eşleşme)"
        print(f"  {number}. [{photo.score:g}] {photo.source} · {truncate(photo.title, 80)}{mark}\n     {photo.page}")
    print(f"\n🖼️  Aday sayfası: {sheet}\n   Seçmek için: --aday <numara>")


def pick_candidate(meta: Dict[str, Any], number: int, title: str, slug: str, body: str, image_dir: Path) -> None:
    """--aday N: seçilen adayı yazının kapağı olarak kaydeder. Siteye bir sonraki yüklemede gider."""
    notes: List[str] = []
    uploader = CoverUploader(None, slug, image_dir, "", "", False, notes)
    if number == 0:
        uploader.save(brand_cover(meta, title, body), None)
    else:
        listing = candidate_files(image_dir, slug)[1]
        if not listing.is_file():
            raise RuntimeError("Önce --adaylar ile adayları listeleyin.")
        saved = json.loads(listing.read_text(encoding="utf-8"))
        if not 1 <= number <= len(saved["photos"]):
            raise RuntimeError(f"Aday {number} yok; 0-{len(saved['photos'])} arası bir numara verin.")
        photo = blog_images.Photo(**saved["photos"][number - 1])
        uploader.save(blog_images.download(photo), photo, saved["query"])
        notes.append(f"   📎 {photo.attribution()}")
    print("\n".join(notes))


def resolve_inline_image(
    src: str,
    alt: str,
    base_dir: Path,
    site: Optional[SiteClient],
    cache: Dict[str, Dict[str, Any]],
    warnings: List[str],
    dry_run: bool = False,
) -> Optional[Dict[str, Any]]:
    """İçerikteki ![alt](kaynak) görsellerini yükler ve tam dosya nesnesini döner."""
    if src in cache:
        return cache[src]

    if dry_run or site is None:
        warnings.append(f"--dry-run: görsel yüklenmedi → {src}")
        return None

    try:
        if src.startswith("/uploads/"):
            found = site.find_file_by_url(src)
            if found:
                cache[src] = normalize_media(found)
                return cache[src]
        raw, mime, filename = load_image_source(src, base_dir)
        file_object = normalize_media(site.upload(filename, raw, mime, alt=alt))
        print(f"  🖼️  İçerik görseli yüklendi: {file_object.get('url')}")
        cache[src] = file_object
        return file_object
    except Exception as err:  # noqa: BLE001 - görsel hatası yazıyı durdurmasın
        warnings.append(f"Görsel yüklenemedi ({src}): {err}")
        return None


def print_outline(blocks: List[Dict[str, Any]]) -> None:
    """Blokların okunabilir özetini yazdırır."""
    icons = {
        "heading": "H",
        "paragraph": "¶",
        "list": "≡",
        "quote": "❝",
        "code": "</>",
        "image": "🖼",
    }
    for block in blocks:
        kind = block.get("type", "?")
        if kind == "heading":
            print(f"  {icons[kind]}{block.get('level')} {blocks_plain_text([block])}")
        elif kind == "list":
            ordered = block.get("format") == "ordered"
            items = [c for c in block.get("children", []) if c.get("type") == "list-item"]
            print(f"  {icons[kind]} {'sıralı' if ordered else 'maddeli'} liste ({len(items)} madde)")
        elif kind == "image":
            image = block.get("image") or {}
            print(f"  {icons[kind]} görsel → {image.get('url') or image.get('name') or 'yüklenmedi'}")
        elif kind == "code":
            print(f"  {icons[kind]} kod ({block.get('syntax') or 'düz'})")
        else:
            print(f"  {icons.get(kind, '•')} {truncate(blocks_plain_text([block]), 90)}")


def resolve_page(site: Optional[SiteClient], page_slug: str) -> Optional[str]:
    if not page_slug or site is None:
        return None
    for status in ("published", "draft"):
        page = site.find_one("pages", "slug", page_slug, status=status)
        if page and page.get("documentId"):
            full = site.request(f"pages/{page['documentId']}?status={status}")["data"]
            if full.get("pageType") != "Bloglar":
                print(f"⚠️  '{page_slug}' sayfasının türü 'Bloglar' değil ({full.get('pageType')}): yazı orada görünmez.")
            return page["documentId"]
    raise RuntimeError(
        f'"{page_slug}" slug\'ına sahip Page bulunamadı. Mevcut sayfalar: {list_page_slugs(site)}'
    )


def list_page_slugs(site: Optional[SiteClient]) -> str:
    """Hata mesajlarında göstermek için mevcut Page slug'larını döndürür."""
    if site is None:
        return "(bilinmiyor)"
    slugs = []
    for status in ("published", "draft"):
        try:
            res = site.request(f"pages?status={status}&pagination[pageSize]=100&fields[0]=slug")
        except Exception:
            continue
        for item in res.get("data", []):
            if item.get("slug") and item["slug"] not in slugs:
                slugs.append(item["slug"])
        if slugs:
            break
    return ", ".join(slugs) if slugs else "(yok)"


def fetch_published_at(site: "SiteClient", document_id: str) -> Optional[str]:
    """Yazının yayınlanmış sürümü varsa publishedAt değerini döndürür."""
    try:
        res = site.request(f"blogs/{document_id}?status=published")
    except Exception:
        return None
    return (res.get("data") or {}).get("publishedAt")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Markdown içeriği KetaLearn blog yazısına (blocks + SEO + görsel) dönüştürüp yükler.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "Blog yazılarında kod bloğu veya satır içi kod kullanma. "
            "İçeriği başlıklar, paragraflar, listeler, alıntılar ve görsellerle anlat."
        ),
    )
    markdown = path_argument(".md", ".markdown", ".txt")
    parser.add_argument("markdown_file", nargs="?", default=None, type=markdown, help="Ön bilgi bloğu içerebilen markdown dosyası")
    parser.add_argument("--title", help="Yazı başlığı")
    parser.add_argument("--body", help="Markdown gövde metni (dosya yerine)")
    parser.add_argument("--body-file", type=markdown, help="Markdown gövde dosyası")
    parser.add_argument("--slug", help="URL slug'ı (varsayılan: başlıktan üretilir)")
    parser.add_argument("--category", choices=CATEGORIES, help="Blog kategorisi")
    parser.add_argument("--page", help="İlişkilendirilecek Page slug'ı (örn: bloglar)")
    parser.add_argument("--popular", action="store_true", default=False, help="isPopular = true yapar")
    parser.add_argument("--image", help="Kapak görseli: yerel dosya yolu veya http(s) URL")
    parser.add_argument("--image-alt", help="Kapak görseli alt metni")
    parser.add_argument(
        "--ai-image",
        nargs="?",
        const="",
        default=None,
        metavar="PROMPT",
        help="Kapak görselini AI ile üret (CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN ya da OPENAI_API_KEY). Prompt verilmezse başlıktan üretilir.",
    )
    parser.add_argument("--ai-image-size", default="1536x1024", help="AI görsel boyutu (varsayılan: 1536x1024)")
    parser.add_argument(
        "--stock-image",
        nargs="?",
        const="",
        default=None,
        metavar="SORGU",
        help="Kapak için yeniden ücretsiz fotoğraf ara. Sorgu verilmezse imageQuery, o da yoksa başlık kullanılır.",
    )
    parser.add_argument("--marka-kapak", action="store_true", help="Fotoğraf arama, markalı kapak çiz")
    parser.add_argument("--adaylar", action="store_true", help="Kapak adaylarını numaralı tek görselde göster ve çık")
    parser.add_argument("--aday", type=int, metavar="N", help="--adaylar listesinden N numarayı kapak yap ve çık (0: markalı kapak)")
    parser.add_argument(
        "--no-image",
        action="store_true",
        default=False,
        help="Kapak görseli arama/üretme (--update ile mevcut kapak bloğu da kaldırılır)",
    )
    parser.add_argument(
        "--image-dir",
        default=None,
        type=path_argument(folder=True),
        help=(
            "Web'den bulunan/üretilen kapak görsellerinin kaydedileceği klasör "
            f"(varsayılan: {DEFAULT_IMAGE_DIR})"
        ),
    )
    parser.add_argument("--meta-title", help="SEO metaTitle (verilmezse üretilir)")
    parser.add_argument("--meta-description", help="SEO metaDescription (verilmezse üretilir)")
    parser.add_argument("--keywords", help="SEO keywords (virgülle ayrılmış)")
    parser.add_argument("--update", action="store_true", default=False, help="Aynı slug varsa güncelle")
    parser.add_argument("--draft", action="store_true", default=False, help="Yayınlama, taslak bırak")
    parser.add_argument("--dry-run", action="store_true", default=False, help="Siteye yazmadan dönüştürmeyi göster")
    parser.add_argument(
        "--kalite",
        action="store_true",
        default=False,
        help="Yayın kapısı: engelleyen sorun varsa siteye hiçbir şey yazma (çıkış kodu 2). Bağlantıları da açar.",
    )
    parser.add_argument("--save-json", type=path_argument(".json"), help="Üretilen payload'ı JSON olarak kaydet")
    parser.add_argument(
        "--api-url",
        default=None,
        help=f"Sitenin adresi, sonunda /api olmadan (varsayılan: KETA_API_URL env, o da yoksa {DEFAULT_API_URL})",
    )
    parser.add_argument(
        "--token",
        default=None,
        help="İçerik API anahtarı (varsayılan: yerelde ICERIK_API_TOKEN, canlıda ICERIK_API_TOKEN_PROD env)",
    )
    parser.add_argument(
        "--canli",
        action="store_true",
        default=False,
        help=f"Canlı siteyi kullan: KETA_API_URL_PROD, o da yoksa {DEFAULT_API_URL}",
    )
    return parser


def apply_cli_overrides(meta: Dict[str, Any], args: argparse.Namespace) -> None:
    """CLI argümanları ön bilgi bloğunu ezer."""
    for key, value in (
        ("title", args.title),
        ("slug", args.slug),
        ("category", args.category),
        ("page", args.page),
        ("image", args.image),
        ("imageAlt", args.image_alt),
        ("metaTitle", args.meta_title),
        ("metaDescription", args.meta_description),
        ("keywords", args.keywords),
    ):
        if value:
            meta[key] = value
    if args.popular:
        meta["isPopular"] = True


def read_title_and_category(meta: Dict[str, Any]) -> Tuple[str, Optional[str]]:
    """Başlığı ve (varsa) kategoriyi döner; başlık yoksa ya da kategori geçersizse çıkar."""
    title = str(meta.get("title") or "").strip()
    if not title:
        print("HATA: title belirtilmelidir (ön bilgi bloğunda veya --title ile).", file=sys.stderr)
        sys.exit(1)

    category = str(meta.get("category") or "").strip() or None
    if category and category not in CATEGORIES:
        print(f"HATA: geçersiz kategori '{category}'. Seçenekler: {', '.join(CATEGORIES)}", file=sys.stderr)
        sys.exit(1)
    return title, category


def target_url(args: argparse.Namespace) -> str:
    """Hedef sitenin adresi: --canli, --api-url, KETA_API_URL ya da canlı site."""
    if args.canli:
        api_url = os.environ.get("KETA_API_URL_PROD") or DEFAULT_API_URL
    else:
        api_url = args.api_url or os.environ.get("KETA_API_URL") or DEFAULT_API_URL
    return api_url.rstrip("/")


def connect_site(args: argparse.Namespace) -> Tuple[str, Optional[SiteClient]]:
    """Hedef siteyi ve anahtarı belirler; (adres, istemci) döner. Anahtarsız --dry-run'da istemci None'dır."""
    api_url = target_url(args)
    is_local = (urllib.parse.urlparse(api_url).hostname or "") in ("localhost", "127.0.0.1")
    # Yerelin anahtarı canlı siteye gönderilmez
    token = args.token or os.environ.get("ICERIK_API_TOKEN" if is_local else "ICERIK_API_TOKEN_PROD")
    print(f"🎯 Hedef  : {api_url}{'  (yerel)' if is_local else '  ← CANLI ORTAM'}")
    if not token:
        if not args.dry_run:
            name = "ICERIK_API_TOKEN" if is_local else "ICERIK_API_TOKEN_PROD"
            print(
                f"HATA: {name} tanımlanmalıdır (frontend/.env.local dosyası, ortam değişkeni veya --token ile). "
                "Değeri sitedeki ICERIK_API_TOKEN ile aynı olmalı.",
                file=sys.stderr,
            )
            sys.exit(1)
        print("   Anahtar yok → --dry-run yalnızca yerel dönüştürme yapar.")
    site = SiteClient(api_url, token) if token else None
    return api_url, site


def prepare_cover(
    meta: Dict[str, Any],
    args: argparse.Namespace,
    base_dir: Path,
    site: Optional[SiteClient],
    title: str,
    slug: str,
    body: str,
) -> Optional[Dict[str, Any]]:
    """Kapak görselini hazırlar, notlarını yazdırır ve medya nesnesini döner (kapak yoksa None)."""
    try:
        cover, cover_notes = resolve_cover(
            meta, args, base_dir, site, title, slug, lambda: brand_cover(meta, title, body), dry_run=args.dry_run)
    except ModuleNotFoundError as err:
        print(f"HATA: {err.name} kurulu değil. Kapak için: py -m pip install pillow", file=sys.stderr)
        sys.exit(1)
    except RuntimeError as err:
        print(f"HATA: {err}", file=sys.stderr)
        sys.exit(1)
    for note in cover_notes:
        print(note)
    if cover:
        cover = normalize_media(cover)
    return cover


def build_blocks(
    body: str,
    cover: Optional[Dict[str, Any]],
    base_dir: Path,
    site: Optional[SiteClient],
    dry_run: bool,
) -> List[Dict[str, Any]]:
    """Gövdeyi bloklara çevirir (içerik görsellerini yükleyerek) ve uyarıları yazdırır."""
    image_cache: Dict[str, Dict[str, Any]] = {}
    inline_warnings: List[str] = []

    def resolve_image(src: str, alt: str) -> Optional[Dict[str, Any]]:
        return resolve_inline_image(src, alt, base_dir, site, image_cache, inline_warnings, dry_run=dry_run)

    blocks, warnings = markdown_to_blocks(body, resolve_image=resolve_image)

    # Kapak görseli içeriğin başında da gösterilsin (içerikte yoksa)
    if cover and not any(b.get("type") == "image" for b in blocks):
        blocks.insert(0, {"type": "image", "image": cover, "children": [text_node("")]})

    for warning in warnings + inline_warnings:
        print(f"⚠️  {warning}")
    return blocks


def build_post_data(
    meta: Dict[str, Any],
    title: str,
    slug: str,
    blocks: List[Dict[str, Any]],
    seo: Dict[str, Any],
    category: Optional[str],
    cover: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    data: Dict[str, Any] = {
        "title": title,
        "slug": slug,
        "content": blocks,
        "isPopular": bool(meta.get("isPopular", False)),
        "SEO": seo,
    }
    if category:
        data["category"] = category
    if cover:
        data["image"] = cover["id"]
    return data


def add_page_relation(
    data: Dict[str, Any], site: SiteClient, page_slug: str, existing: Optional[Dict[str, Any]], publishing: bool
) -> None:
    """Yazıyı bölümüne (Page) bağlar. Bölümsüz yazının adresi olmaz; böyle yeni bir yazı yayınlanmaz."""
    try:
        if not page_slug:
            raise RuntimeError(f"page belirtilmemiş. Mevcut sayfalar: {list_page_slugs(site)}")
        data["page"] = resolve_page(site, page_slug)
    except RuntimeError as err:
        if existing:
            print(f"ℹ️  {err}\n   Yazının sitedeki bölümü değiştirilmedi.")
        elif publishing:
            print(f"HATA: {err}\n   Ön bilgi bloğundaki page alanını düzeltin ya da --draft kullanın.", file=sys.stderr)
            sys.exit(1)
        else:
            print(f"⚠️  {err}\n   Bölüm seçilene kadar yazının adresi olmaz.")


def print_seo(seo: Dict[str, Any]) -> None:
    print("\n🔎 SEO:")
    print(f"  metaTitle       : {seo['metaTitle']} ({len(seo['metaTitle'])} karakter)")
    print(f"  metaDescription : {seo['metaDescription']} ({len(seo['metaDescription'])} karakter)")
    print(f"  keywords        : {seo['keywords']}")


def save_payload(path: str, payload: Dict[str, Any]) -> None:
    out_path = Path(path)
    out_text = json.dumps(payload, ensure_ascii=False, indent=2)
    out_path.parent.mkdir(parents=True, exist_ok=True)  # NOSONAR safe_path() denetledi
    out_path.write_text(out_text, encoding="utf-8")  # NOSONAR safe_path() denetledi
    print(f"\n💾 Payload kaydedildi: {out_path}")


def report_dry_run(site: Optional[SiteClient], slug: str, existing: Optional[Dict[str, Any]]) -> None:
    if existing:
        print(f"\nℹ️  '{slug}' zaten var (documentId={existing['documentId']}) → --update ile güncellenir.")
    elif site:
        print(f"\nℹ️  '{slug}' bulunamadı → yeni yazı oluşturulur.")
    print("🏁 --dry-run: siteye hiçbir şey yazılmadı.")


def save_post(
    site: SiteClient,
    args: argparse.Namespace,
    payload: Dict[str, Any],
    existing: Optional[Dict[str, Any]],
) -> str:
    """Yazıyı oluşturur ya da (--update ile) günceller; documentId'sini döner."""
    # Sitede her yazının tek bir kopyası var: "published" yayınlar, "draft" yayından kaldırır.
    if existing and args.draft and fetch_published_at(site, existing["documentId"]):
        print("⚠️  Bu yazı yayındaydı; taslak olarak kaydedildiği için siteden kalkacak.")
    status_param = "?status=draft" if args.draft else "?status=published"
    if existing:
        document_id = existing["documentId"]
        site.request(f"blogs/{document_id}{status_param}", method="PUT", data=payload)
        print(f"\n✏️  Yazı güncellendi: {document_id}")
    else:
        created = site.request(f"blogs{status_param}", method="POST", data=payload)
        document_id = (created.get("data") or {}).get("documentId")
        if not document_id:
            print(f"HATA: beklenmeyen oluşturma yanıtı: {json.dumps(created)[:400]}", file=sys.stderr)
            sys.exit(1)
        print(f"\n✅ Yazı oluşturuldu: {document_id}")
    return document_id


def record_upload(markdown_file: Optional[str], api_url: str, slug: str) -> None:
    """Dosyanın yüklenen hâlini not eder; publish-blogs.py sonradan değişen yazıları buradan anlar."""
    if not markdown_file or Path(markdown_file).resolve().parent != (CONTENT_ROOT / "content" / "blogs").resolve():
        return
    path = Path(markdown_file).resolve()
    log_path = path.parent / PUBLISH_LOG
    log = json.loads(log_path.read_text(encoding="utf-8")) if log_path.is_file() else {}
    log.setdefault(api_url, {})[slug] = hashlib.sha256(path.read_bytes()).hexdigest()
    log_path.write_text(json.dumps(log, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def report_status(site: SiteClient, args: argparse.Namespace, api_url: str, slug: str, document_id: str) -> None:
    """Yayın durumunu doğrular ve yazının paneldeki adresini yazdırır."""
    saved = site.find_one("blogs", "slug", slug) or {}
    admin_url = f"{api_url}/admin/blog/{saved.get('id', '')}"
    if args.draft:
        print("📄 Taslak olarak kaydedildi (yayınlanmadı).")
    else:
        published_at = fetch_published_at(site, document_id)
        if published_at:
            print(f"🚀 Yayında (publishedAt={published_at}).")
        else:
            print("⚠️  Kaydedildi ama yayında görünmüyor; panelden kontrol edin.")

    print(f"\n🔗 {admin_url}")


def main() -> None:
    load_dotenv()

    parser = build_parser()
    args = parser.parse_args()

    if not args.markdown_file and not args.title and not args.body and not args.body_file:
        parser.print_help()
        print("\nHATA: bir markdown dosyası ya da --title/--body(-file) vermelisiniz.", file=sys.stderr)
        sys.exit(1)

    try:
        meta, body, base_dir = read_markdown(args)
    except RuntimeError as err:
        print(f"HATA: {err}", file=sys.stderr)
        sys.exit(1)

    apply_cli_overrides(meta, args)
    title, category = read_title_and_category(meta)
    slug = slugify(str(meta.get("slug") or title))

    if args.adaylar or args.aday is not None:
        image_dir = Path(args.image_dir) if args.image_dir else default_image_dir(base_dir)
        try:
            if args.adaylar:
                list_candidates(meta, args, title, slug, body, image_dir)
            else:
                pick_candidate(meta, args.aday, title, slug, body, image_dir)
        except ModuleNotFoundError as err:
            sys.exit(f"HATA: {err.name} kurulu değil. Kapak için: py -m pip install pillow")
        except RuntimeError as err:
            sys.exit(f"HATA: {err}")
        return

    dry_run = args.dry_run
    api_url, site = connect_site(args)

    print(f"📝 Başlık : {title}")
    print(f"🔗 Slug   : {slug}")
    if category:
        print(f"🏷️  Kategori: {category}")
    print()

    # Siteye bir şey yüklemeden önce: aynı yazı var mı, bölümü belli mi
    existing = site.find_one("blogs", "slug", slug, status="draft") if site else None
    if existing and not args.update and not dry_run:
        print(
            f"HATA: '{slug}' slug'ında bir yazı zaten var (documentId={existing['documentId']}). "
            "Güncellemek için --update kullanın.",
            file=sys.stderr,
        )
        sys.exit(1)
    relation: Dict[str, Any] = {}
    if site:
        add_page_relation(relation, site, str(meta.get("page") or ""), existing, not args.draft and not dry_run)

    # Yayın kapısı: kapak yüklenmeden önce, yazı okunmadan yayınlanacaksa
    if args.kalite:
        found = blog_seo.blockers(slug, title, body, folder=CONTENT_ROOT / "content" / "blogs", site_url=api_url)
        blog_seo.report_blockers(found)
        if found and not dry_run:
            print("HATA: yazı yayın kapısından geçmedi; siteye bir şey yazılmadı.", file=sys.stderr)
            sys.exit(2)

    # 1. Kapak görseli
    cover = prepare_cover(meta, args, base_dir, site, title, slug, body)

    # 2. Gövde → blocks
    blocks = build_blocks(body, cover, base_dir, site, dry_run)

    plain_text = blocks_plain_text(blocks)
    seo = build_seo(title, plain_text, collect_headings(blocks), category, meta)
    if cover:
        seo["metaImage"] = cover

    data = build_post_data(meta, title, slug, blocks, seo, category, cover)
    data.update(relation)

    print(f"\n🧱 {len(blocks)} blok oluşturuldu:")
    print_outline(blocks)
    print_seo(seo)
    blog_seo.report(blog_seo.check(
        slug, title, seo, body, alt=str(meta.get("imageAlt") or ""), folder=CONTENT_ROOT / "content" / "blogs"))

    payload = {"data": data}

    if args.save_json:
        save_payload(args.save_json, payload)

    # 3. Oluştur veya güncelle
    if dry_run:
        report_dry_run(site, slug, existing)
        return

    document_id = save_post(site, args, payload, existing)
    record_upload(args.markdown_file, api_url, slug)

    # 4. Yayın durumunu doğrula
    report_status(site, args, api_url, slug, document_id)


if __name__ == "__main__":
    try:
        main()
    except RuntimeError as err:
        sys.exit(f"HATA: {err}")
