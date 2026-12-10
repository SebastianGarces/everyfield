"""Rebuild the static brand kit fonts in src/documents/fonts from google/fonts at COMMIT.
Run with fonttools: python3 make-brand-fonts.py"""
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen
from io import BytesIO
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

COMMIT = "1179807583d55291a13604e30b6affd988d08bb4"
FONTS = Path(__file__).parent.parent / "src/documents/fonts"
FAMILIES = {
    "PlayfairDisplay": "wght",
    "Lora": "wght",
    "Merriweather": "opsz,wdth,wght",
    "SourceSerif4": "opsz,wght",
    "Inter": "opsz,wght",
    "SourceSans3": "wght",
    "WorkSans": "wght",
    "NunitoSans": "YTLC,opsz,wdth,wght",
}


def fetch(folder, name):
    with urlopen(f"https://raw.githubusercontent.com/google/fonts/{COMMIT}/ofl/{folder}/{quote(name)}") as r:
        return r.read()


def static(source, weight, name):
    font = TTFont(BytesIO(source), recalcTimestamp=False)
    axes = {a.axisTag: a.defaultValue for a in font["fvar"].axes}
    instantiateVariableFont(font, {**axes, "wght": weight}, inplace=True, updateFontNames=True)
    font.save(FONTS / name)


for family, axes in FAMILIES.items():
    folder = family.lower()
    (FONTS / f"{family}-OFL.txt").write_bytes(fetch(folder, "OFL.txt"))
    for slope in ("", "Italic"):
        source = fetch(folder, f"{family}{'-' + slope if slope else ''}[{axes}].ttf")
        static(source, 400, f"{family}-{slope or 'Regular'}.ttf")
        static(source, 700, f"{family}-Bold{slope}.ttf")
(FONTS / "DMSerifDisplay-Italic.ttf").write_bytes(fetch("dmserifdisplay", "DMSerifDisplay-Italic.ttf"))
