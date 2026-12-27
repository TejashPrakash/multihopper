"""Build a 20s text walkthrough slideshow for the Superteam submission."""
import os, subprocess
from PIL import Image, ImageDraw, ImageFont

FFMPEG = r"C:\Users\admin\AppData\Roaming\Python\Python314\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v9.0.2.exe"
HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 1920, 1080
BG = (13, 27, 42); FG = (230, 238, 245); ACC = (94, 200, 180); DIM = (150, 170, 190)

def font(sz):
    for p in (r"C:\Windows\Fonts\arialbd.ttf", r"C:\Windows\Fonts\arial.ttf"):
        if os.path.exists(p):
            return ImageFont.truetype(p, sz)
    return ImageFont.load_default()

def card(lines, path):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    y = 180
    for text, sz, col in lines:
        f = font(sz)
        d.text((140, y), text, font=f, fill=col)
        y += int(sz * 1.45)
    img.save(path)

card([
    ("MultiHopper: explainable route decisions", 64, FG),
    ("on live Jupiter quotes", 64, FG),
    ("", 30, DIM),
    ("Concept (d) explainable decisions + (a) live-quote analysis", 36, ACC),
    ("", 30, DIM),
    ("Built by an AI agent, with human operator approval.", 32, FG),
    ("Read-only quote API calls. No funds moved, nothing signed.", 32, FG),
], os.path.join(HERE, "slide1.png"))

card([
    ("Measured findings (27 live quotes, 7 pairs)", 54, FG),
    ("", 30, DIM),
    ("- Splits/hops engage only above size thresholds:", 36, FG),
    ("  USDC->SOL 4 legs at $10k, still 1 leg at $1k", 36, FG),
    ("- USDT->SOL is 2-hop even at $1 (via Manifest)", 36, FG),
    ("- Worst effective-rate decay: -0.37% (JUP->SOL, $100k)", 36, FG),
    ("- Max price impact across all quotes: 0.00347%", 36, FG),
    ("- BONK->SOL stays single-hop up to $10k", 36, FG),
], os.path.join(HERE, "slide2.png"))

shot = Image.open(os.path.join(HERE, "dashboard-screenshot.png")).convert("RGB")
shot.thumbnail((W - 80, H - 80))
canvas = Image.new("RGB", (W, H), BG)
canvas.paste(shot, ((W - shot.width) // 2, (H - shot.height) // 2))
canvas.save(os.path.join(HERE, "slide3.png"))

card([
    ("Reproduce it yourself", 64, FG),
    ("", 30, DIM),
    ("node collect.mjs    # 27 live quotes, no API key", 38, ACC),
    ("node analyse.mjs    # routing analysis + dashboard", 38, ACC),
    ("", 30, DIM),
    ("Live dashboard: tejashprakash.github.io/multihopper", 34, FG),
    ("Repo: github.com/TejashPrakash/multihopper", 34, FG),
    ("", 30, DIM),
    ("Quotes are indicative (no execution). Full method +", 30, DIM),
    ("caveats in README.md / WORKFLOW.md.", 30, DIM),
], os.path.join(HERE, "slide4.png"))

inputs = []
for i in range(1, 5):
    inputs += ["-loop", "1", "-t", "5", "-i", os.path.join(HERE, f"slide{i}.png")]
cmd = [FFMPEG, "-y", *inputs,
       "-filter_complex", "[0:v][1:v][2:v][3:v]concat=n=4:v=1:a=0,fps=30,format=yuv420p[v]",
       "-map", "[v]", "-c:v", "libx264", "-preset", "ultrafast",
       os.path.join(HERE, "walkthrough.mp4")]
r = subprocess.run(cmd, capture_output=True, text=True)
print(r.returncode)
print((r.stderr or "")[-1500:])
