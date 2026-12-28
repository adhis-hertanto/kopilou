#!/usr/bin/env python3
"""Dev only. Refreshes the two things that are derived from data/drinks.json:

  data/cups.json   where each cup sits inside its picture, so pages can lay
                   out before any picture has loaded
  index.html       the list shown to visitors without JavaScript

Usage:
  pip install pillow
  python3 scripts/update-data.py            write the files
  python3 scripts/update-data.py --check    only report whether they are current
"""
import html
import json
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOLID = 40  # alpha above this counts as part of the cup
REQUIRED = ("id", "name", "group", "tint", "image")


def columns(mask):
    left, _, right, _ = mask.getbbox()
    return left, right - 1


def measure(path):
    """All values are pixels in the original picture."""
    mask = Image.open(path).convert("RGBA").getchannel("A").point(lambda a: 255 if a > SOLID else 0)
    box = mask.getbbox()
    if not box:
        sys.exit(f"{path} is completely transparent")
    left, top, right, bottom = box
    last = bottom - 1
    # The cup stands on its lowest tenth.
    foot_top = int(last - (last - top) * 0.1 + 0.5)
    foot_left, foot_right = columns(mask.crop((0, foot_top, mask.width, bottom)))
    return {
        "x": left,
        "y": top,
        "w": right - left,
        "h": bottom - top,
        "foot": (foot_left + foot_right) / 2 - left,
        "base": foot_right - foot_left,
    }


def check_drinks(drinks):
    seen = set()
    for number, drink in enumerate(drinks, 1):
        missing = [key for key in REQUIRED if not drink.get(key)]
        if missing:
            sys.exit(f"Drink {number} in data/drinks.json is missing: {', '.join(missing)}")
        if not re.fullmatch(r"[a-z0-9-]+", drink["id"]) or drink["id"] == "menu":
            sys.exit(f"Drink id not allowed: {drink['id']}. Use lower case letters, numbers and hyphens.")
        if drink["id"] in seen:
            sys.exit(f"Drink id used twice: {drink['id']}")
        seen.add(drink["id"])
        if not (ROOT / drink["image"]).is_file():
            sys.exit(f"Picture not found: {drink['image']}")


def cups_json(drinks):
    lines = [f"  {json.dumps(d['image'])}: {json.dumps(measure(ROOT / d['image']))}" for d in drinks]
    return "{\n" + ",\n".join(lines) + "\n}\n"


def plain_list(drinks):
    groups = {}
    for drink in drinks:
        groups.setdefault(drink["group"], []).append(drink["name"])
    out = []
    for group, names in groups.items():
        out.append(f"      <h2>{html.escape(group)}</h2>\n      <ul>")
        out += [f"        <li>{html.escape(name)}</li>" for name in names]
        out.append("      </ul>")
    return "\n".join(out)


def main():
    drinks = json.loads((ROOT / "data/drinks.json").read_text("utf-8"))
    check_drinks(drinks)

    page = ROOT / "index.html"
    markers = re.compile(r"(<!-- drinks:start[^>]*-->\n).*?( *<!-- drinks:end -->)", re.S)
    old_page = page.read_text("utf-8")
    if not markers.search(old_page):
        sys.exit("The drinks:start and drinks:end markers are missing from index.html")
    wanted = {
        ROOT / "data/cups.json": cups_json(drinks),
        page: markers.sub(lambda m: m[1] + plain_list(drinks) + "\n" + m[2], old_page),
    }

    stale = [f for f, text in wanted.items() if not f.exists() or f.read_text("utf-8") != text]
    names = ", ".join(str(f.relative_to(ROOT)) for f in stale)
    if not stale:
        print(f"Up to date, {len(drinks)} drinks.")
    elif "--check" in sys.argv:
        sys.exit(f"Out of date: {names}. Run python3 scripts/update-data.py and commit the result.")
    else:
        for f in stale:
            f.write_text(wanted[f], "utf-8")
        print(f"Updated {names}, {len(drinks)} drinks.")


if __name__ == "__main__":
    main()
