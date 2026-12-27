from html import escape

SLUG = "woodworking-cut-list"


def render(template, pdf):
    """Cut list the reader fills in on the page, then prints, saves as CSV or opens in the
    cut list optimizer. Behaviour lives in docs/assets/cut-list-sheet.js."""
    return f"""
<link rel="stylesheet" href="/assets/cut-list-sheet.css">
<div class="tp-hero">
<p class="eyebrow">Free printable cut list</p>
<h1 class="serif">{escape(template["h1"])}</h1>
<p class="lede">{escape(template["answer"])}</p>
<a class="blank" href="{pdf}" download>Download a blank PDF</a>
</div>
<div id="cl-tool" class="prev" hidden>
<div class="cl-top">
<label class="cl-project">Project<input id="cl-project" autocomplete="off" placeholder="e.g. Garage shelf"></label>
<fieldset><legend>Units</legend>
<label><input type="radio" name="cl-unit" value="in" checked> inches</label>
<label><input type="radio" name="cl-unit" value="mm"> mm</label></fieldset>
</div>
<div id="cl-rows"></div>
<button type="button" id="cl-add">+ Add part</button>
<p id="cl-status" role="status"></p>
<div class="dl">
<button type="button" class="btn" id="cl-print">Print or save as PDF</button>
<button type="button" class="btn alt" id="cl-layout">Lay out on sheets</button>
<button type="button" id="cl-csv">Download CSV</button>
<button type="button" id="cl-clear">Clear list</button>
</div>
<p class="cl-note">Sizes can be fractions, like 23 3/4. The list is saved in this browser only.</p>
</div>
<section id="cl-paper" hidden>
<h2 id="cl-title"></h2><p id="cl-meta"></p>
<table><thead><tr><th>Part</th><th>Length</th><th>Width</th><th>Thick.</th><th>Qty</th><th>Grain</th><th>Notes</th><th>Cut</th></tr></thead><tbody></tbody></table>
<p>Finished sizes. Saw kerf is not included. softgrove.github.io</p>
</section>
<noscript>Enable JavaScript to fill in the list here, or use the blank PDF above.</noscript>"""
