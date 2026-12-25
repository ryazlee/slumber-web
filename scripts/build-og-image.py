#!/usr/bin/env python3
"""Rasterise website/public/og-image.png (1200×630).

  python3 website/scripts/build-og-image.py

Uses website/public/icon-512.png and the framed app screenshots in
website/public/screenshots/ so the iMessage / Messenger link preview matches
the current marketing site UI. Headless Chrome by default; --renderer firefox
works too.
"""

from __future__ import annotations

import argparse
import base64
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
WEB = HERE.parent
ICON = WEB / 'public' / 'icon-512.png'
SHOTS = WEB / 'public' / 'screenshots'
OUT = WEB / 'public' / 'og-image.png'

FIREFOX = Path('/Applications/Firefox.app/Contents/MacOS/firefox')
CHROME = Path('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')

CSS_W, CSS_H = 1200, 630
SCALE = 2
TIMEOUT_S = 60

# Same overnight as website/src/components/HomeHypnogram.tsx
SEGMENTS = [
    ('core', 28),
    ('deep', 42),
    ('core', 36),
    ('rem', 48),
    ('awake', 7),
    ('core', 40),
    ('deep', 32),
    ('core', 34),
    ('rem', 44),
    ('awake', 5),
    ('core', 46),
    ('deep', 14),
    ('core', 36),
    ('rem', 32),
]


def b64(path: Path) -> str:
    return base64.b64encode(path.read_bytes()).decode()


