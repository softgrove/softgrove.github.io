from html import escape

SLUG = "dermatologist-visit-summary-sheet"
SOURCES = {"eczema-tracker-printable", "eczema-food-trigger-diary", "eczema-itch-diary"}
LINK = "Fill in and print a visit summary"
FIELDS = (
    ("period", "Time period", "e.g. The past three weeks", 1),
    ("symptoms", "Symptoms and changes", "What changed, where and when?", 3),
    ("products", "What I’m using", "Products, medicines and how often you use them", 2),
    ("questions", "Questions for my dermatologist", "What would you like to ask?", 2),
)


def render(template, pdf):
    fields = []
    notes = []
    for key, label, hint, rows in FIELDS:
        fields.append(
            f'<label>{label}<textarea id="{key}" rows="{rows}" placeholder="{hint}" '
            'autocomplete="off" spellcheck="false" autocorrect="off"></textarea></label>'
        )
        notes.append(f'<dt>{label}</dt><dd id="note-{key}"></dd>')
    return f"""
<link rel="stylesheet" href="/assets/visit-summary.css">
<div class="tp-hero">
<p class="eyebrow">Free visit summary</p>
<h1 class="serif">{escape(template["web_heading"])}</h1>
<p>{escape(template["answer"])}</p>
<a href="{pdf}" download>Download a blank sheet</a>
</div>
<div id="visit-tool" hidden>
<div id="visit-editor" class="prev">
<p>Your entries stay in this tab and disappear when you reload or close it.</p>
{''.join(fields)}
</div>
<section id="visit-summary" class="prev" hidden>
<h2 tabindex="-1">Dermatologist visit summary</h2>
<dl>{''.join(notes)}</dl>
<p>A personal record for your visit, not medical advice.</p>
</section>
<div class="dl">
<button type="button" class="btn" id="preview">Preview summary</button>
<button type="button" class="btn" id="print" hidden>Print or save as PDF</button>
<button type="button" id="edit" hidden>Edit entries</button>
<button type="button" id="clear">Clear entries</button>
</div>
</div>
<noscript>Enable JavaScript to fill in the sheet here, or use the blank PDF above.</noscript>"""
