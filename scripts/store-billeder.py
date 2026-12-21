#!/usr/bin/env python3
"""Finder skarpe produktbilleder til forstørrelsesglasset.
Læg originalen i public/billeder/stor/ med samme sti og navn som i public/billeder/ (fx stor/shop/MB132453.webp; filtypen må gerne være en anden).
Kør: python3 scripts/store-billeder.py [public-mappe]   Kun billeder på mindst 1.600 px på den korteste led og med samme facon som det lille tages med."""
import json, os, sys
from PIL import Image
PUB, MIN = sys.argv[1] if len(sys.argv) > 1 else "public", 1600
ROD = f"{PUB}/billeder"
ud = {}
for d, _, fs in os.walk(f"{ROD}/stor"):
    for f in fs:
        sti = os.path.join(d, f); n = os.path.splitext(os.path.relpath(sti, f"{ROD}/stor"))[0]
        lille = next((n + e for e in (".webp", ".png", ".jpg", ".jpeg", ".avif") if os.path.isfile(f"{ROD}/{n}{e}")), None)
        w, h = Image.open(sti).size
        if not lille: print(f"Passer ikke til et produktbillede: {sti}"); continue
        a, b = Image.open(f"{ROD}/{lille}").size
        if min(w, h) < MIN: print(f"For lille ({w}x{h}): {sti}")
        elif abs(w / h * b / a - 1) > .01: print(f"Anden facon end det lille billede: {sti}")
        else: ud[f"/billeder/{lille}"] = "/" + os.path.relpath(sti, PUB)
p = "src/data/bigImages.ts"; s = open(p).read(); i = s.index("= {") + 2
open(p, "w").write(s[:i] + (json.dumps(dict(sorted(ud.items())), ensure_ascii=False, indent=2) if ud else "{}") + ";\n")
print(f"{len(ud)} skarpe billeder")
