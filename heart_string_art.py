"""Heart string art pattern: geometry, thread order, page intro and the 3-page real-size PDF.

The strings are mirror-symmetric chord families (each pin to the pin k further round) that
stay inside the outline. One Euler walk turns them into a single thread that never has to be
cut, and a last lap round the pins draws the edge. Everything is deterministic."""
from html import escape
import math

SLUG = "heart-string-art-pattern"
PINS = 48
OFFSETS = (17, 20, 23)
WIDTH_MM = 170.0
NOTCH = {0: (0, 1, 1), 1: (1, 0.25, 1), PINS - 1: (-1, 0.25, 1)}


def _curve(t):
    return 16 * math.sin(t) ** 3, 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)


_N = 9600
_FINE = [_curve(2 * math.pi * i / _N) for i in range(_N)]


def _pins():
    """Pin 1 at the notch, clockwise, evenly spaced along the outline (mm, y down)."""
    scale = WIDTH_MM / 32
    total, cum = 0.0, [0.0]
    for i in range(_N):
        a, b = _FINE[i], _FINE[(i + 1) % _N]
        total += math.hypot(b[0] - a[0], b[1] - a[1]); cum.append(total)
    top = max(y for _, y in _FINE)
    out, j = [], 0
    for k in range(PINS):
        want = total * k / PINS
        while cum[j + 1] < want: j += 1
        x, y = _FINE[j]
        out.append((x * scale + WIDTH_MM / 2, (top - y) * scale))
    return out, total * scale / PINS


POINTS, SPACING_MM = _pins()
HEIGHT_MM = max(y for _, y in POINTS)


