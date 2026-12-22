# Draws a phone's status bar and home indicator into the safe areas of every
# 1170 x 2532 capture, and saves the phones and the windows as WebP.
#   python tools/capture-app-screens-frame.py <folder with the captures> <app worktree> <output folder>
import sys
from PIL import Image, ImageDraw, ImageFont

RAW, APP, OUT = (a.rstrip("/") for a in sys.argv[1:4])
TYPES = ("friends", "community", "podcast", "family", "company")

# picture on the website: capture
PHONES = {
    **{f"{n}-phone": n for n in ("start", "quiet", "chats", "servers", "friends", "mic", "record", "stopped", "studio", "thread")},
    "send-to-phone": "send_to",
    "thread-aurora-phone": "thread_aurora",
    "thread-dust-phone": "thread_dust",
    "live-phone": "workspace_390_dark_pl_100_connected",
    **{f"server-{t}-phone": f"template-{t}_390_dark_pl_100_live" for t in TYPES},
}
WINDOWS = {
    "window-start": ("window_start", (2560, 1600)),
    "window-chat": ("window_chat", (2560, 1600)),
    "window-server-friends": ("workspace_1440_dark_pl_100_connected", (2880, 1800)),
    **{f"window-server-{t}": (f"template-{t}_1440_dark_pl_100_live", (2880, 1800)) for t in TYPES[1:]},
}

font = ImageFont.truetype(APP + "/assets/fonts/InterVariable.ttf", 48)
font.set_variation_by_axes([14, 650])


def status_bar():
    """The overlay, drawn three times larger, then scaled down for smooth edges."""
    r = lambda v: v * 1.5 * 3
    white, faint = (255, 255, 255, 240), (255, 255, 255, 150)
    ov = Image.new("RGBA", (1170 * 3, 2532 * 3), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for i in range(4):  # signal
        h = 10 + i * 5
        d.rounded_rectangle([r(596 + i * 9), r(62 - h), r(602 + i * 9), r(62)], radius=r(2), fill=white)
    cx, cy = 660, 60  # wifi
    for radius, width in ((26, 5), (17, 5)):
        d.arc([r(cx - radius), r(cy - radius), r(cx + radius), r(cy + radius)], 225, 315, fill=white, width=int(r(width)))
    d.pieslice([r(cx - 8), r(cy - 8), r(cx + 8), r(cy + 8)], 225, 315, fill=white)
    d.rounded_rectangle([r(690), r(38), r(738), r(62)], radius=r(7), outline=faint, width=int(r(2)))  # battery
    d.rounded_rectangle([r(694), r(42), r(728), r(58)], radius=r(4), fill=white)
    d.rounded_rectangle([r(740), r(46), r(743), r(54)], radius=r(1), fill=faint)
    d.rounded_rectangle([r(256), r(1662), r(524), r(1672)], radius=r(5), fill=(255, 255, 255, 215))  # home indicator
    return ov.resize((1170, 2532), Image.LANCZOS)


bar = status_bar()
for name, capture in PHONES.items():
    im = Image.open(f"{RAW}/{capture}.png").convert("RGB")
    assert im.size == (1170, 2532), (name, im.size)
    im.paste(bar, (0, 0), bar)
    ImageDraw.Draw(im).text((105, 44), "9:41", font=font, fill=(255, 255, 255))
    im.save(f"{OUT}/{name}.webp", "WEBP", quality=84, method=6)
for name, (capture, size) in WINDOWS.items():
    im = Image.open(f"{RAW}/{capture}.png").convert("RGB")
    assert im.size == size, (name, im.size)
    im.save(f"{OUT}/{name}.webp", "WEBP", quality=84, method=6)
print(len(PHONES) + len(WINDOWS), "pictures")
