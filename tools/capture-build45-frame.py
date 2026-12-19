# Adds a phone's status bar and home indicator to the safe areas of each
# capture and writes the WebP files the website uses.
import sys
from PIL import Image, ImageDraw, ImageFont
SRC, OUT = sys.argv[1], sys.argv[2]
NAMES = {"e-home": "start", "e-chats": "chats", "e-empty": "record", "e-servers": "servers", "e-friends": "friends"}
font = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 32)
for src, name in NAMES.items():
    im = Image.open(f"{SRC}/{src}.png").convert("RGB")
    assert im.size == (780, 1688), im.size
    S = 4  # draw the overlay large, then scale down for smooth edges
    ov = Image.new("RGBA", (780 * S, 1688 * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    white = (255, 255, 255, 235)
    # signal bars
    x0, base = 596 * S, 62 * S
    for i in range(4):
        h = (10 + i * 5) * S
        d.rounded_rectangle([x0 + i * 9 * S, base - h, x0 + i * 9 * S + 6 * S, base], radius=2 * S, fill=white)
    # wifi: three arcs
    cx, cy = 660 * S, 60 * S
    for r, w in ((26, 5), (17, 5)):
        d.arc([cx - r * S, cy - r * S, cx + r * S, cy + r * S], 225, 315, fill=white, width=w * S)
    d.pieslice([cx - 8 * S, cy - 8 * S, cx + 8 * S, cy + 8 * S], 225, 315, fill=white)
    # battery
    bx, by = 690 * S, 38 * S
    d.rounded_rectangle([bx, by, bx + 48 * S, by + 24 * S], radius=7 * S, outline=(255, 255, 255, 150), width=2 * S)
    d.rounded_rectangle([bx + 4 * S, by + 4 * S, bx + 38 * S, by + 20 * S], radius=4 * S, fill=white)
    d.rounded_rectangle([bx + 50 * S, by + 8 * S, bx + 53 * S, by + 16 * S], radius=1 * S, fill=(255, 255, 255, 150))
    # home indicator
    d.rounded_rectangle([256 * S, 1662 * S, 524 * S, 1672 * S], radius=5 * S, fill=(255, 255, 255, 215))
    ov = ov.resize((780, 1688), Image.LANCZOS)
    im.paste(ov, (0, 0), ov)
    ImageDraw.Draw(im).text((70, 30), "9:41", font=font, fill=(255, 255, 255))
    im.save(f"{OUT}/{name}-phone-en.webp", "WEBP", quality=88, method=6)
    print(name, "ok")
