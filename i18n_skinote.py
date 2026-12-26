"""Weekly Skinote sheets. Only the two weekly sheets are translations of each other."""
from html import escape

from i18n_cutplan_more import CHROME

LOCALES = {
    "de": {
        "path": "/de/neurodermitis-tagebuch-vorlage/",
        "og_locale": "de_DE",
        "title": "Neurodermitis-Tagebuch – kostenlose Vorlage zum Ausdrucken",
        "desc": "Halten Sie Juckreiz, Schlaf und Hautpflege für eine Woche fest. Füllen Sie die Vorlage im Browser aus oder drucken Sie das Neurodermitis-Tagebuch leer aus.",
        "h1": "Neurodermitis-Tagebuch",
        "eyebrow": "Kostenlose Vorlage · 1 Woche · A4",
        "intro": "Füllen Sie für jeden Tag eine Zeile aus. Sie können das Wochenblatt auch leer ausdrucken und von Hand ausfüllen.",
        "privacy": "Ihre Einträge bleiben in diesem Tab. Wenn Sie die Seite neu laden oder verlassen, gehen die Einträge verloren.",
        "noscript": "Zum Ausfüllen im Browser benötigen Sie JavaScript. Ein leeres Blatt können Sie über das Browsermenü drucken.",
        "scale": "(0–10)",
        "day": "Tag {}",
        "columns": ("Datum", "Juckreiz", "Wie war der Schlaf?", "Körperstellen", "Medikamente und Pflege", "Was fiel Ihnen auf?"),
        "visit": "Was möchten Sie beim nächsten Arzttermin besprechen?",
        "print": "Drucken oder als PDF speichern",
        "clear": "Einträge löschen",
        "how": "So führen Sie das Tagebuch",
        "steps": (
            "Tragen Sie das Datum ein und bewerten Sie den Juckreiz. 0 steht für „kein Juckreiz“, 10 für „stärkster vorstellbarer Juckreiz“.",
            "Notieren Sie, wie Sie geschlafen haben, welche Stellen betroffen waren und welche Medikamente oder Pflegeprodukte Sie verwendet haben.",
            "Halten Sie Besonderheiten in Stichworten fest, etwa „nach dem Sport“ oder „nachts zweimal wach“. Unten ist Platz für Fragen zum nächsten Termin.",
        ),
        "faq_h": "Häufige Fragen",
        "faq": (
            ("An welchem Wochentag kann ich anfangen?", "Sie können an jedem Tag beginnen. Schreiben Sie das erste Datum in die oberste Zeile und lassen Sie Tage ohne Eintrag frei."),
            ("Wie drucke ich ein leeres Blatt aus?", "Lassen Sie alle Felder frei und wählen Sie „Drucken oder als PDF speichern“. Wählen Sie im Druckdialog A4 und Hochformat."),
            ("Wie behalte ich meine Einträge?", "Die Seite speichert und versendet Ihre Einträge nicht. Drucken Sie das Blatt vor dem Schließen aus oder wählen Sie im Druckdialog die PDF-Option, falls verfügbar."),
            ("Brauche ich dafür eine App?", "Nein. Sie können die Vorlage direkt im Browser ausfüllen und kostenlos ausdrucken. Sie brauchen kein Konto."),
        ),
        "cta": "Neurodermitis-Tagebuch als App",
        "copy": "Mit Skinote für das iPhone können Sie Juckreiz und betroffene Hautstellen festhalten, Fotos hinzufügen und den Verlauf ansehen. Diese Funktionen sind kostenlos.",
        "badge": ("Laden im", "Skinote im App Store laden"),
    },
    "ja": {
        "path": "/ja/atopy-kiroku-sheet/",
        "og_locale": "ja_JP",
        "title": "アトピー記録シート｜1週間のかゆみと睡眠を記録・印刷",
        "desc": "アトピーのかゆみ、睡眠、部位、使った薬や保湿剤を1週間分まとめて記録。受診時のメモ欄付き。ブラウザで入力してPDF保存でき、空欄のままA4で印刷して手書きでも使えます。",
        "h1": "アトピー記録シート",
        "eyebrow": "無料テンプレート・1週間分・A4縦",
        "intro": "1日ごとにかゆみや睡眠の様子を記録できます。空欄のまま印刷して、手書きでも使えます。",
        "privacy": "入力内容はこのタブにだけ残ります。再読み込みやページの移動で消えます。",
        "noscript": "入力にはJavaScriptが必要です。白紙の記録表はブラウザのメニューから印刷できます。",
        "scale": "（0〜10）",
        "day": "{}日目",
        "columns": ("日付", "かゆみ", "眠れたか", "部位", "使った薬・保湿剤", "気づいたこと"),
        "visit": "受診時に伝えたいこと・聞きたいこと",
        "print": "印刷・PDF保存",
        "clear": "入力を消す",
        "how": "記録の書き方",
        "steps": (
            "日付と、その日のかゆみの強さを書きます。かゆみがなければ0、想像できる最も強いかゆみを10とします。",
            "「ぐっすり眠れた」「夜中に2回起きた」など、睡眠の様子を書きます。気になった部位と使った薬や保湿剤も記録します。",
            "気づいたことは「夕方に汗をかいた」など短く書きます。受診時に伝えたいことや質問は表の下にまとめておけます。",
        ),
        "faq_h": "よくある質問",
        "faq": (
            ("何曜日から始められますか？", "何曜日からでも始められます。最初の欄にその日の日付を書き、記録しなかった日は空欄にしておけます。"),
            ("手書き用の用紙を印刷するには？", "何も入力せずに「印刷・PDF保存」を押し、印刷画面で用紙をA4、向きを縦にします。"),
            ("入力した記録を残すには？", "このページは入力内容を保存・送信しません。ページを離れる前に印刷するか、印刷画面でPDF保存を選べる場合は端末に保存してください。"),
            ("アプリや会員登録は必要ですか？", "どちらも不要です。ブラウザで無料で入力・印刷できます。"),
        ),
        "cta": "アトピーの記録をアプリで続ける",
        "copy": "iPhoneアプリのSkinoteでは、かゆみや気になる部位を記録し、写真を添えて経過を振り返れます。これらの機能は無料です。",
        "badge": ("ダウンロード", "App StoreからSkinoteをダウンロード"),
    },
}


