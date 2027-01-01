#!/usr/bin/env python3
"""OG images (PNG via headless Chrome screenshot) + printable PDFs (Chrome print-to-pdf).
No PIL/wkhtmltopdf dependency — one renderer for everything."""
import heart_string_art
import json, subprocess, pathlib, html as htmlmod, tempfile, shutil, sys

ROOT = pathlib.Path(__file__).parent
OUT = ROOT / "docs"
DATA = json.loads((ROOT / "apps.json").read_text())
DESCS = json.loads((ROOT / "_asc_descs.json").read_text())
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
esc = lambda s: htmlmod.escape(s)

FONT = ('<link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..600&display=swap" rel="stylesheet">')

def og_html(title, sub, chips):
    chip_divs = "".join(f'<div class="chip" style="background:{c}"></div>' for c in chips)
    return f"""<!doctype html><html><head><meta charset="utf-8">{FONT}<style>
body{{margin:0;width:1200px;height:630px;background:#FBFAF7;font-family:-apple-system,sans-serif;
 display:flex;flex-direction:column;justify-content:space-between;padding:72px 84px;box-sizing:border-box}}
.chips{{display:flex;gap:12px}}
.chip{{width:64px;height:16px;border-radius:8px}}
h1{{font-family:"Newsreader",Georgia,serif;font-weight:500;font-size:74px;line-height:1.08;
 letter-spacing:-.015em;color:#2C282C;margin:0;max-width:15ch}}
.foot{{display:flex;justify-content:space-between;align-items:baseline}}
.wm{{font-family:"Newsreader",Georgia,serif;font-weight:600;font-size:34px;color:#2C282C}}
.wm b{{color:#3E8E8C}}
.sub{{font-size:24px;color:#6E6870}}
</style></head><body>
<div class="chips">{chip_divs}</div>
<h1>{esc(title)}</h1>
<div class="foot"><span class="wm">softgrove<b>.</b></span><span class="sub">{esc(sub)}</span></div>
</body></html>"""

def pdf_html(slug):
    if slug == heart_string_art.SLUG:
        return heart_string_art.pdf_html()
    t = DATA["templates"][slug]; a = DATA["apps"][t["app"]]
    n = len(t["columns"])
    heads = "".join(f'<th style="width:{w}%">{esc(c)}</th>'
                    for c, w in zip(t["columns"], t["col_widths"]))
    pre = t.get("prefill", [])
    ref = t.get("pdf_reference")  # optional compact reference table printed above the log rows
    ref_html = ""
    if ref:
        rh = "".join(f"<th>{esc(c)}</th>" for c in ref["columns"])
        rr = "".join("<tr>" + "".join(f"<td>{esc(c)}</td>" for c in r) + "</tr>" for r in ref["rows"])
        ref_html = (f'<p class="ref-title">{esc(ref["title"])}</p><table class="ref"><thead><tr>{rh}</tr></thead>'
                    f'<tbody>{rr}</tbody></table>')
    blank = t.get("pdf_rows", 19 if not ref else 10) - len(pre)
    rows = "".join("<tr>" + "".join(f'<td class="pre">{esc(c)}</td>' for c in r) + "</tr>" for r in pre)
    rows += "".join("<tr>" + "<td></td>" * n + "</tr>" for _ in range(max(0, blank)))
    title = t["h1"].replace("Free Printable ", "").replace(" (PDF)", "")
    # apps without a live ASC description have no /apps/<key>/ page yet; point at the template page instead
    app_url = f"softgrove.github.io/apps/{t['app']}/" if a["asc"] in DESCS else f"softgrove.github.io/templates/{slug}/"
    return f"""<!doctype html><html><head><meta charset="utf-8">{FONT}<style>
@page{{size:letter;margin:0}}
body{{margin:0;padding:44px 48px;font-family:-apple-system,Helvetica,sans-serif;color:#2C282C}}
.head{{display:flex;justify-content:space-between;align-items:baseline;border-bottom:3px solid {a["accent"]};padding-bottom:10px}}
h1{{font-family:"Newsreader",Georgia,serif;font-weight:500;font-size:26px;margin:0}}
.wm{{font-family:"Newsreader",Georgia,serif;font-size:13px;color:#6E6870}}
.meta{{display:flex;gap:36px;margin:12px 0 16px;font-size:11px;color:#6E6870}}
.meta span b{{color:#2C282C;font-weight:600}}
.meta .line{{display:inline-block;width:130px;border-bottom:1px solid #B9B2A6;transform:translateY(3px)}}
table{{width:100%;border-collapse:collapse;table-layout:fixed}}
th{{font-family:ui-monospace,Menlo,monospace;font-size:8px;text-transform:uppercase;letter-spacing:.05em;
 color:#6E6870;font-weight:500;text-align:left;padding:7px 6px;border-bottom:1.5px solid #2C282C;vertical-align:bottom}}
td{{height:34px;border-bottom:1px solid #D9D3C7}}
td+td,th+th{{border-left:1px solid #EAE5DB}}
td.pre{{font-size:9.5px;padding:4px 6px;color:#2C282C;line-height:1.25}}
td.pre:first-child{{font-weight:600}}
.ref-title{{font-size:11px;font-weight:600;margin:0 0 6px}}
table.ref{{margin-bottom:16px}}
table.ref th{{font-size:7.5px;padding:5px 6px}}
table.ref td{{height:auto;font-size:9px;padding:4px 6px;line-height:1.25;border-bottom:1px solid #EAE5DB}}
table.ref td:first-child{{font-weight:600}}
.foot{{margin-top:14px;display:flex;justify-content:space-between;font-size:9px;color:#6E6870}}
</style></head><body>
<div class="head"><h1>{esc(title)}</h1><span class="wm">softgrove.github.io</span></div>
<div class="meta"><span>{esc(t["pdf_fields"][0])} <span class="line"></span></span><span>{esc(t["pdf_fields"][1])} <span class="line"></span></span></div>
{ref_html}<table><thead><tr>{heads}</tr></thead><tbody>{rows}</tbody></table>
<div class="foot"><span>Free template — print as many as you need.</span>
<span>App version with automatic analysis: {esc(a["name"])} on the App Store · {app_url}</span></div>
</body></html>"""

