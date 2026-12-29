# -*- coding: utf-8 -*-
"""
Blog yazılarının sonundaki sürpriz soruları denetler ve siteye yükler.

  py scripts/blog-sorulari.py                       # yalnızca denetler, hiçbir şey yazmaz
  py scripts/blog-sorulari.py --yukle               # sorusu olmayan yazılara soru ekler (varsayılan hedef CANLI)
  py scripts/blog-sorulari.py --yukle --sadece a-slug
  py scripts/blog-sorulari.py --yukle --degistir --sadece a-slug   # sitedeki sorunun üzerine yazar

Sorular ../content/blog-sorulari.json dosyasındadır. Cevapları içerdiği için depoya girmez (depo herkese açık):

  {"yazi-slug": {"soru": "…", "secenekler": ["…", "…", "…"], "dogru": 1,
                 "aciklama": "…", "kaynak": "yazıda aynen geçen, cevabı kanıtlayan cümle"}}

"dogru" 1'den başlar. Şıkların sırası yüklerken karıştırılır, o yüzden doğru şık dosyada hep başta durabilir.
Hedef ve anahtarlar create-blog.py ile aynıdır.
"""
import argparse
import importlib.util
import json
import random
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional

SCRIPTS = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("create_blog", SCRIPTS / "create-blog.py")
create_blog = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(create_blog)

QUESTIONS = create_blog.CONTENT_ROOT / "content" / "blog-sorulari.json"
MAX_QUESTION, MAX_OPTION, MAX_EXPLANATION = 220, 110, 400


def read_questions() -> Dict[str, Dict[str, Any]]:
    return json.loads(QUESTIONS.read_text(encoding="utf-8")) if QUESTIONS.is_file() else {}


def _plain(text: str) -> str:
    """Karşılaştırma için: biçim işaretleri, bağlantı adresleri ve boşluk farkları olmadan."""
    text = re.sub(r"\]\([^)]*\)", "", text)
    text = re.sub(r"[*_`\[\]\\]", "", text).translate(str.maketrans("“”„’‘", "\"\"\"''"))
    return " ".join(text.split()).lower()


def problems(entry: Dict[str, Any], body: Optional[str]) -> List[str]:
    """Sorunun neden yüklenemeyeceği; boşsa sorun yok. `body` yazının metnidir."""
    found = []
    options = entry.get("secenekler") or []
    answer = entry.get("dogru")
    for name, limit in (("soru", MAX_QUESTION), ("aciklama", MAX_EXPLANATION), ("kaynak", 10_000)):
        value = entry.get(name)
        if not isinstance(value, str) or not value.strip():
            found.append(f"{name} boş")
        elif len(value) > limit:
            found.append(f"{name} çok uzun ({len(value)} > {limit})")
    if not 3 <= len(options) <= 4 or not all(isinstance(o, str) and o.strip() for o in options):
        found.append("3 ya da 4 dolu şık olmalı")
        return found
    if len({_plain(o) for o in options}) != len(options):
        found.append("aynı şık iki kez var")
    if any(len(o) > MAX_OPTION for o in options):
        found.append(f"şık çok uzun (en çok {MAX_OPTION})")
    if not isinstance(answer, int) or not 1 <= answer <= len(options):
        found.append("dogru şıkların arasında değil")
        return found
    others = [len(o) for i, o in enumerate(options, 1) if i != answer]
    if len(options[answer - 1]) > 1.4 * max(others) + 8:
        found.append("doğru şık ötekilerden belirgin uzun; cevap belli oluyor")
    if body is not None and entry.get("kaynak") and _plain(entry["kaynak"]) not in _plain(body):
        found.append("kaynak cümle yazıda aynen geçmiyor")
    return found


def component(slug: str, entry: Dict[str, Any]) -> Dict[str, Any]:
    """Sitedeki "shared.question" biçimi. Karıştırma slug'a bağlıdır; her çalıştırmada aynıdır."""
    def blocks(text: str) -> List[Dict[str, Any]]:
        return [{"type": "paragraph", "children": [create_blog.text_node(text.strip())]}]

    options = [{"text": text.strip(), "isCorrect": i == entry["dogru"]}
               for i, text in enumerate(entry["secenekler"], 1)]
    random.Random(slug).shuffle(options)
    return {"text": blocks(entry["soru"]), "type": "multipleChoice",
            "explanation": blocks(entry["aciklama"]), "options": options}


def upload(site: Any, post: Dict[str, Any], entry: Dict[str, Any], replace: bool = False) -> str:
    """Soruyu yazıya ekler; ne olduğunu söyler. Yazının başka hiçbir alanına dokunmaz."""
    if "surprizSoru" not in post:
        return "ATLANDI: site bu alanı henüz tanımıyor (kod yayına alınmamış)"
    if post["surprizSoru"] and not replace:
        return "zaten sorusu var"
    found = problems(entry, create_blog.blocks_plain_text(post["content"]))
    if found:
        return f"ATLANDI: {'; '.join(found)}"
    site.request(f"blogs/{post['documentId']}", method="PUT",
                 data={"data": {"surprizSoru": component(post["slug"], entry)}})
    return "eklendi"


def main() -> None:
    create_blog.load_dotenv()
    parser = argparse.ArgumentParser(description="Blog yazılarının sürpriz soruları.")
    parser.add_argument("--yukle", action="store_true", help="Sorusu olmayan yazılara ekle")
    parser.add_argument("--degistir", action="store_true", help="--yukle ile: var olan sorunun üzerine yaz")
    parser.add_argument("--sadece", action="append", default=[], metavar="SLUG")
    parser.add_argument("--api-url", default=None)
    parser.add_argument("--canli", action="store_true", default=False)
    args = parser.parse_args()
    if args.degistir and not (args.yukle and args.sadece):
        parser.error("--degistir, --yukle ve --sadece ile kullanılır.")
    questions = {slug: q for slug, q in read_questions().items() if not args.sadece or slug in args.sadece}
    if not questions:
        sys.exit(f"HATA: {QUESTIONS} içinde soru yok.")

    if not args.yukle:
        bad = 0
        for slug, entry in questions.items():
            path = QUESTIONS.parent / "blogs" / f"{slug}.md"
            found = problems(entry, path.read_text(encoding="utf-8") if path.is_file() else None)
            bad += bool(found)
            if found:
                print(f"✗ {slug}: {'; '.join(found)}")
        print(f"\n{len(questions)} soru, {bad} sorunlu. Hiçbir şey yazılmadı; yüklemek için --yukle.")
        sys.exit(1 if bad else 0)

    args.token, args.dry_run = None, False  # connect_site bunlara bakar
    _, site = create_blog.connect_site(args)
    posts = {p["slug"]: p for p in site.request("blogs?status=draft&pagination[pageSize]=500")["data"]}
    skipped = 0
    for slug, entry in questions.items():
        result = upload(site, posts[slug], entry, args.degistir) if slug in posts else "ATLANDI: sitede böyle yazı yok"
        skipped += result.startswith("ATLANDI")
        print(f"{slug}: {result}")
    sys.exit(1 if skipped else 0)


if __name__ == "__main__":
    try:
        main()
    except RuntimeError as err:
        sys.exit(f"HATA: {err}")
