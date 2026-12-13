# -*- coding: utf-8 -*-
"""
Bir klasördeki <kurs-slug>.csv ders listelerini CANLI siteye aktarır (içerik API'si, bkz. BACKEND.md).

Gerekenler:
  - .env.local (ya da ortam) içinde ICERIK_API_TOKEN_PROD: Vercel'deki ICERIK_API_TOKEN ile aynı değer.
    İsteğe bağlı KETA_API_URL_PROD (varsayılan https://ketalearn.cloud).
  - Her kurs canlıda tanımlı olmalı (slug = CSV dosyasının adı). Kurs yoksa o kurs atlanır.

Her kurs için önce kuru çalıştırma yapılır; 0 hata görülürse gerçek aktarım yapılır.
Kursta bu listeden olmayan eski dersler varsa kurs atlanır (yeni dersler eskilerin arkasına
eklenip karışmasın diye); eski dersleri sildikten sonra tekrar çalıştırın ya da --eskilerle-birlikte verin.
Aynı komutu tekrar çalıştırmak güvenlidir: zaten aktarılmış dersler atlanır.

Kullanım (frontend klasöründen):
  py scripts/aktar-canli.py                        # bütün kurslar
  py scripts/aktar-canli.py 9-sinif-kimya          # yalnızca verilen kurslar
  py scripts/aktar-canli.py --sadece-kontrol       # hiçbir şey yazmadan durum raporu
  py scripts/aktar-canli.py --klasor <klasör>      # listeler başka klasördeyse
                                                   # (varsayılan: ../content/ders-listeleri)
"""
import argparse
import csv
import json
import os
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
IMPORTER = HERE / "import-playlist.py"
DEFAULT_FOLDER = REPO.parent / "content" / "ders-listeleri"
DEFAULT_URL = "https://ketalearn.cloud"

# Windows'ta çıktı yönlendirildiğinde de Türkçe harfler yazılabilsin
for _stream in (sys.stdout, sys.stderr):
    _stream.reconfigure(encoding="utf-8")

# slugify'ı aktarıcının kendisinden al: slug kuralı tek yerde kalsın
import importlib.util  # noqa: E402

_spec = importlib.util.spec_from_file_location("import_playlist", IMPORTER)
ip = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ip)


def load_env():
    for f in (d / name for d in (Path.cwd(), REPO, REPO.parent) for name in (".env.local", ".env")):
        if f.is_file():
            for line in f.read_text(encoding="utf-8", errors="ignore").splitlines():
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    os.environ.setdefault(k.strip(), v.strip().strip("\"'"))


def parse_args():
    parser = argparse.ArgumentParser(description="Ders listelerini (CSV) canlı siteye aktarır.")
    parser.add_argument("kurslar", nargs="*", help="Yalnızca bu kursların slug'ları (verilmezse hepsi)")
    parser.add_argument("--klasor", default=str(DEFAULT_FOLDER), help=f"CSV klasörü (varsayılan: {DEFAULT_FOLDER})")
    parser.add_argument("--sadece-kontrol", action="store_true", help="Hiçbir şey yazmadan durum raporu")
    parser.add_argument("--eskilerle-birlikte", action="store_true",
                        help="Kursta listede olmayan dersler olsa da aktar")
    return parser.parse_args()


def select_files(args):
    """Klasördeki CSV'ler; kurs slug'ları verildiyse yalnızca onlarınki."""
    files = sorted(Path(args.klasor).glob("*.csv"))
    if not files:
        sys.exit(f"HATA: {args.klasor} klasöründe CSV yok. Başka bir klasör için --klasor verin.")
    if args.kurslar:
        unknown = sorted(set(args.kurslar) - {f.stem for f in files})
        if unknown:
            sys.exit(f"HATA: {args.klasor} klasöründe listesi olmayan kurs: {', '.join(unknown)}")
        files = [f for f in files if f.stem in args.kurslar]
    return files


