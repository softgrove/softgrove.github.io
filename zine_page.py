"""The eight-page zine folding guide: /tools/how-to-fold-a-zine/. Built by build.py."""
import json, re, shutil
PATH = "/tools/how-to-fold-a-zine/"
STEPS = [
    ("Lay it flat", "Lay the sheet flat, printed side up."),
    ("Fold it long", "Fold the top half back. Crease it, then open it."),
    ("Fold it in half", "Fold the right half back, behind the left."),
    ("Fold to quarters", "Fold the left edge back to the fold. Crease it, then open it."),
    ("Cut the slit", "Cut from the folded edge to the middle crease. Stop there."),
    ("Fold it long again", "Open the sheet, then fold the top half back again."),
    ("Push it open", "Push the two ends together until the slit opens."),
    ("Wrap it round", "Wrap the pages around so the cover is in front."),
    ("Press and read", "Press it flat and turn the page."),
]
FAQS = [
    ("Can I start with a blank sheet?", "Yes. Any rectangular sheet folds the same way. The printed one adds the fold lines, the cut line and the page names."),
    ("What paper works best?", "Ordinary printer paper. Card is hard to press flat once it is folded this many times."),
    ("How big is the finished zine?", "From A4, each page is about 74 × 105 mm. From US Letter, it is 2¾ × 4¼ inches."),
    ("My cover ended up inside. What went wrong?", "Only the last wrap. Open the pages back out to a plus shape and wrap them around the other way, so the cover is on the outside."),
]
FONTS = "https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;1,6..96,400&family=Nunito+Sans:wght@400;600&display=swap"
FONT = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
        f'<link href="{FONTS}" rel="stylesheet" media="print" onload="this.media=\'all\'"><noscript><link href="{FONTS}" rel="stylesheet"></noscript>')
