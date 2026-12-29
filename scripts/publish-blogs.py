# -*- coding: utf-8 -*-
"""
content/blogs klasörünü siteyle karşılaştırır ve eksikleri tamamlar. Her yazıyı create-blog.py yükler.

  py scripts/publish-blogs.py                        # yalnızca durumu gösterir, hiçbir şey yazmaz
  py scripts/publish-blogs.py --yeni                 # sitede olmayan yazıları TASLAK olarak ekler
  py scripts/publish-blogs.py --yeni --yayinla       # ekler ve yayınlar
  py scripts/publish-blogs.py --degisen              # dosyası son yüklemeden sonra değişenleri günceller
  py scripts/publish-blogs.py --kapaklar             # sitede kapağı olmayan yazılara kapak ekler
  py scripts/publish-blogs.py --yeni --sadece a-slug --sadece b-slug
  py scripts/publish-blogs.py --gunluk               # günde en çok BİR yazı yayınlar (zamanlanmış görev bunu çalıştırır)

--gunluk kimse bakmadan çalışsın diye yazıldı: bugün bir yazı yayınlandıysa durur; yoksa sitede olmayan
yazıları en eski dosyadan başlayarak yayın kapısından (blog_seo.py) geçirir, geçen ilkini yayınlar ve
sayfasının açıldığını doğrular. Kapıdan geçmeyen yazı siteye hiç yüklenmez. Yazının content/blog-sorulari.json
içinde sürpriz sorusu varsa onu da ekler (blog-sorulari.py). Son satır hep "SONUÇ: …"
ile başlar; yapılanlar content/blogs/.gunluk.log dosyasına da yazılır. Çıkış kodu: 0 yayınlandı ya da
yapacak iş yok, 2 bekleyen yazı var ama hiçbiri kapıdan geçmedi, 1 hata.

Hedef ve anahtarlar create-blog.py ile aynıdır: varsayılan canlı sitedir, --api-url ile değişir.
Güncellenen yazı yayındaysa yayında, taslaksa taslak kalır. --kapaklar yazının metnine dokunmaz;
panelde yapılmış düzeltmeler korunur. Anahtar yoksa durum, herkese açık yayın listesinden çıkarılır.
"""
import argparse
import hashlib
import importlib.util
import json
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

SCRIPTS = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("create_blog", SCRIPTS / "create-blog.py")
create_blog = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(create_blog)
_spec = importlib.util.spec_from_file_location("blog_sorulari", SCRIPTS / "blog-sorulari.py")
blog_sorulari = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(blog_sorulari)

BLOG_DIR = create_blog.CONTENT_ROOT / "content" / "blogs"
DAILY_LOG = ".gunluk.log"
TURKEY = timezone(timedelta(hours=3))  # "bugün" Türkiye saatine göre


def local_posts() -> Dict[str, Dict[str, Any]]:
    """slug → {path, meta, body, hash}"""
    posts = {}
    for path in sorted(BLOG_DIR.glob("*.md")):
        raw = path.read_bytes()
        meta, body = create_blog.parse_frontmatter(raw.decode("utf-8").replace("\r\n", "\n"))
        slug = create_blog.slugify(str(meta.get("slug") or meta.get("title") or path.stem))
        posts[slug] = {"path": path, "meta": meta, "body": body, "hash": hashlib.sha256(raw).hexdigest()}
    return posts


def site_posts(site: Optional[Any], api_url: str) -> Dict[str, Dict[str, Any]]:
    """slug → sitedeki kayıt. Anahtar yoksa yalnızca yayındakiler görünür."""
    if site:
        data = site.request("blogs?status=draft&pagination[pageSize]=500&populate=*")["data"]
    else:
        request = urllib.request.Request(
            f"{api_url}/api/mobile/blogs", headers={"User-Agent": create_blog.blog_images.USER_AGENT})
        with urllib.request.urlopen(request, timeout=60) as response:
            data = json.loads(response.read())["data"]
    return {post["slug"]: post for post in data}


def uploaded_hashes(api_url: str) -> Dict[str, str]:
    path = BLOG_DIR / create_blog.PUBLISH_LOG
    return json.loads(path.read_text(encoding="utf-8")).get(api_url, {}) if path.is_file() else {}


def run_create_blog(path: Path, api_url: str, *flags: str) -> bool:
    command = [sys.executable, str(SCRIPTS / "create-blog.py"), str(path), "--api-url", api_url, *flags]
    return subprocess.run(command, cwd=SCRIPTS.parent).returncode == 0