LOGO_HTML = """<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;width:512px;height:512px;background:#FBFAF7;display:flex;align-items:center;justify-content:center}
.row{display:flex;gap:22px;align-items:flex-end}
.s{border-radius:8px 14px 14px 8px;box-shadow:inset -5px 0 9px rgba(0,0,0,.18)}
</style></head><body><div class="row">
<div class="s" style="width:88px;height:300px;background:#3E8E8C"></div>
<div class="s" style="width:88px;height:266px;background:#7A2E33"></div>
<div class="s" style="width:88px;height:320px;background:#21242A"></div>
</div></body></html>"""

def chrome(args):
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-first-run",
                    "--virtual-time-budget=8000", "--hide-scrollbars"] + args,
                   check=True, capture_output=True, timeout=120)

def main():
    tmp = pathlib.Path(tempfile.mkdtemp())
    og_dir = OUT / "og"; og_dir.mkdir(parents=True, exist_ok=True)
    if len(sys.argv) > 2 and sys.argv[1] == "--templates":
        # Partial run: regenerate only the OG image + PDF of the named templates
        # (a full run re-screenshots every page and touches ~80 binaries for nothing).
        for slug in sys.argv[2:]:
            t = DATA["templates"][slug]
            src = tmp / f"templates-{slug}.html"
            src.write_text(og_html(t["h1"], "Free PDF download", [DATA["apps"][t["app"]]["accent"]]))
            chrome([f"--screenshot={og_dir / ('templates-' + slug + '.png')}", "--window-size=1200,630", f"file://{src}"])
            print("og:", slug)
            src = tmp / f"{slug}-pdf.html"; src.write_text(pdf_html(slug))
            dest = OUT / "templates" / slug / f"{slug}.pdf"
            dest.parent.mkdir(parents=True, exist_ok=True)
            chrome([f"--print-to-pdf={dest}", "--no-pdf-header-footer", f"file://{src}"])
            print("pdf:", slug)
        shutil.rmtree(tmp); return
    jobs = [("home", "Quiet, private logbooks for the things you live with.", "Private iPhone apps",
             ["#3E8E8C", "#7A2E33", "#E87722", "#2E5E54", "#E07A5F", "#2A3354"])]
    for key, a in DATA["apps"].items():
        if a["asc"] not in DESCS: continue  # e.g. Fibrolog: added to apps.json, ASC desc not live yet
        sub = DESCS[a["asc"]]["subtitle"]
        jobs.append((f"apps-{key}", f"{a['name']} — {sub}", "Free on the App Store",
                     [a.get("spine_bg", a["accent"]), a["bg"]]))
    jobs.append(("templates", "Tracker templates, free to print.", "PDF · no sign-up",
                 [DATA["apps"][t["app"]]["accent"] for t in DATA["templates"].values()]))
    tool_jobs = [
        ("tools-cross-stitch-pattern-generator", "Cross stitch pattern generator", None),
        ("tools-string-art-generator", "String art generator with steps", "pinweave"),
        ("tools-reciprocity-calculator", "Film reciprocity failure calculator", "filmrecip"),
        ("tools-kiln-firing-cost-calculator", "Kiln firing cost calculator", "kilncost"),
        ("tools-cut-list-optimizer", "Cut list optimizer", "boardcut"),
        ("tools-fuel-cost-calculator", "Fuel cost calculator", "motorlog"),
        ("tools-houseplant-watering-calculator", "How often to water houseplants", "plantlog"),
        ("tools-sourdough-hydration-calculator", "Sourdough hydration calculator", "banneton"),
        ("tools-reef-dosing-calculator", "Reef dosing calculator", "coralog"),
        ("tools-reading-time-calculator", "Reading time calculator", "readlog"),
        ("tools-varroa-mite-calculator", "Varroa mite calculator", "combwise"),
        ("tools-board-feet-calculator", "Board feet calculator", "boardcut"),
        ("tools-miter-angle-calculator", "Miter angle calculator", "boardcut"),
        ("tools-wood-shelf-sag-calculator", "Wood shelf sag calculator", "boardcut"),
        ("tools-pet-age-calculator", "Pet age calculator", "pawlog"),
        ("tools-dog-cat-calorie-calculator", "Dog & cat calorie calculator", "pawlog"),
        ("tools-whetstone-angle-calculator", "Whetstone angle calculator", "whetlog"),
        ("tools-wallpaper-roll-calculator", "Wallpaper roll calculator", None),
        ("tools-dough-temperature-calculator", "Dough temperature calculator", "banneton"),
        ("tools-bee-syrup-calculator", "Bee syrup calculator", "combwise"),
    ]
    house_accent = DATA["site"]["house_accent"]
    jobs.append(("tools", "Free calculators, in your browser.", "No sign-up · no install",
                 [DATA["apps"][k]["accent"] if k else house_accent for _, _, k in tool_jobs]))
    for name, title, app_key in tool_jobs:
        if app_key:
            ap = DATA["apps"][app_key]
            jobs.append((name, title, "Free web tool", [ap["accent"], ap["bg"]]))
        else:
            jobs.append((name, title, "Free web tool", [house_accent, DATA["site"]["hairline"]]))
    for slug, t in DATA["templates"].items():
        jobs.append((f"templates-{slug}", t["h1"], "Free PDF download",
                     [DATA["apps"][t["app"]]["accent"]]))
    from i18n_skinote import LOCALES
    diaries = {c["path"].strip("/").replace("/", "-"): c for c in LOCALES.values()}
    for name, c in diaries.items():
        jobs.append((name, c["h1"], c["eyebrow"], [DATA["apps"]["skinote"]["accent"]]))
    og_names = set(sys.argv[2:]) if len(sys.argv) > 2 and sys.argv[1] == "--og" else set()
    if og_names:
        known = {name for name, _, _, _ in jobs}
        missing = sorted(og_names - known)
        if missing:
            raise SystemExit("unknown OG job(s): " + ", ".join(missing))
        jobs = [job for job in jobs if job[0] in og_names]
    for name, title, sub, chips in jobs:
        src = tmp / f"{name}.html"
        html = og_html(title, sub, chips)
        if name in diaries:
            html = html.replace(FONT, "").replace("max-width:15ch", "max-width:100%")
        src.write_text(html)
        chrome([f"--screenshot={og_dir / (name + '.png')}", "--window-size=1200,630", f"file://{src}"])
        print("og:", name)
    if og_names:
        shutil.rmtree(tmp)
        return
    logo_src = tmp / "logo.html"; logo_src.write_text(LOGO_HTML)
    chrome([f"--screenshot={OUT / 'logo.png'}", "--window-size=512,512", f"file://{logo_src}"])
    print("logo: 512x512")
    for slug in DATA["templates"]:
        src = tmp / f"{slug}-pdf.html"; src.write_text(pdf_html(slug))
        dest = OUT / "templates" / slug / f"{slug}.pdf"
        dest.parent.mkdir(parents=True, exist_ok=True)
        chrome([f"--print-to-pdf={dest}", "--no-pdf-header-footer", f"file://{src}"])
        print("pdf:", slug)
    shutil.rmtree(tmp)

if __name__ == "__main__":
    main()
