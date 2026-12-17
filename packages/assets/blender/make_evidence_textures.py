"""Texturas temporales de verificación, fuera del GLB (Python 3 + Pillow).

python packages/assets/blender/make_evidence_textures.py /tmp/glb-capturas
"""

from pathlib import Path
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont


def main():
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    font_path = os.environ.get("KIT_FONT") or subprocess.check_output(
        ["fc-match", "-f", "%{file}", "sans:style=Bold"], text=True
    )
    font = ImageFont.truetype(font_path, 38)
    small = ImageFont.truetype(font_path, 24)
    for piece in ("camiseta", "short"):
        image = Image.new("RGB", (2048, 2048), "#dcecf5")
        draw = ImageDraw.Draw(image)
        for y in range(0, 2048, 64):
            for x in range(0, 2048, 64):
                color = "#dcecf5" if (x // 64 + y // 64) % 2 else "#94bfd5"
                draw.rectangle((x, y, x + 63, y + 63), fill=color)
                draw.rectangle((x, y, x + 63, y + 63), outline="#53768c", width=1)
        def label(u, v, text):
            center = (int(u * 2048), int((1 - v) * 2048))
            box = draw.textbbox(center, text, font=font, anchor="mm")
            draw.rectangle((box[0] - 12, box[1] - 10, box[2] + 12, box[3] + 10), fill="white")
            draw.text(center, text, font=font, fill="#142a40", anchor="mm")
        if piece == "camiseta":
            label(0.20, 0.78, "FRENTE")
            label(0.72, 0.78, "ESPALDA")
            label(0.20, 0.68, "07 →")
            label(0.72, 0.68, "07 →")
        else:
            label(0.17, 0.25, "DER →")
            label(0.33, 0.25, "IZQ →")
            label(0.67, 0.25, "IZQ →")
            label(0.83, 0.25, "DER →")
        draw.text((30, 2010), "Cuadrícula: 64 px = 52,08 mm · atlas 2048 px · 0,60 UV/m", font=small, fill="#142a40")
        image.save(folder / f"prueba-{piece}.png")


if __name__ == "__main__":
    main()
