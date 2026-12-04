#!/usr/bin/env python3
"""Subset the three licensed Google Fonts files for the copy in this project."""

import re
import shutil
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


ROOT = Path(__file__).resolve().parents[1]
GLYPH_SOURCE = (
    ROOT / "src/config/site.ts",
    ROOT / "src/config/cards.ts",
    ROOT / "src/pages/content.ts",
)


def fonts(source):
    display = "".join(
        title
        for path in GLYPH_SOURCE
        for title in re.findall(r"(?:title|name): '([^']+)'", path.read_text())
    ) + "zZ"
    literal = re.compile(r"""(["'])([^"\'\n]*[一-龯][^"\'\n]*)\1""")
    text = "".join(
        value
        for path in set(GLYPH_SOURCE) | set((ROOT / "src").rglob("*.tsx"))
        for _, value in literal.findall(path.read_text())
    )
    text += "示例内容返回首页←Ethan "
    output = ROOT / "public/fonts"
    output.mkdir(parents=True, exist_ok=True)
    for filename, target, license_name, weight, use in (
        ("NotoSerifSC.ttf", "noto-serif-sc", "notoserifsc", (500, 700), display),
        ("ZenMaruGothic.ttf", "zen-maru-gothic", "zenmarugothic", None, text),
        ("NotoSansSC.ttf", "noto-sans-sc", "notosanssc", 400, display + text),
    ):
        with TTFont(source / filename) as font:
            if weight is not None:
                instantiateVariableFont(font, {"wght": weight}, inplace=True)
            settings = subset.Options()
            settings.name_IDs = ["*"]
            subsetter = subset.Subsetter(options=settings)
            subsetter.populate(text="".join(sorted(set(use))))
            subsetter.subset(font)
            font.flavor = "woff2"
            font.save(output / f"{target}.woff2")
        shutil.copyfile(source / f"{license_name}-OFL.txt", output / f"{target}-OFL.txt")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python scripts/subset-fonts.py <directory-with-font-sources-and-licenses>")
    fonts(Path(sys.argv[1]))
