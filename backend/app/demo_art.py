"""Placeholder illustrations for the demo, drawn as SVG so no stock photos are needed.

Replace them with the school's real photographs from the admin panel.
"""
import math
from pathlib import Path

W, H = 1200, 675
MAROON, SINDOOR, HALDI, NAVY = "#7a1b1b", "#d8421c", "#f4b400", "#16213e"
SKIN = ["#c98d5e", "#b97a4c", "#d6a077", "#a96b3f"]


def _svg(body: str, w: int = W, h: int = H) -> str:
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{body}</svg>'


def _grad(top: str, bottom: str, w: int = W, h: int = H, gid: str = "g") -> str:
    return (
        f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/>'
        f'<stop offset="1" stop-color="{bottom}"/></linearGradient></defs><rect width="{w}" height="{h}" fill="url(#{gid})"/>'
    )


def _sun(cx: float, cy: float, r: float, rays: int = 30) -> str:
    points = []
    for i in range(rays * 2):
        angle = math.pi * i / rays
        radius = r * (1.34 if i % 2 == 0 else 1.14)
        points.append(f"{cx + radius * math.cos(angle):.1f},{cy + radius * math.sin(angle):.1f}")
    return f'<polygon points="{" ".join(points)}" fill="#f9d262" opacity=".7"/><circle cx="{cx}" cy="{cy}" r="{r}" fill="{HALDI}"/>'


def _tree(x: float, base: float, s: float = 1.0, leaf: str = "#3f7d4e") -> str:
    return (
        f'<rect x="{x - 7 * s:.0f}" y="{base - 74 * s:.0f}" width="{14 * s:.0f}" height="{74 * s:.0f}" fill="#7a4a21"/>'
        f'<circle cx="{x:.0f}" cy="{base - 112 * s:.0f}" r="{58 * s:.0f}" fill="{leaf}"/>'
        f'<circle cx="{x - 40 * s:.0f}" cy="{base - 84 * s:.0f}" r="{38 * s:.0f}" fill="{leaf}"/>'
        f'<circle cx="{x + 40 * s:.0f}" cy="{base - 86 * s:.0f}" r="{40 * s:.0f}" fill="{leaf}"/>'
    )


def _bunting(y: float, n: int = 26, sag: float = 30) -> str:
    out = [f'<path d="M0 {y} Q{W / 2} {y + sag} {W} {y}" stroke="#5b4636" stroke-width="2" fill="none"/>']
    colors = [HALDI, SINDOOR, MAROON]
    for i in range(n):
        t = (i + 0.5) / n
        x, yy = W * t, y + 2 * sag * t * (1 - t)
        out.append(f'<polygon points="{x - 15:.0f},{yy:.0f} {x + 15:.0f},{yy:.0f} {x:.0f},{yy + 30:.0f}" fill="{colors[i % 3]}"/>')
    return "".join(out)


def _person(x: float, y: float, s: float = 1.0, shirt: str = "#ffffff", i: int = 0, back: bool = False) -> str:
    """Head and shoulders. y is the top of the shoulders."""
    skin = SKIN[i % len(SKIN)]
    hair = "#2b1a12"
    out = f'<rect x="{x - 19 * s:.0f}" y="{y:.0f}" width="{38 * s:.0f}" height="{60 * s:.0f}" rx="{10 * s:.0f}" fill="{shirt}"/>'
    if back:
        return out + f'<circle cx="{x:.0f}" cy="{y - 15 * s:.0f}" r="{16 * s:.0f}" fill="{hair}"/>'
    return (
        out
        + f'<circle cx="{x:.0f}" cy="{y - 15 * s:.0f}" r="{15 * s:.0f}" fill="{skin}"/>'
        + f'<path d="M{x - 15 * s:.0f} {y - 17 * s:.0f} a{15 * s:.0f} {15 * s:.0f} 0 0 1 {30 * s:.0f} 0 z" fill="{hair}"/>'
    )