def page_html(icon_data: str, shot_left: str, shot_center: str, shot_right: str) -> str:
    segs = ''.join(
        f'<span class="seg {kind}" style="flex:{mins}"></span>'
        for kind, mins in SEGMENTS
    )
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
<style>
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
html, body {{
  width: {CSS_W}px;
  height: {CSS_H}px;
  overflow: hidden;
  background: #f4f1fa;
}}
body {{
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text",
    "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  color: #0f1117;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}}
.canvas {{
  position: relative;
  width: {CSS_W}px;
  height: {CSS_H}px;
  overflow: hidden;
  background:
    radial-gradient(ellipse 62% 72% at 18% 12%, rgba(139, 92, 246, 0.24), transparent 68%),
    radial-gradient(ellipse 56% 68% at 84% 18%, rgba(236, 72, 153, 0.19), transparent 68%),
    radial-gradient(ellipse 58% 66% at 64% 92%, rgba(94, 156, 245, 0.20), transparent 70%),
    linear-gradient(135deg, #f6f3fc 0%, #f9f8fc 52%, #f1eef9 100%);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 44px 0 76px;
}}
.copy {{
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  max-width: 520px;
}}
.lockup {{
  display: inline-flex;
  align-items: center;
  gap: 18px;
  margin-bottom: 24px;
}}
.icon {{
  width: 80px;
  height: 80px;
  border-radius: 20px;
  display: block;
  box-shadow:
    0 12px 28px rgba(123, 63, 160, 0.24),
    0 0 0 1px rgba(15, 17, 23, 0.06);
}}
.wordmark {{
  font-size: 86px;
  font-weight: 500;
  letter-spacing: -0.04em;
  line-height: 0.9;
  color: #0f1117;
}}
h1 {{
  font-family: "Instrument Serif", "Iowan Old Style", Palatino, Georgia, serif;
  font-weight: 400;
  font-size: 56px;
  line-height: 1.02;
  letter-spacing: -0.02em;
  color: #0f1117;
}}
h1 em {{
  font-style: italic;
  color: #7b3fa0;
}}
.bar {{
  display: flex;
  width: 340px;
  height: 11px;
  margin-top: 30px;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(15, 17, 23, 0.08);
  box-shadow: 0 6px 18px rgba(123, 63, 160, 0.16);
}}
.seg {{ height: 100%; min-width: 0; }}
.seg.core {{ background: #5e9cf5; }}
.seg.deep {{ background: #8b5cf6; }}
.seg.rem {{ background: #ec4899; }}
.seg.awake {{ background: #636366; }}

.pill {{
  display: inline-flex;
  align-items: center;
  margin-top: 22px;
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid rgba(15, 17, 23, 0.09);
  background: rgba(255, 255, 255, 0.88);
  color: #3f4552;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.01em;
  box-shadow: 0 2px 8px rgba(15, 17, 23, 0.05);
}}

.fan {{
  position: relative;
  z-index: 1;
  width: 550px;
  height: 630px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}}
.phone {{
  position: absolute;
}}
.phone img {{
  display: block;
  width: 100%;
  height: auto;
  filter: drop-shadow(0 28px 48px rgba(24, 16, 48, 0.24));
}}
.phone--left {{
  width: 242px;
  left: 6px;
  bottom: -98px;
  transform: rotate(-7deg);
  z-index: 1;
}}
.phone--right {{
  width: 242px;
  right: 2px;
  bottom: -98px;
  transform: rotate(7deg);
  z-index: 1;
}}
.phone--center {{
  width: 292px;
  left: 50%;
  transform: translateX(-50%);
  bottom: -64px;
  z-index: 2;
}}
</style>
</head>
<body>
<div class="canvas">
  <div class="copy">
    <div class="lockup">
      <img class="icon" src="data:image/png;base64,{icon_data}" width="80" height="80" alt="">
      <span class="wordmark">Slumber</span>
    </div>
    <h1>Sleep socially, <em>together.</em></h1>
    <div class="bar">{segs}</div>
    <span class="pill">Free on iOS &amp; Android</span>
  </div>
  <div class="fan">
    <div class="phone phone--left">
      <img src="data:image/png;base64,{shot_left}" alt="">
    </div>
    <div class="phone phone--right">
      <img src="data:image/png;base64,{shot_right}" alt="">
    </div>
    <div class="phone phone--center">
      <img src="data:image/png;base64,{shot_center}" alt="">
    </div>
  </div>
</div>
</body>
</html>'''


def render_firefox(html: str, dest: Path, tmp: Path) -> None:
    html = html.replace('<style>', f'<style>html {{ zoom:{SCALE}; }}', 1)
    src = tmp / 'og.html'
    src.write_text(html)
    shot = tmp / 'og.png'
    profile = tmp / 'firefox-profile'
    profile.mkdir(exist_ok=True)
    subprocess.run(
        [
            str(FIREFOX), '--headless', '--no-remote',
            '--profile', str(profile),
            '--screenshot', str(shot),
            f'--window-size={CSS_W * SCALE},{CSS_H * SCALE}',
            f'file://{src}',
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        timeout=TIMEOUT_S,
    )
    if not shot.exists():
        raise SystemExit('Firefox produced no screenshot')
    shutil.move(str(shot), str(dest))


def render_chrome(html: str, dest: Path, tmp: Path) -> None:
    src = tmp / 'og.html'
    src.write_text(html)
    shot = tmp / 'og.png'
    proc = subprocess.Popen(
        [
            str(CHROME), '--headless', '--disable-gpu', '--no-first-run',
            '--no-default-browser-check', '--hide-scrollbars',
            '--virtual-time-budget=4000',
            f'--force-device-scale-factor={SCALE}',
            f'--window-size={CSS_W},{CSS_H}',
            f'--screenshot={shot}',
            f'--user-data-dir={tmp / "chrome"}',
            f'file://{src}',
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    deadline = time.time() + TIMEOUT_S
    last = -1
    while time.time() < deadline:
        time.sleep(0.4)
        if shot.exists():
            size = shot.stat().st_size
            if size > 0 and size == last:
                break
            last = size
    proc.kill()
    proc.wait()
    if not shot.exists():
        raise SystemExit('Chrome produced no screenshot')
    shutil.move(str(shot), str(dest))


def downsample(src: Path, dest: Path) -> None:
    im = Image.open(src).convert('RGB')
    if im.size != (CSS_W, CSS_H):
        im = im.resize((CSS_W, CSS_H), Image.Resampling.LANCZOS)
    im.save(dest, 'PNG', optimize=True)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--renderer', choices=('firefox', 'chrome'), default='chrome')
    ap.add_argument('--out', type=Path, default=OUT)
    args = ap.parse_args()

    browser = FIREFOX if args.renderer == 'firefox' else CHROME
    if not browser.exists():
        other = CHROME if args.renderer == 'firefox' else FIREFOX
        if other.exists():
            args.renderer = 'chrome' if args.renderer == 'firefox' else 'firefox'
        else:
            raise SystemExit(f'{args.renderer} not found at {browser}')
    if not ICON.exists():
        raise SystemExit(f'missing app icon: {ICON}')

    shot_left = SHOTS / 'stats.png'
    shot_center = SHOTS / 'feed.png'
    shot_right = SHOTS / 'challenges.png'
    for p in (shot_left, shot_center, shot_right):
        if not p.exists():
            raise SystemExit(f'missing screenshot: {p}')

    html = page_html(b64(ICON), b64(shot_left), b64(shot_center), b64(shot_right))
    render = render_firefox if args.renderer == 'firefox' else render_chrome

    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        raw = tmp / 'og-raw.png'
        render(html, raw, tmp)
        downsample(raw, args.out.resolve())

    print(f'wrote {args.out.resolve()}')


if __name__ == '__main__':
    main()