def add_cover(site: Any, slug: str, post: Dict[str, Any], local: Optional[Dict[str, Any]]) -> bool:
    """Sitedeki yazıya kapak ekler; metin sitedeki hâliyle kalır."""
    seo = post.get("SEO") or {}
    if local:
        meta, body = dict(local["meta"]), local["body"]
    else:  # panelde yazılmış: bölüm başlıkları ve metin sitedeki bloklardan
        meta = {}
        body = "\n\n".join(
            ("## " if block["type"] == "heading" else "") + create_blog.blocks_plain_text([block])
            for block in post["content"] if block["type"] != "image")
    meta = {"category": post.get("category"), "metaDescription": seo.get("metaDescription"), **meta}
    args = create_blog.build_parser().parse_args([])
    cover = create_blog.prepare_cover(meta, args, BLOG_DIR, site, post["title"], slug, body)
    if not cover:
        return False
    content = list(post["content"])
    if not any(block["type"] == "image" for block in content):
        content.insert(0, {"type": "image", "image": cover, "children": [create_blog.text_node("")]})
    data = {"image": cover["id"], "content": content, "SEO": {**seo, "metaImage": cover}}
    site.request(f"blogs/{post['documentId']}", method="PUT", data={"data": data})
    return True


def published_today(remote: Dict[str, Dict[str, Any]]) -> List[str]:
    today = datetime.now(TURKEY).date()
    found = []
    for slug, post in remote.items():
        stamp = str(post.get("publishedAt") or "")
        try:
            day = datetime.fromisoformat(stamp.replace("Z", "+00:00")).astimezone(TURKEY).date()
        except ValueError:
            continue
        if day == today:
            found.append(slug)
    return found


def page_opens(url: str) -> bool:
    """Yayınlanan yazının sayfası 200 dönüyor mu? Birkaç kez dener."""
    quoted = urllib.parse.quote(url, safe="/:")
    for _ in range(3):
        request = urllib.request.Request(quoted, headers={"User-Agent": create_blog.blog_seo.USER_AGENT})
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                if response.status == 200:
                    return True
        except (urllib.error.URLError, TimeoutError, OSError):
            pass
    return False


def finish_daily(api_url: str, code: int, message: str) -> None:
    """Günlük kipin tek satırlık sonucu: ekrana ve content/blogs/.gunluk.log dosyasına."""
    print(f"\nSONUÇ: {message}")
    stamp = datetime.now(TURKEY).strftime("%Y-%m-%d %H:%M")
    with (BLOG_DIR / DAILY_LOG).open("a", encoding="utf-8") as log:
        log.write(f"{stamp}  {api_url}  {message}\n")
    sys.exit(code)


def add_question(site: Any, slug: str) -> str:
    """Yeni yazının sürpriz sorusunu ekler. Eklenemezse yazı yine yayında kalır; nedeni döner."""
    entry = blog_sorulari.read_questions().get(slug)
    if not entry:
        return "yok (content/blog-sorulari.json içinde bu yazı bulunmuyor)"
    try:
        return blog_sorulari.upload(site, site.find_one("blogs", "slug", slug), entry)
    except (RuntimeError, KeyError, TypeError) as err:
        return f"ATLANDI: {err}"


def daily(site: Any, api_url: str, local: Dict[str, Dict[str, Any]], remote: Dict[str, Dict[str, Any]], new: List[str]) -> None:
    """Günde en çok bir yazı: kapıdan geçen en eski yeni yazıyı yayınlar."""
    already = published_today(remote)
    if already:
        finish_daily(api_url, 0, f"bugün zaten yayınlandı ({', '.join(already)}); yeni yazı yayınlanmadı")
    if not new:
        finish_daily(api_url, 0, "yayınlanacak yeni yazı yok")
    blocked = []
    for slug in sorted(new, key=lambda item: local[item]["path"].stat().st_mtime):
        post = local[slug]
        title = str(post["meta"].get("title") or "")
        print(f"\n━━ Aday: {slug}", flush=True)
        found = create_blog.blog_seo.blockers(slug, title, post["body"], BLOG_DIR, api_url)
        page = str(post["meta"].get("page") or "")
        if not page or not site.find_one("pages", "slug", page):
            found.append(f'bölüm (page) sitede yok: "{page}"')
        create_blog.blog_seo.report_blockers(found)
        sys.stdout.flush()
        if found:
            blocked.append(slug)
            continue
        if not run_create_blog(post["path"], api_url):
            finish_daily(api_url, 1, f"HATA: {slug} yüklenemedi (ayrıntı yukarıda)")
        url = f"{api_url}/sayfalar/{page}/{slug}"
        if not page_opens(url):
            finish_daily(api_url, 1, f"HATA: {slug} yayınlandı ama sayfası açılmıyor: {url}")
        print(f"Sürpriz soru: {add_question(site, slug)}")
        skipped = f"; kapıdan geçmeyenler: {', '.join(blocked)}" if blocked else ""
        finish_daily(api_url, 0, f"yayınlandı {slug} → {url}{skipped}")
    finish_daily(api_url, 2, f"bekleyen yazıların hiçbiri yayın kapısından geçmedi: {', '.join(blocked)}")


