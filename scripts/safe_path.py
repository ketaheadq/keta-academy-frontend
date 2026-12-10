# -*- coding: utf-8 -*-
"""
İçerik betiklerine verilen dosya yollarını denetler.

Betikler okuduklarını siteye yükler ve çoğu zaman bir yapay zekâ tarafından çalıştırılır. Yanlış
bir yol (ör. bir anahtar dosyası) bu yüzden herkese açık bir sayfaya düşebilir. Yalnızca proje
klasöründeki ya da geçici klasördeki, beklenen türde dosyalara izin verilir.
"""
import argparse
import tempfile
from pathlib import Path
from typing import Callable, Optional, Sequence

# ketalearn/ (bu deponun ve content/ klasörünün bulunduğu yer) ve sistemin geçici klasörü
ROOTS = (
    Path(__file__).resolve().parent.parent.parent,
    Path(tempfile.gettempdir()).resolve(),
)


def safe_path(value: str, suffixes: Sequence[str] = (), base: Optional[Path] = None) -> Path:
    """Yolun tam hâli; izin verilen klasörlerin dışındaysa ya da türü uymuyorsa RuntimeError."""
    path = ((base or Path.cwd()) / value).resolve()
    if not any(path.is_relative_to(root) for root in ROOTS):
        raise RuntimeError(f"{path} proje klasörünün dışında; dosyayı {ROOTS[0]} altına koyun.")
    if suffixes and path.suffix.lower() not in suffixes:
        raise RuntimeError(f"{path.name}: yalnızca {', '.join(suffixes)} dosyaları kullanılabilir.")
    return path


def path_argument(*suffixes: str, folder: bool = False) -> Callable[[str], str]:
    """argparse için `type=`: denetlenmiş yolu döndürür. `folder`: klasör de olabilir."""

    def check(value: str) -> str:
        try:
            path = safe_path(value)
            return str(path if folder and path.is_dir() else safe_path(value, suffixes))
        except RuntimeError as err:
            raise argparse.ArgumentTypeError(str(err)) from err

    return check