def _inside(px, py):
    hit = False
    for i in range(0, _N, 10):
        (x1, y1), (x2, y2) = OUTLINE[i // 10], OUTLINE[(i // 10 + 1) % len(OUTLINE)]
        if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1: hit = not hit
    return hit


_top = max(y for _, y in _FINE)
OUTLINE = [(x * WIDTH_MM / 32 + WIDTH_MM / 2, (_top - y) * WIDTH_MM / 32) for x, y in _FINE[::10]]


def _chord_ok(a, b):
    (x1, y1), (x2, y2) = POINTS[a], POINTS[b]
    return all(_inside(x1 + (x2 - x1) * s / 40, y1 + (y2 - y1) * s / 40) for s in range(2, 39))


def chords(offsets=OFFSETS):
    found = set()
    for k in offsets:
        for i in range(PINS):
            j = (i + k) % PINS
            m = tuple(sorted(((-i) % PINS, (-j) % PINS)))
            e = tuple(sorted((i, j)))
            if _chord_ok(*e) and _chord_ok(*m): found |= {e, m}
    return found


def sequence(offsets=OFFSETS):
    """One continuous thread over every chord, from pin 1, then a lap round the edge."""
    edges = sorted(chords(offsets))
    degree = [0] * PINS
    for a, b in edges: degree[a] += 1; degree[b] += 1
    odd = [p for p in range(PINS) if degree[p] % 2]
    # Join odd pins by short moves along the edge, starting where the total is smallest.
    def pairs(shift):
        o = odd[shift:] + odd[:shift]
        return [(o[i], o[i + 1]) for i in range(0, len(o), 2)]
    walk = lambda a, b: [((a + s) % PINS, (a + s + 1) % PINS) for s in range((b - a) % PINS)]
    options = [sum((walk(a, b) for a, b in pairs(s)), []) for s in (0, 1)] if odd else [[]]
    moves = min(options, key=len)
    near = [[] for _ in range(PINS)]
    for n, (a, b) in enumerate(edges + moves): near[a].append((b, n)); near[b].append((a, n))
    used, stack, path = set(), [0], []
    while stack:
        v = stack[-1]
        while near[v] and near[v][-1][1] in used: near[v].pop()
        if near[v]:
            w, n = near[v].pop(); used.add(n); stack.append(w)
        else: path.append(stack.pop())
    assert len(path) == len(edges) + len(moves) + 1 and path[0] == path[-1] == 0, "thread is not one loop"
    return path + [i % PINS for i in range(1, PINS + 1)]


PATH = sequence()
STEPS = len(PATH) - 1
THREAD_M = sum(math.dist(POINTS[a], POINTS[b]) for a, b in zip(PATH, PATH[1:])) / 1000


def svg(strings=True, numbers=True, stroke=0.28, color="#0F3D91", attrs=""):
    pad = 9
    lines = ""
    if strings:
        lines = '<path d="' + "".join(f'{"M" if i == 0 else "L"}{POINTS[p][0]:.2f} {POINTS[p][1]:.2f}' for i, p in enumerate(PATH)) \
                + f'" fill="none" stroke="{color}" stroke-width="{stroke}" stroke-linejoin="round"/>'
    cx, cy = WIDTH_MM / 2, HEIGHT_MM * .45
    marks = ""
    for i, (x, y) in enumerate(POINTS):
        marks += f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{0.8 if strings else 1.1}" fill="#2C282C"/>'
        if numbers:
            (ax, ay), (bx, by) = POINTS[i - 1], POINTS[(i + 1) % PINS]
            nx, ny = by - ay, ax - bx  # outward normal for a clockwise outline, y down
            n = math.hypot(nx, ny) or 1
            # The three pins in the notch are close together: their numbers go inside the outline.
            if i in NOTCH: nx, ny, n = NOTCH[i]
            marks += f'<text x="{x + nx / n * 5:.2f}" y="{y + ny / n * 5 + 1.2:.2f}" font-size="3.5" text-anchor="middle" fill="#2C282C" font-family="Helvetica,Arial,sans-serif">{i + 1}</text>'
    w, h = WIDTH_MM + 2 * pad, HEIGHT_MM + 2 * pad
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {w:.2f} {h:.2f}" {attrs}>{lines}{marks}</svg>'


def _inches(mm): return f"{mm / 25.4:.1f}"


SIZE = f"{WIDTH_MM / 10:.0f} × {HEIGHT_MM / 10:.1f} cm ({_inches(WIDTH_MM)} × {_inches(HEIGHT_MM)} in)"
THREAD_BUY_M = math.ceil(THREAD_M * 1.2)  # wraps round the pins and tails
THREAD_BUY_YD = math.ceil(THREAD_BUY_M / 0.9144)


def _rows(per_row):
    return [PATH[i:i + per_row] for i in range(0, len(PATH), per_row)]


def step_list():
    """The order as text: readable on a phone, and in the page source."""
    items = "".join(f'<li><span>{n * 10 + 1}–{n * 10 + len(r)}</span>{" → ".join(str(p + 1) for p in r)}</li>' for n, r in enumerate(_rows(10)))
    return f'<ol class="ha-steps">{items}</ol>'


def render(t, pdf):
    return f"""
<style>
.ha-pic{{margin-top:30px;background:#fff;border:1px solid var(--line);border-radius:10px;padding:clamp(12px,4vw,32px)}}
.ha-pic svg{{display:block;width:100%;height:auto;max-width:560px;margin:0 auto}}
.ha-pic figcaption{{font-size:13.5px;color:var(--muted);margin-top:14px;text-align:center}}
.ha-facts{{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin-top:26px}}
.ha-facts dt{{font-size:12.5px;color:var(--muted)}}.ha-facts dd{{font-weight:600;font-size:16px;margin:2px 0 0}}
.ha-steps{{list-style:none;padding:0;margin-top:18px;columns:2;column-gap:28px;font-variant-numeric:tabular-nums;font-size:14px;line-height:1.5}}
.ha-steps li{{break-inside:avoid;padding:7px 0;border-bottom:1px solid var(--line)}}
.ha-steps span{{display:block;font-size:12px;color:var(--muted)}}
@media(max-width:640px){{.ha-facts{{grid-template-columns:repeat(2,minmax(0,1fr))}}.ha-steps{{columns:1;font-size:15px}}}}
</style>
<div class="tp-hero">
<p class="eyebrow">Free pattern · PDF · Letter and A4</p>
<h1 class="serif">{escape(t["h1"])}</h1>
<div class="answer">{escape(t["answer"])}</div>
<div class="dl"><a class="btn" href="{pdf}" download>Download the PDF — free</a>
<span class="meta">3 pages. No sign-up, no email.</span></div>
</div>
<figure class="ha-pic">{svg(numbers=False, attrs='role="img" aria-label="Heart string art made from one continuous thread around 48 nails"')}
<figcaption>What the finished thread looks like: one thread, {STEPS} moves, drawn to scale.</figcaption></figure>
<dl class="ha-facts"><div><dt>Finished size</dt><dd>{SIZE}</dd></div><div><dt>Nails</dt><dd>{PINS}, about {SPACING_MM / 10:.1f} cm apart</dd></div>
<div><dt>Thread to buy</dt><dd>{THREAD_BUY_M} m ({THREAD_BUY_YD} yd)</dd></div><div><dt>Board</dt><dd>20 × 20 cm (8 × 8 in) or larger</dd></div></dl>
<h2 class="sec serif">The pattern, number by number</h2>
<p>Start at nail 1 and follow the numbers. The last {PINS} moves go once round the edge to sharpen the outline.</p>
{step_list()}"""


def pdf_html():
    css = """@page{size:letter;margin:12mm}*{box-sizing:border-box}body{margin:0;font-family:Helvetica,Arial,sans-serif;color:#2C282C}
section{break-after:page}section:last-child{break-after:auto}h1{font-size:19pt;margin:0 0 2mm}p,li{font-size:10.5pt;line-height:1.45;margin:0 0 2mm}
.tpl{display:block;margin:4mm auto 0}.bar{width:50mm;border:solid #2C282C;border-width:0 .4mm .4mm;height:3mm;margin:3mm 0 1mm}
table{border-collapse:collapse;width:100%;margin-top:3mm}td{border:.2mm solid #cfc8bb;text-align:center;font-size:12.5pt;padding:1.55mm 0;font-variant-numeric:tabular-nums}
td.n{font-size:8pt;color:#6E6870;border:0;text-align:right;padding-right:2mm;width:15mm}.two{display:flex;gap:8mm;align-items:center}.foot{font-size:8.5pt;color:#6E6870;margin-top:4mm}"""
    pad = 9
    w, h = WIDTH_MM + 2 * pad, HEIGHT_MM + 2 * pad
    rows = "".join(f'<tr><td class="n">{n * 12 + 1}</td>' + "".join(f"<td>{p + 1}</td>" for p in r) + "</tr>" for n, r in enumerate(_rows(12)))
    foot = '<p class="foot">Free pattern from softgrove.github.io. To turn a photo into string art, see Pinweave for iPhone on the App Store.</p>'
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Heart string art pattern</title><style>{css}</style></head><body>
<section><h1>Heart string art: nail template</h1>
<p>Print at 100% (“Actual size”), not “Fit to page”. Tape the sheet to the board and drive a nail through each dot.</p>
{svg(strings=False, attrs=f'class="tpl" style="width:{w}mm;height:{h:.2f}mm"')}
<div class="bar"></div><p>This bar should measure 5 cm. If it does not, check the print scale.</p>{foot}</section>
<section><h1>Heart string art: thread order</h1>
<p>Tie the thread to nail 1, then read each row from left to right. The grey number counts the moves. Tick off rows as you go.</p>
<table>{rows}</table>{foot}</section>
<section><h1>Heart string art: what you need and how it looks</h1>
<ul><li>Board at least 20 × 20 cm (8 × 8 in), thick enough that the nails do not come through</li><li>{PINS} small nails with heads, all the same length</li>
<li>About {THREAD_BUY_M} m ({THREAD_BUY_YD} yd) of embroidery or crochet thread</li><li>Hammer, tape, scissors, and pliers to hold the nails</li></ul>
{svg(strings=True, attrs='class="tpl" style="width:165mm"')}
{foot}</section></body></html>"""