def api_get(url, token, path):
    r = urllib.request.Request(f"{url}/api/icerik/{path}", headers={"Authorization": f"Bearer {token}"})
    try:
        return json.load(urllib.request.urlopen(r, timeout=60))
    except urllib.error.HTTPError as err:
        sys.exit(f"HATA: GET /api/icerik/{path.split('?')[0]} → {err.code}: {err.read().decode('utf-8', 'replace')[:300]}")
    except urllib.error.URLError as err:
        sys.exit(f"HATA: {url} adresine ulaşılamadı: {err.reason}")


def last_done_line(output, default):
    """Aktarıcının çıktısındaki son "Bitti" satırı."""
    return next((l for l in reversed(output.splitlines()) if "Bitti" in l), default)


def run_importer(slug, f, env):
    """Önce kuru çalıştırma, 0 hata görülürse gerçek aktarım; özet için (durum, not) döndürür."""
    base = [sys.executable, str(IMPORTER), "--course", slug, "--csv", str(f), "--yes"]
    dry = subprocess.run(base + ["--dry-run"], capture_output=True, text=True, encoding="utf-8", env=env)
    dry_last = last_done_line(dry.stdout, "")
    if dry.returncode != 0 or " 0 hata" not in dry_last:
        return "KURU ÇALIŞTIRMA HATALI", (dry_last or dry.stderr.strip().splitlines()[-1:] or [""])[0]
    real = subprocess.run(base, capture_output=True, text=True, encoding="utf-8", env=env)
    last = last_done_line(real.stdout, real.stderr.strip()[-200:])
    print(f"{slug}: {last}", flush=True)
    return "AKTARILDI" if real.returncode == 0 else "HATA", last


def transfer_course(f, args, url, token, env):
    """Bir kursun listesini denetler ve aktarır; özet için (durum, not) döndürür."""
    slug = f.stem
    with open(f, encoding="utf-8-sig", newline="") as handle:
        rows = list(csv.DictReader(handle))
    q = urllib.parse.quote(slug)
    course = (api_get(url, token, f"courses?filters[slug][$eq]={q}&status=draft").get("data") or [None])[0]
    if not course:
        return "KURS YOK", f"canlıda '{slug}' slug'lı kurs yok; admin panelinde oluşturun"
    links = api_get(url, token, f"course-lessons?filters[course][documentId][$eq]={course['documentId']}"
                                f"&populate[lesson][fields][0]=slug&pagination[pageSize]=500").get("data", [])
    existing = {(l.get("lesson") or {}).get("slug") for l in links} - {None}
    # Bu listenin oluşturacağı slug'lar, aktarıcıyla aynı kurala göre
    ours = {ip.slugify(r.get("slug") or "") or f"{ip.slugify(slug)}-{ip.slugify(r['title'])}" for r in rows}
    foreign = sorted(existing - ours)
    if foreign and not args.eskilerle_birlikte:
        return "ESKİ DERSLER VAR", f"kursta bu listeden olmayan {len(foreign)} ders var; önce silin"
    if args.sadece_kontrol:
        return "HAZIR", f"{len(rows)} ders aktarılacak, kursta şu an {len(existing)} ders var"
    return run_importer(slug, f, env)


def main():
    load_env()
    args = parse_args()
    files = select_files(args)

    url = (os.environ.get("KETA_API_URL_PROD") or DEFAULT_URL).rstrip("/")
    token = os.environ.get("ICERIK_API_TOKEN_PROD")
    if not token:
        sys.exit("HATA: ICERIK_API_TOKEN_PROD yok. Vercel'deki ICERIK_API_TOKEN değerini frontend/.env.local "
                 "dosyasına ICERIK_API_TOKEN_PROD=... olarak yazın.")
    print(f"Canlı sunucu: {url}\n")

    env = dict(os.environ, PYTHONIOENCODING="utf-8", KETA_API_URL=url, ICERIK_API_TOKEN=token)
    summary = []
    for f in files:
        status, note = transfer_course(f, args, url, token, env)
        summary.append((f.stem, status, note))

    print("\nÖzet:")
    for slug, status, note in summary:
        print(f"  {slug:<30} {status:<24} {note}")


if __name__ == "__main__":
    main()