def language_links(current=None):
    return " · ".join(
        f'<a lang="{lang}" hreflang="{lang}" href="{c["path"]}">{c["h1"]}</a>'
        for lang, c in LOCALES.items() if lang != current
    )


def _sheet(c):
    labels = [escape(label) for label in c["columns"]]
    labels[1] += f'<span class="scale">{c["scale"]}</span>'
    headers = "".join(f'<th scope="col">{label}</th>' for label in labels)
    options = '<option value=""></option>' + "".join(f"<option>{i}</option>" for i in range(11))
    rows = []
    for n in range(1, 8):
        day = c["day"].format(n)
        cells = []
        for i, label in enumerate(labels):
            control = (f'<select autocomplete="off">{options}</select>' if i == 1 else
                       '<textarea rows="2" autocomplete="off" spellcheck="false" autocorrect="off"></textarea>')
            cells.append(f'<td><label><span class="day">{day}</span><span>{label}</span>'
                         f'{control}</label><span class="note"></span></td>')
        rows.append(f'<tr>{"".join(cells)}</tr>')
    return f"""
<section id="visit-summary" class="prev">
<h2>{escape(c["h1"])}</h2>
<table>
<thead><tr>{headers}</tr></thead>
<tbody>{''.join(rows)}</tbody>
</table>
<label class="visit">{escape(c["visit"])}
<textarea rows="3" autocomplete="off" spellcheck="false" autocorrect="off"></textarea></label>
<div class="note"></div>
</section>"""


def pages(b):
    out = {}
    app = b.DATA["apps"]["skinote"]
    alternates = "".join(f'<link rel="alternate" hreflang="{lang}" href="{b.ORIGIN}{c["path"]}">'
                         for lang, c in LOCALES.items())
    for lang, c in LOCALES.items():
        faq_html, faq_ld = b.tool_faq(c["faq"])
        steps = "".join(f"<li>{escape(step)}</li>" for step in c["steps"])
        small, aria = c["badge"]
        badge = b.store_badge(app["id"], app["name"], f"site_sk_diary_{lang}")
        badge = badge.replace("Download Skinote on the App Store", aria).replace("Download on the", small)
        body = f"""
<link rel="stylesheet" href="/assets/visit-summary.css">
<link rel="stylesheet" href="/assets/skinote-diary.css">
<main class="wrap">
<div class="tp-hero">
<p class="eyebrow">{c["eyebrow"]}</p>
<h1 class="serif">{c["h1"]}</h1>
<p>{c["intro"]}</p>
<button type="button" class="print" hidden>{c["print"]}</button>
</div>
<noscript>{c["noscript"]}</noscript>
<div id="visit-tool">
<p class="privacy">{c["privacy"]}</p>
{_sheet(c)}
<div class="dl" hidden>
<button type="button" class="print btn">{c["print"]}</button>
<button type="button" id="clear">{c["clear"]}</button>
</div>
</div>
<h2 class="sec serif">{c["how"]}</h2>
<ol class="howto">{steps}</ol>
<h2 class="sec serif">{c["faq_h"]}</h2>
{faq_html}
<div class="app-cta">
<div><h3 class="serif">{c["cta"]}</h3><p>{c["copy"]}</p></div>
{badge}
</div>
<p class="fine">{language_links(lang)}</p>
</main>"""
        ld = {"@context": "https://schema.org", "@graph": [
            {"@type": "HowTo", "name": c["h1"], "inLanguage": lang, "url": b.ORIGIN + c["path"],
             "description": c["desc"], "step": [{"@type": "HowToStep", "text": s} for s in c["steps"]]},
            {**faq_ld, "inLanguage": lang}]}
        head = ('<noscript><style>@media screen{#visit-tool{display:none}}</style></noscript>'
                + alternates + f'<meta property="og:locale" content="{c["og_locale"]}">'
                '<script src="/assets/skinote-diary.js" defer></script>'
                f'<style>.app-cta{{background:{app["bg"]};color:{app["deep"]}}}</style>')
        html = b.page(c["title"], c["desc"], c["path"], body, ld, head, lang=lang, font="")
        for old, new in CHROME[lang]:
            html = html.replace(old, new)
        out[c["path"]] = html
    return out
