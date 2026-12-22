# The three pictures that are cut out of a capture: the editor, the quick
# settings and the people around the microphone. Needs numpy.
#   python tools/capture-app-screens-extras.py <folder with the captures> <output folder>
import sys

import numpy as np
from PIL import Image, ImageDraw

RAW, OUT = (a.rstrip("/") for a in sys.argv[1:3])


def card(capture, box, radius, name):
    """One card of a screen, with its own round corners."""
    im = Image.open(f"{RAW}/{capture}.png").convert("RGB").crop(box).convert("RGBA")
    w, h = im.size
    mask = Image.new("L", (w * 3, h * 3), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w * 3 - 1, h * 3 - 1], radius=radius * 3, fill=255)
    im.putalpha(mask.resize((w, h), Image.LANCZOS))
    im.save(f"{OUT}/{name}.webp", "WEBP", quality=88, method=6)
    print(name, im.size)


def smooth(v, lo, hi):
    t = np.clip((v - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def record_arc():
    """The wheel: the capture's own blurred backdrop fades out on every side, so
    the people stand on the page. Faces, button and strip stay untouched."""
    a = Image.open(f"{RAW}/record_6x.png").convert("RGB").crop((0, 344 * 6, 2340, 717 * 6))
    a = a.resize((2000, round(a.height * 2000 / 2340)), Image.LANCZOS)
    w, h = a.size
    x, y = np.arange(w) / w, np.arange(h) / h
    alpha = np.outer(smooth(y, 0, .09), smooth(x, 0, .095) * smooth(1 - x, 0, .095))
    # Below the wheel only the strip itself is kept: a rounded box, then nothing.
    strip = Image.new("L", (w * 2, h * 2), 0)
    top, bottom = (1055 / 3 + 300 - 344) / 373, (1229 / 3 + 300 - 344) / 373
    ImageDraw.Draw(strip).rounded_rectangle(
        [.0455 * w * 2, top * h * 2 - 6, (1 - .0455) * w * 2, bottom * h * 2 + 6], radius=(bottom - top) * h + 6, fill=255)
    strip = np.asarray(strip.resize((w, h), Image.LANCZOS)) / 255
    alpha = np.maximum(np.outer(1 - smooth(y, .802, .826), np.ones(w)) * alpha, strip)
    # The blurred glow of the screen behind goes too: only the people, their
    # names, the button and the strip are opaque.
    light = np.asarray(a).max(axis=2).astype(float)
    yy, xx = np.mgrid[0:h, 0:w]
    keep = np.zeros((h, w))
    for cx, cy, radius in [(168, 332, 67), (312, 202, 67), (500, 163, 75), (687, 202, 67), (831, 332, 67), (500, 555, 120)]:
        keep = np.maximum(keep, 1 - smooth(np.hypot(xx / 2 - cx, yy / 2 - cy), radius, radius + 5))
    alpha = np.maximum(np.minimum(alpha, np.maximum(keep, smooth(light, 44, 92))), strip)
    a = a.convert("RGBA")
    a.putalpha(Image.fromarray((alpha * 255).astype("uint8")))
    a.save(f"{OUT}/record-arc.webp", "WEBP", quality=88, method=6)
    print("record-arc", a.size)


card("studio_wide", (192, 192, 2110, 1293), 84, "studio-editor")
card("quick_settings", (30, 165, 1140, 1479), 93, "quick-settings")
record_arc()