def main() -> None:
    create_blog.load_dotenv()
    parser = argparse.ArgumentParser(description="content/blogs klasörünü siteyle eşitler.")
    parser.add_argument("--yeni", action="store_true", help="Sitede olmayan yazıları ekle (taslak)")
    parser.add_argument("--yayinla", action="store_true", help="--yeni ile: taslak yerine yayınla")
    parser.add_argument("--degisen", action="store_true", help="Dosyası değişen yazıları güncelle")
    parser.add_argument("--kapaklar", action="store_true", help="Kapağı olmayan yazılara kapak ekle")
    parser.add_argument("--gunluk", action="store_true", help="Günde en çok bir yazı: kapıdan geçen en eski yeni yazıyı yayınla")
    parser.add_argument("--sadece", action="append", default=[], metavar="SLUG", help="Yalnızca bu yazılar (tekrarlanabilir)")
    parser.add_argument("--api-url", default=None)
    parser.add_argument("--canli", action="store_true", default=False)
    args = parser.parse_args()
    writing = args.yeni or args.degisen or args.kapaklar or args.gunluk
    if args.yayinla and not args.yeni:
        parser.error("--yayinla yalnızca --yeni ile kullanılır.")
    if args.gunluk and (args.yeni or args.degisen or args.kapaklar):
        parser.error("--gunluk tek başına kullanılır (istersen --sadece ile).")
    args.token, args.dry_run = None, not writing  # connect_site bunlara bakar
    api_url, site = create_blog.connect_site(args)

    local, remote, hashes = local_posts(), site_posts(site, api_url), uploaded_hashes(api_url)
    unknown = set(args.sadece) - set(local) - set(remote)
    if unknown:
        sys.exit(f"HATA: böyle yazı yok: {', '.join(sorted(unknown))}")

    def chosen(slugs: List[str]) -> List[str]:
        return [slug for slug in slugs if not args.sadece or slug in args.sadece]

    new = chosen([slug for slug in local if slug not in remote])
    changed = chosen([slug for slug in local if slug in remote and slug in hashes and hashes[slug] != local[slug]["hash"]])
    uncovered = chosen([slug for slug, post in remote.items() if not (post.get("image") or {}).get("url")])

    print(f"\nKlasörde {len(local)}, sitede {len(remote)} yazı var.")
    missing = "Sitede yok" if site else "Yayında değil (taslak olabilir; anahtar olmadan görünmez)"
    for label, slugs in ((missing, new), ("Dosyası değişmiş", changed), ("Kapağı yok", uncovered)):
        print(f"\n{label}: {len(slugs)}")
        for slug in slugs:
            print(f"  - {slug}")
    untracked = [slug for slug in local if slug in remote and slug not in hashes]
    if untracked:
        print(f"\n{len(untracked)} yazının değişip değişmediği bilinmiyor: bu sürümle henüz yüklenmediler. "
              "Güncellemek için: create-blog.py <dosya> --update")
    if not writing:
        print("\nHiçbir şey yazılmadı. --yeni, --degisen, --kapaklar ya da --gunluk ile çalıştırın.")
        return
    if args.gunluk:
        daily(site, api_url, local, remote, new)

    failed: List[str] = []
    if args.kapaklar:
        for slug in uncovered:
            print(f"\n━━ Kapak: {slug}")
            try:
                done = add_cover(site, slug, remote[slug], local.get(slug))
            except RuntimeError as err:
                print(f"HATA: {err}", file=sys.stderr)
                done = False
            if not done:
                failed.append(slug)
    if args.yeni:
        for slug in new:
            print(f"\n━━ Yeni: {slug}", flush=True)
            if not run_create_blog(local[slug]["path"], api_url, *([] if args.yayinla else ["--draft"])):
                failed.append(slug)
    if args.degisen:
        for slug in changed:
            print(f"\n━━ Güncelleme: {slug}", flush=True)
            if not run_create_blog(
                    local[slug]["path"], api_url, "--update", *([] if remote[slug].get("publishedAt") else ["--draft"])):
                failed.append(slug)
    print(f"\n{'⚠️  Başarısız: ' + ', '.join(failed) if failed else '✅ Tamam.'}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    try:
        main()
    except RuntimeError as err:
        sys.exit(f"HATA: {err}")
