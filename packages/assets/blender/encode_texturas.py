"""Convierte los PNG intermedios de build_kit.py a WebP (RNF-REN-04). Python 3 + Pillow.

python packages/assets/blender/encode_texturas.py <carpeta-trabajo> <carpeta-salida>
"""

from pathlib import Path
import sys

from PIL import Image

# (png de entrada, webp de salida, calidad; None = sin pérdida)
JOBS = [
    ("tshirt-normal.png", "tshirt-normal.webp", 92),
    ("tshirt-ao.png", "tshirt-ao.webp", 88),
    ("short-normal.png", "short-normal.webp", 92),
    ("short-ao.png", "short-ao.webp", 88),
    ("tejido-malla-normal.png", "tejido-malla-normal.webp", None),
]


def main():
    work, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    for source, target, quality in JOBS:
        image = Image.open(work / source).convert("RGB")
        if target.endswith("-ao.webp"):
            image = image.convert("L")
            image.save(out / target, "WEBP", quality=quality, method=6)
        elif quality is None:
            image.save(out / target, "WEBP", lossless=True, method=6)
        else:
            image.save(out / target, "WEBP", quality=quality, method=6)
        print(target, (out / target).stat().st_size)


if __name__ == "__main__":
    main()
