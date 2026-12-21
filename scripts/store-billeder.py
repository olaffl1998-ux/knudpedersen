#!/usr/bin/env python3
"""Finder skarpe produktbilleder til forstørrelsesglasset.
Læg originalen i public/billeder/stor/ med samme sti og navn som i public/billeder/shop/ (filtypen må gerne være en anden).
Kør: python3 scripts/store-billeder.py   Kun billeder på mindst 1.600 px på den korteste led tages med."""
import json, os
from PIL import Image
ROD, MIN = "public/billeder", 1600
smaa = {}
for d, _, fs in os.walk(f"{ROD}/shop"):
    if "/shop/s" in d: continue
    for f in fs: smaa[os.path.splitext(os.path.relpath(os.path.join(d, f), f"{ROD}/shop"))[0]] = "/" + os.path.relpath(os.path.join(d, f), "public")
ud = {}
for d, _, fs in os.walk(f"{ROD}/stor"):
    for f in fs:
        sti = os.path.join(d, f); n = os.path.splitext(os.path.relpath(sti, f"{ROD}/stor"))[0]
        w, h = Image.open(sti).size
        if min(w, h) < MIN: print(f"For lille ({w}x{h}): {sti}")
        elif n not in smaa: print(f"Passer ikke til et produktbillede: {sti}")
        else: ud[smaa[n]] = "/" + os.path.relpath(sti, "public")
p = "src/data/bigImages.ts"; s = open(p).read(); i = s.index("= {") + 2
open(p, "w").write(s[:i] + (json.dumps(dict(sorted(ud.items())), ensure_ascii=False, indent=2) if ud else "{}") + ";\n")
print(f"{len(ud)} skarpe billeder")
