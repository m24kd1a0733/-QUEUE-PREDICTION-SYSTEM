from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
ASSET_DIR = ROOT / "public" / "assets"
ASSET_DIR.mkdir(parents=True, exist_ok=True)

width, height = 1600, 900
img = Image.new("RGB", (width, height), "#d8d2c6")
draw = ImageDraw.Draw(img)

for y in range(height):
    blend = y / height
    r = int(236 * (1 - blend) + 194 * blend)
    g = int(232 * (1 - blend) + 205 * blend)
    b = int(220 * (1 - blend) + 196 * blend)
    draw.line((0, y, width, y), fill=(r, g, b))

# Ceiling and floor planes.
draw.polygon([(0, 0), (width, 0), (width, 260), (0, 330)], fill="#cfd8d6")
draw.polygon([(0, 585), (width, 500), (width, height), (0, height)], fill="#bfc3b7")
draw.polygon([(0, 330), (width, 260), (width, 500), (0, 585)], fill="#d9ddd3")

# Perspective lines.
for x in range(-200, width + 260, 150):
    draw.line((x, height, width * 0.55, 360), fill="#a8afa7", width=3)
for y in range(620, height, 74):
    draw.line((0, y, width, y - 95), fill="#d4d0c5", width=2)

# Service counters.
for i, x in enumerate([920, 1085, 1250]):
    draw.rounded_rectangle((x, 330, x + 135, 458), radius=10, fill="#f7f1e6", outline="#9eb0ad", width=3)
    draw.rectangle((x + 18, 356, x + 117, 406), fill=["#0f8f96", "#227864", "#b96f14"][i])
    draw.rectangle((x - 12, 456, x + 150, 520), fill="#8c9187")

# Queue rails.
rail_color = "#566461"
for y in [578, 650]:
    draw.line((170, y, 820, y - 76), fill=rail_color, width=8)
    for x in range(190, 830, 130):
        draw.line((x, y + 72, x, y - 16), fill=rail_color, width=6)

# Soft crowd silhouettes in the background.
for i, x in enumerate([250, 345, 450, 560, 660, 760]):
    base_y = 575 - i * 10
    scale = 0.92 - i * 0.045
    body_w = int(64 * scale)
    body_h = int(142 * scale)
    color = ["#273537", "#34484a", "#203033", "#46585a", "#2d3f41", "#3e5153"][i]
    draw.ellipse((x, base_y - body_h - 34, x + body_w, base_y - body_h + 30), fill=color)
    draw.rounded_rectangle((x + 8, base_y - body_h + 18, x + body_w - 8, base_y), radius=18, fill=color)
    draw.rectangle((x + 14, base_y - 10, x + 26, base_y + 54), fill=color)
    draw.rectangle((x + body_w - 26, base_y - 10, x + body_w - 14, base_y + 54), fill=color)

# Signage.
draw.rounded_rectangle((84, 92, 520, 168), radius=14, fill="#182224")
draw.rectangle((108, 117, 188, 143), fill="#73e0c1")
draw.rectangle((214, 117, 390, 143), fill="#fffdf7")
draw.rounded_rectangle((92, 184, 342, 232), radius=10, fill="#fffaf1", outline="#9eb0ad", width=2)
draw.rectangle((116, 202, 230, 214), fill="#0f8f96")
draw.rectangle((246, 202, 316, 214), fill="#b96f14")

img = img.filter(ImageFilter.GaussianBlur(radius=0.25))
img.save(ASSET_DIR / "concourse.png", "PNG", optimize=True)