CSS = """
:root{--red:#5A1830;--pink:#F2C9C0;--ink:#15121A;--didot:Didot,"Bodoni Moda","Times New Roman",serif}
body{background:#fff;color:var(--ink);font:17px/1.5 "Avenir Next","Nunito Sans",sans-serif;-webkit-font-smoothing:antialiased}
.zg a{color:var(--red)}.zg h1,.zg h2,.zg .say{font-family:var(--didot);font-weight:400;color:var(--red);letter-spacing:-.022em;text-wrap:balance}
.zg button{font:inherit;color:inherit;background:none;border:0;border-radius:0;padding:0;cursor:pointer}
.zg :focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.zg [hidden]{display:none!important}
.stage{position:relative;height:clamp(620px,100svh,900px);max-width:1440px;margin:0 auto;overflow:hidden}
.stage canvas,.stage .still{position:absolute;right:0;top:56px;width:62%;height:calc(100% - 150px);display:block;touch-action:pan-y}
.stage canvas{cursor:grab}.stage canvas:active{cursor:grabbing}.stage .still{object-fit:contain}
.ready .still,.flat canvas{display:none}
.zbar{position:absolute;z-index:2;left:48px;right:48px;top:22px;display:flex;justify-content:space-between;align-items:center}
.zbar a{display:inline-flex;align-items:center;min-height:44px}.zbar .name{font:400 26px var(--didot);color:var(--ink);text-decoration:none}
.words{position:absolute;z-index:1;left:48px;top:17%;pointer-events:none}.words a{pointer-events:auto}
.words h1{font-size:clamp(56px,7.2vw,100px);line-height:1.02}
.words .lead{margin-top:clamp(28px,7vh,60px);max-width:min(19em,calc(38vw - 56px));font-size:19px}
.words .now{width:min(33vw,480px)}.words .count{font-size:17px}.words .say{margin-top:14px;font-size:clamp(38px,3.9vw,56px);line-height:1.1;text-wrap:pretty}
.zg .solid{display:inline-flex;align-items:center;justify-content:center;min-height:54px;padding:0 26px;margin-top:clamp(24px,6vh,52px);background:var(--red);color:#fff;font-weight:600;text-decoration:none}
.ctl{position:absolute;z-index:2;left:48px;right:48px;bottom:24px;display:grid;grid-template-columns:1fr auto;gap:0 40px;align-items:center}
.ctl .go{display:flex;gap:28px;font:400 26px var(--didot);color:var(--red)}.ctl .go button{min-height:48px;min-width:48px}.ctl [data-next]{min-width:138px;text-align:right}.ctl button:disabled{opacity:.35;cursor:default}
.ctl input{-webkit-appearance:none;appearance:none;width:100%;height:44px;margin:0;padding:0;border:0;background:none;cursor:pointer;min-height:44px}
.ctl input::-webkit-slider-runnable-track{height:2px;background:linear-gradient(90deg,var(--red) var(--p,0),#e4d3d1 var(--p,0))}
.ctl input::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;margin-top:-13px;border-radius:50%;background:var(--pink);border:2px solid var(--red)}
.ctl input::-moz-range-track{height:2px;background:#e4d3d1}.ctl input::-moz-range-progress{height:2px;background:var(--red)}
.ctl input::-moz-range-thumb{width:24px;height:24px;border-radius:50%;background:var(--pink);border:2px solid var(--red)}
.in{max-width:1184px;margin:0 auto;padding-left:24px;padding-right:24px}
.zg h2{font-size:clamp(38px,4.6vw,60px);line-height:1.06}
.steps{padding-top:112px;padding-bottom:120px}
.steps ol{list-style:none;margin:52px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:56px 40px}
.steps button{display:block;width:100%}.steps img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:contain}
.steps li>div{display:grid;grid-template-columns:auto 1fr;gap:0 14px;margin-top:10px;align-items:baseline}
.steps b{font:400 40px/1 var(--didot);color:var(--red);min-width:.7em}.steps strong{font-weight:600}.steps p{grid-column:2;margin-top:2px}
.print{background:var(--pink)}.print .in{display:grid;grid-template-columns:5fr 7fr;gap:64px;align-items:center;padding-top:104px;padding-bottom:104px}
.print p{margin-top:22px;max-width:30em}.sheets{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:end}
.sheets a{display:block;font-weight:600;text-align:center;text-decoration:none}.sheets img{display:block;width:100%;height:auto;background:#fff;box-shadow:0 14px 28px rgb(90 24 48/18%)}
.sheets span{display:flex;align-items:center;justify-content:center;min-height:54px;margin-top:22px;background:var(--red);color:#fff}
.why{padding-top:120px;padding-bottom:120px;display:grid;grid-template-columns:5fr 7fr;gap:64px;align-items:start}
.why p{max-width:32em;font-size:19px}.why dl{grid-column:2;margin:0;border-top:1px solid var(--ink)}
.why dt{font-weight:600;padding-top:22px}.why dd{margin:4px 0 0;padding-bottom:22px;border-bottom:1px solid var(--ink);max-width:none}
.app{background:var(--red);color:#fff}.app .in{display:grid;grid-template-columns:auto 1fr auto;gap:40px;align-items:center;padding-top:80px;padding-bottom:80px}
.app img{width:120px;height:120px;border-radius:27px;display:block}.zg .app h2{color:var(--pink);font-size:clamp(34px,3.6vw,48px)}.app p{margin-top:12px;max-width:34em}
.zg .app .badge-store{color:#fff;background:#000}
body>footer{margin-top:0;border-top:0}body>footer a{display:inline-flex;align-items:center;min-height:44px}
footer .wrap{max-width:1184px;padding-left:24px;padding-right:24px;display:flex;flex-wrap:wrap;gap:4px 28px;align-items:center}footer .wrap>*{margin:0;min-height:44px;min-width:44px;display:inline-flex;align-items:center}
@media(max-width:1000px){.app .in{grid-template-columns:auto 1fr}.app .badge-store{grid-column:2;justify-self:start}.print .in,.why{grid-template-columns:1fr;gap:40px}.why dl{grid-column:1}.steps ol{grid-template-columns:1fr 1fr}}
@media(max-width:760px){
.stage{height:max(700px,100svh);display:flex;flex-direction:column;padding:0 22px 12px}
.zbar{position:static;min-height:48px;padding-top:4px}.zbar .name{font-size:24px}.zbar a:last-child{display:none}
.words{position:static;display:contents}.words .hd,.words .now{order:1;width:auto;min-height:182px;padding-top:4px}.words h1{font-size:clamp(46px,14.6vw,60px)}
.words .say{font-size:clamp(33px,9.2vw,38px);margin-top:4px}
.stage canvas,.stage .still{order:2;position:static;width:calc(100% + 44px);margin:0 -22px;flex:1 1 0;height:0;min-height:0}
.words .lead{order:3;margin:0;max-width:none;font-size:17px}.zg .stage .solid{order:4;margin-top:14px;min-height:52px}
.ctl{order:5;position:static;grid-template-columns:1fr;margin-top:8px}.ctl .go{justify-content:space-between}
.folding .lead{display:none}
.steps{padding-top:72px;padding-bottom:80px}.steps ol{grid-template-columns:1fr;gap:44px;margin-top:32px}
.print .in,.why{padding-top:72px;padding-bottom:76px}.sheets{gap:16px}.sheets span{margin-top:16px}
.app .in{grid-template-columns:1fr;gap:24px;padding-top:64px;padding-bottom:68px}.app .badge-store{grid-column:1}.app img{width:92px;height:92px;border-radius:21px}}
"""