def _school(x: float, y: float, w: float, h: float, floors: int = 2) -> str:
    out = [
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#f8e6b8"/>',
        f'<rect x="{x - 12}" y="{y - 16}" width="{w + 24}" height="18" fill="{MAROON}"/>',
        f'<rect x="{x}" y="{y + h - 22}" width="{w}" height="22" fill="{MAROON}"/>',
    ]
    floor_h = (h - 22) / floors
    cols = int(w // 72)
    col_w = w / cols
    for f in range(floors):
        fy = y + f * floor_h
        out.append(f'<rect x="{x}" y="{fy + floor_h - 8:.0f}" width="{w}" height="8" fill="#e2c887"/>')
        for c in range(cols):
            cx = x + c * col_w + col_w / 2
            ow, oh = col_w * 0.56, floor_h * 0.62
            ox, oy = cx - ow / 2, fy + floor_h - 8 - oh
            out.append(
                f'<path d="M{ox:.0f} {oy + oh:.0f} V{oy + ow / 2:.0f} a{ow / 2:.1f} {ow / 2:.1f} 0 0 1 {ow:.0f} 0 V{oy + oh:.0f} z" fill="#3b4d6b"/>'
            )
    pw = col_w * 1.7
    px = x + w / 2 - pw / 2
    out += [
        f'<rect x="{px:.0f}" y="{y - 44}" width="{pw:.0f}" height="{h + 22}" fill="#fbeecb"/>',
        f'<polygon points="{px - 14:.0f},{y - 44} {px + pw / 2:.0f},{y - 96} {px + pw + 14:.0f},{y - 44}" fill="{MAROON}"/>',
        f'<rect x="{px + pw * 0.16:.0f}" y="{y - 30}" width="{pw * 0.68:.0f}" height="30" rx="3" fill="{NAVY}"/>',
        f'<rect x="{px + pw * 0.26:.0f}" y="{y - 20}" width="{pw * 0.48:.0f}" height="4" fill="{HALDI}"/>',
        f'<rect x="{px + pw * 0.34:.0f}" y="{y - 11}" width="{pw * 0.32:.0f}" height="3" fill="#ffffff" opacity=".8"/>',
    ]
    dw = pw * 0.46
    out.append(
        f'<path d="M{px + pw / 2 - dw / 2:.0f} {y + h - 22} V{y + h - 140 + dw / 2:.0f} a{dw / 2:.1f} {dw / 2:.1f} 0 0 1 {dw:.0f} 0 V{y + h - 22} z" fill="#5a2a12"/>'
    )
    return "".join(out)


def _flag(x: float, base: float) -> str:
    return (
        f'<rect x="{x}" y="{base - 250}" width="6" height="250" fill="#8d8d8d"/>'
        f'<path d="M{x + 6} {base - 248} h78 l-18 22 l18 22 h-78 z" fill="{SINDOOR}"/>'
        f'<rect x="{x - 16}" y="{base - 8}" width="38" height="10" fill="#b7b0a2"/>'
    )


# ------------------------------------------------------------------ scenes


def building() -> str:
    body = _grad("#bfe1f2", "#fdeab0") + _sun(600, 300, 170)
    body += f'<rect y="500" width="{W}" height="175" fill="#8ebf6b"/><rect y="500" width="{W}" height="10" fill="#79ab58"/>'
    body += _tree(120, 510, 1.25) + _tree(1080, 510, 1.3, "#356f45") + _tree(250, 505, 0.8, "#4c8f5c")
    body += _school(230, 300, 740, 210)
    body += _flag(1010, 512)
    body += '<polygon points="560,675 640,675 624,510 576,510" fill="#e8d9b0"/>'
    return _svg(body)


def assembly() -> str:
    body = _grad("#cfe8f5", "#fdf0c4") + _sun(980, 150, 70, 22)
    body += f'<rect y="300" width="{W}" height="375" fill="#d9c08a"/>'
    body += _school(140, 150, 620, 160) + _tree(900, 310, 1.1) + _flag(830, 312)
    rows = [(360, 0.8, 13), (430, 0.95, 11), (515, 1.12, 9), (615, 1.32, 8)]
    for r, (y, s, n) in enumerate(rows):
        gap = (W - 160) / n
        for i in range(n):
            x = 80 + gap * (i + 0.5)
            shirt = "#ffffff" if (i + r) % 2 == 0 else "#dfe7f5"
            body += _person(x, y, s, shirt, i + r, back=True)
    return _svg(body)


def classroom() -> str:
    body = f'<rect width="{W}" height="{H}" fill="#f5e6c3"/><rect y="470" width="{W}" height="205" fill="#c9a66b"/>'
    body += f'<rect x="250" y="70" width="700" height="290" rx="6" fill="#8a5a2b"/><rect x="266" y="86" width="668" height="258" fill="#21402f"/>'
    for i, (x, w) in enumerate([(310, 320), (310, 240), (310, 380), (310, 200)]):
        body += f'<rect x="{x}" y="{130 + i * 48}" width="{w}" height="6" rx="3" fill="#f3f1e7" opacity=".85"/>'
    body += '<circle cx="800" cy="210" r="56" fill="none" stroke="#f3f1e7" stroke-width="5" opacity=".8"/>'
    body += '<path d="M800 154 V266 M744 210 H856" stroke="#f3f1e7" stroke-width="4" opacity=".6"/>'
    body += f'<rect x="266" y="344" width="668" height="12" fill="#6e4520"/><rect x="330" y="340" width="34" height="8" fill="#ffffff"/>'
    # teacher, pointing at the board
    body += f'<rect x="1010" y="250" width="92" height="240" rx="30" fill="{MAROON}"/><circle cx="1056" cy="212" r="38" fill="{SKIN[1]}"/>'
    body += f'<circle cx="1056" cy="182" r="26" fill="#2b1a12"/><path d="M1020 300 L940 250" stroke="{MAROON}" stroke-width="22" stroke-linecap="round"/>'
    for r, (y, s, n) in enumerate([(455, 1.0, 6), (545, 1.25, 5)]):
        gap = 840 / n
        for i in range(n):
            x = 90 + gap * (i + 0.5)
            body += _person(x, y, s, "#ffffff" if (i + r) % 2 else "#dfe7f5", i + r, back=True)
            body += f'<rect x="{x - 50 * s:.0f}" y="{y + 44 * s:.0f}" width="{100 * s:.0f}" height="{16 * s:.0f}" fill="#7a4a21"/>'
    return _svg(body)


def lab() -> str:
    body = f'<rect width="{W}" height="{H}" fill="#e8f1ee"/><rect y="500" width="{W}" height="175" fill="#b9c9c2"/>'
    for sx in (90, 660):
        body += f'<rect x="{sx}" y="90" width="450" height="14" fill="#7a4a21"/><rect x="{sx}" y="210" width="450" height="14" fill="#7a4a21"/>'
        for i in range(8):
            color = [SINDOOR, HALDI, "#3f7d4e", "#3b6ea5", MAROON][i % 5]
            body += f'<rect x="{sx + 22 + i * 54}" y="{150 if i % 2 else 138}" width="30" height="{60 if i % 2 else 72}" rx="5" fill="{color}" opacity=".85"/>'
            body += f'<rect x="{sx + 28 + i * 54}" y="{142 if i % 2 else 130}" width="18" height="10" fill="#555"/>'
    body += f'<rect x="60" y="430" width="1080" height="26" fill="#5a3a1c"/><rect x="100" y="456" width="26" height="219" fill="#5a3a1c"/><rect x="1074" y="456" width="26" height="219" fill="#5a3a1c"/>'
    for x, color in [(230, "#3b9ad6"), (380, SINDOOR), (540, "#4caf73")]:
        body += f'<path d="M{x - 16} 300 h32 v52 l44 78 h-120 l44 -78 z" fill="#ffffff" stroke="#9aa9a3" stroke-width="4"/>'
        body += f'<path d="M{x - 34} 398 h68 l18 32 h-104 z" fill="{color}"/>'
    body += '<rect x="700" y="388" width="230" height="16" rx="4" fill="#8d6e4a"/>'
    for i in range(6):
        body += f'<rect x="{716 + i * 36}" y="306" width="18" height="92" rx="9" fill="#ffffff" stroke="#9aa9a3" stroke-width="3"/>'
        body += f'<rect x="{719 + i * 36}" y="{350 + (i % 3) * 8}" width="12" height="{44 - (i % 3) * 8}" rx="6" fill="{[HALDI, "#3b9ad6", SINDOOR][i % 3]}"/>'
    body += f'<rect x="1000" y="410" width="90" height="20" rx="4" fill="{NAVY}"/><rect x="1034" y="320" width="18" height="94" fill="{NAVY}"/>'
    body += f'<path d="M1040 322 l-56 -46" stroke="{NAVY}" stroke-width="20" stroke-linecap="round"/><circle cx="978" cy="270" r="14" fill="#444"/>'
    return _svg(body)


def library() -> str:
    body = f'<rect width="{W}" height="{H}" fill="#f3e7cf"/><rect y="520" width="{W}" height="155" fill="#b88a55"/>'
    colors = [MAROON, SINDOOR, HALDI, NAVY, "#3f7d4e", "#8a5a2b", "#3b6ea5", "#a34a6b"]
    for shelf in range(3):
        y = 60 + shelf * 150
        body += f'<rect x="60" y="{y + 118}" width="1080" height="16" fill="#6e4520"/>'
        x, k = 76, shelf * 3
        while x < 1110:
            w = 18 + (k * 7) % 22
            h = 78 + (k * 13) % 36
            body += f'<rect x="{x}" y="{y + 118 - h}" width="{w}" height="{h}" fill="{colors[k % len(colors)]}"/>'
            body += f'<rect x="{x + 3}" y="{y + 130 - h}" width="{w - 6}" height="4" fill="#ffffff" opacity=".55"/>'
            x += w + 4
            k += 1
    body += '<rect x="60" y="50" width="16" height="430" fill="#6e4520"/><rect x="1124" y="50" width="16" height="430" fill="#6e4520"/>'
    body += '<rect x="280" y="560" width="640" height="22" fill="#5a3a1c"/><rect x="320" y="582" width="22" height="93" fill="#5a3a1c"/><rect x="858" y="582" width="22" height="93" fill="#5a3a1c"/>'
    body += '<path d="M520 560 q40 -34 80 0 q40 -34 80 0 v-16 q-40 -34 -80 0 q-40 -34 -80 0 z" fill="#ffffff" stroke="#c9b48a" stroke-width="3"/>'
    body += _person(420, 500, 1.1, "#ffffff", 0) + _person(800, 500, 1.1, "#dfe7f5", 2)
    return _svg(body)


def computer_lab() -> str:
    body = f'<rect width="{W}" height="{H}" fill="#e9eef6"/><rect y="520" width="{W}" height="155" fill="#aab4c6"/>'
    body += f'<rect x="380" y="50" width="440" height="230" rx="6" fill="#ffffff" stroke="#8c97ab" stroke-width="6"/>'
    body += f'<rect x="410" y="84" width="220" height="14" rx="4" fill="{MAROON}"/><rect x="410" y="118" width="330" height="8" rx="4" fill="#b8c1d3"/><rect x="410" y="140" width="280" height="8" rx="4" fill="#b8c1d3"/>'
    for i, h in enumerate([50, 84, 64, 104]):
        body += f'<rect x="{430 + i * 62}" y="{250 - h}" width="40" height="{h}" fill="{[HALDI, SINDOOR, "#3b6ea5", "#3f7d4e"][i]}"/>'
    body += '<rect x="80" y="430" width="1040" height="20" fill="#5a3a1c"/>'
    for i in range(5):
        x = 150 + i * 220
        body += f'<rect x="{x - 70}" y="318" width="140" height="92" rx="6" fill="{NAVY}"/><rect x="{x - 60}" y="328" width="120" height="72" fill="#9fd0f0"/>'
        body += f'<rect x="{x - 8}" y="410" width="16" height="20" fill="#555"/><rect x="{x - 36}" y="424" width="72" height="8" rx="3" fill="#555"/>'
        body += _person(x, 520, 1.15, "#ffffff" if i % 2 else "#dfe7f5", i, back=True)
    return _svg(body)


def sports() -> str:
    body = _grad("#bfe1f2", "#eaf6d8") + _sun(170, 140, 64, 22)
    body += f'<rect y="330" width="{W}" height="345" fill="#6fae58"/>'
    for i in range(6):
        body += f'<rect y="{350 + i * 56}" width="{W}" height="28" fill="#7ab962"/>'
    body += '<path d="M0 640 Q600 470 1200 640" stroke="#ffffff" stroke-width="6" fill="none"/><path d="M0 675 Q600 520 1200 675" stroke="#ffffff" stroke-width="6" fill="none"/>'
    body += '<path d="M820 330 V200 H1080 V330" stroke="#ffffff" stroke-width="10" fill="none"/>'
    for i in range(1, 9):
        body += f'<path d="M{820 + i * 29} 200 V330" stroke="#ffffff" stroke-width="2" opacity=".7"/>'
    for i in range(1, 5):
        body += f'<path d="M820 {200 + i * 26} H1080" stroke="#ffffff" stroke-width="2" opacity=".7"/>'
    body += _tree(80, 340, 0.9) + _tree(700, 338, 0.8, "#356f45") + _bunting(40)
    for i, (x, y) in enumerate([(330, 430), (470, 470), (610, 415), (250, 520), (560, 540)]):
        shirt = SINDOOR if i % 2 else NAVY
        body += _person(x, y, 1.05, shirt, i)
        body += f'<rect x="{x - 14}" y="{y + 60}" width="10" height="44" fill="{SKIN[i % 4]}"/><rect x="{x + 4}" y="{y + 60}" width="10" height="44" fill="{SKIN[i % 4]}"/>'
    body += '<circle cx="700" cy="560" r="20" fill="#ffffff" stroke="#333" stroke-width="3"/><path d="M688 552 l12 -8 l12 8 l-4 14 h-16 z" fill="#333"/>'
    return _svg(body)


def event() -> str:
    body = f'<rect width="{W}" height="{H}" fill="#fbeecb"/>'
    body += f'<rect x="90" y="80" width="1020" height="380" fill="#fff8e3"/>'
    body += f'<path d="M90 80 h150 q20 190 -150 380 z" fill="{MAROON}"/><path d="M1110 80 h-150 q-20 190 150 380 z" fill="{MAROON}"/>'
    body += f'<rect x="60" y="56" width="1080" height="40" fill="{MAROON}"/>'
    for i in range(18):
        body += f'<path d="M{60 + i * 60} 96 q30 44 60 0 z" fill="{HALDI if i % 2 else SINDOOR}"/>'
    body += _sun(600, 250, 92, 26)
    body += f'<rect x="60" y="460" width="1080" height="50" fill="#8a5a2b"/><rect x="60" y="460" width="1080" height="10" fill="#a8733c"/>'
    body += f'<rect x="760" y="350" width="120" height="110" fill="{NAVY}"/><rect x="750" y="338" width="140" height="16" fill="{NAVY}"/><circle cx="820" cy="400" r="22" fill="{HALDI}"/>'
    body += _person(820, 290, 1.25, MAROON, 1)
    body += '<rect x="436" y="330" width="6" height="130" fill="#555"/><rect x="424" y="318" width="30" height="16" rx="8" fill="#333"/>'
    body += _person(380, 372, 1.2, "#ffffff", 3) + _person(300, 372, 1.2, "#dfe7f5", 0) + _person(220, 372, 1.2, "#ffffff", 2)
    for r, (y, s, n) in enumerate([(560, 1.2, 10), (630, 1.45, 8)]):
        gap = W / n
        for i in range(n):
            body += _person(gap * (i + 0.5), y, s, "#ffffff" if (i + r) % 2 else "#dfe7f5", i + r, back=True)
    return _svg(body)


def portrait(i: int, bun: bool = False) -> str:
    backgrounds = [("#fff3cc", "#f7c948"), ("#ffe4d6", "#f2a27f"), ("#e4f0e7", "#a6cdb3"), ("#e5eaf6", "#aebbdd")]
    top, bottom = backgrounds[i % len(backgrounds)]
    ink = MAROON if i % 2 == 0 else NAVY
    body = _grad(top, bottom, 600, 720)
    if bun:
        body += f'<circle cx="352" cy="176" r="54" fill="{ink}"/>'
    body += f'<circle cx="300" cy="292" r="120" fill="{ink}"/>'
    body += f'<path d="M60 720 C60 528 176 438 300 438 C424 438 540 528 540 720 Z" fill="{ink}"/>'
    return _svg(body, 600, 720)


SCENES = {
    "building": building,
    "assembly": assembly,
    "classroom": classroom,
    "lab": lab,
    "library": library,
    "computer": computer_lab,
    "sports": sports,
    "event": event,
}


def write_all(target: Path, portraits: int = 14) -> None:
    target.mkdir(parents=True, exist_ok=True)
    for name, draw in SCENES.items():
        (target / f"{name}.svg").write_text(draw(), encoding="utf-8")
    for i in range(portraits):
        (target / f"person-{i + 1}.svg").write_text(portrait(i, bun=i % 3 == 1), encoding="utf-8")