def page(b):
    e = b.esc
    steps = "".join(f'<li><button type="button" data-go="{i}" aria-label="Show step {i+1} in 3D: {e(n)}"><img src="/assets/zine/step-{i+1}.webp" width="640" height="480" alt="" loading="lazy"></button>'
                    f'<div><b>{i+1}</b><strong>{e(n)}</strong><p>{e(t)}</p></div></li>' for i, (n, t) in enumerate(STEPS))
    faq = "".join(f"<dt>{e(q)}</dt><dd>{e(a)}</dd>" for q, a in FAQS)
    sheets = "".join(f'<a href="/assets/zine/eight-page-zine-{k}.pdf"><img src="/assets/zine/sheet-{k}.webp" width="{w}" height="{h}" alt="Eight-page zine sheet with dashed fold lines and one red cut line" loading="lazy"><span>{n} (PDF)</span></a>'
                     for k, n, w, h in (("a4", "A4", 640, 453), ("letter", "US Letter", 640, 495)))
    body = f"""<main class="zg">
<section class="stage" data-zine aria-label="Fold the zine in 3D">
<div class="zbar"><a class="name" href="/">Softgrove</a><a href="#print">Free A4 and Letter sheets</a></div>
<canvas role="img" aria-label="One sheet of paper folding into an eight-page zine"></canvas><img class="still" src="/assets/zine/step-9.webp" width="640" height="480" alt="">
<div class="words"><div class="hd" data-intro><h1>A small book, folded from one sheet</h1></div>
<div class="now" data-now aria-live="polite" hidden><p class="count" data-count></p><p class="say" data-say></p></div>
<p class="lead" data-lead>Fold along with the paper here. Drag it to see behind.</p><a class="solid" href="#print">Print a blank sheet</a></div>
<div class="ctl"><input type="range" min="0" max="9" step="0.01" value="8.32" aria-label="Fold position"><div class="go"><button type="button" data-back>Back a fold</button><button type="button" data-next>Start folding</button></div></div>
<script type="application/json" data-steps>{json.dumps([t for _, t in STEPS])}</script>
</section>
<section class="steps in" id="steps"><h2>How to fold an eight-page zine</h2><ol>{steps}</ol></section>
<section class="print" id="print"><div class="in"><div><h2>Print a sheet and fold it now</h2><p>Print on one side, at 100%. Dashed lines are folds. The red line is the only cut.</p><p>Every page has its name on it, so you can draw or paste straight onto the sheet, then photocopy it.</p></div><div class="sheets">{sheets}</div></div></section>
<section class="why in"><h2>Why are four pages upside down?</h2><p>Pages 1 to 4 sit in the top row, on their heads. The long fold tips that row over the back, and they come out the right way up.</p><dl>{faq}</dl></section>
<section class="app"><div class="in"><img src="/assets/zine/foldzine-icon.webp" width="240" height="240" alt="" loading="lazy"><div><h2>Want photos on the pages?</h2><p>Foldzine for iPhone puts your photos and text on all eight pages, turns the top row over for you and makes the sheet to print. You can print one zine for free. Pro is a one-time purchase that prints every zine you make.</p></div>{b.store_badge("6843214292", "Foldzine", "web_zine_fold")}</div></section>
</main>"""
    url = b.ORIGIN + PATH
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "HowTo", "name": "How to fold an eight-page zine from one sheet of paper", "url": url, "image": b.ORIGIN + "/og/tools-how-to-fold-a-zine.png",
         "supply": [{"@type": "HowToSupply", "name": "One sheet of A4 or US Letter paper"}], "tool": [{"@type": "HowToTool", "name": "Scissors"}],
         "step": [{"@type": "HowToStep", "position": i + 1, "name": n, "text": t, "image": f"{b.ORIGIN}/assets/zine/step-{i+1}.webp"} for i, (n, t) in enumerate(STEPS)]},
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQS]}]}
    head = "".join(f'<script src="/assets/{s}.js" defer></script>' for s in ("zine-fold-core", "zine-fold-view", "zine-guide"))
    html = b.page("How to Fold a Zine: 3D Guide and Free Printable Sheet | Softgrove",
                  "Fold one sheet of paper into an eight-page zine. Turn the paper in 3D, go one fold at a time, and print a free A4 or US Letter sheet with fold and cut lines.",
                  PATH, body, ld, head, "/og/tools-how-to-fold-a-zine.png", font=FONT)
    # This page has its own top bar, and its styles come after the shared ones.
    html, n = re.subn(r'<header class="mast">.*?</header>\n', "", html, count=1, flags=re.S); assert n == 1
    return html.replace("</head>", f"<style>{CSS}</style>\n</head>", 1)

def copy(root, out):
    for f in ("zine_fold_core.js", "zine_fold_view.js", "zine_guide.js"):
        shutil.copyfile(root / f, out / f.replace("_", "-"))
    shutil.copytree(root / "assets" / "zine", out / "zine", dirs_exist_ok=True)
