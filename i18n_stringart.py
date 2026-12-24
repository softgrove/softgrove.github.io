"""Localized string art generator pages (de, es, fr, ja) for Pinweave. 2026-12-24.

Same converter as /tools/string-art-generator/ (string_art*.js); only the words change.
Google suggestions show the photo-to-pattern need under local names: "fadenbild eigenes bild",
"hilorama con fotos", "tableau fil tendu photo", "ストリングアート 図案".
Called from build.main(): pages(b) where b is the build module (no circular import).
"""
import json
import re

EN_PATH = "/tools/string-art-generator/"

# English fragments of build.string_art_calculator(); every one must be found, so a
# change to the English tool cannot silently leave English words on these pages.
EN = {
    "canvas": "Completed circular string art preview. Pin 1 is marked at the top.",
    "sample": ">Built-in geometric flower example<",
    "photo": '<label for="sa-photo">Photo</label>',
    "photo_hint": "JPEG, PNG, or WebP. The photo stays in this browser.",
    "pins": '<label for="sa-pins">Pins</label>',
    "lines": '<label for="sa-lines">Maximum lines</label>',
    "size": '<label for="sa-size">Board diameter</label>',
    "unit": 'aria-label="Board diameter unit"',
    "palette": '<label for="sa-palette">Board and thread</label>',
    "black": ">Black thread / white board<",
    "white": ">White thread / black board<",
    "ready": ">The built-in example is ready.<",
    "progress": 'aria-label="Conversion progress"',
    "stop": ">Stop conversion<",
    "materials": '<span class="eyebrow">Materials</span>',
    "m_pins": "<dt>Pins</dt>",
    "m_spacing": "<dt>Pin spacing</dt>",
    "m_thread": "<dt>Thread path</dt>",
    "m_allow": "<dt>With 20% allowance</dt>",
    "first50": "<h3>First 50 steps</h3>",
    "shown": '<span id="sa-shown-steps">50</span> shown · <span id="sa-total-steps">900</span> calculated',
    "steps_aria": 'aria-label="First 50 string art steps"',
    "pro": "<strong>Free guide: steps 1–50.</strong> Steps 51 onward and the real-size PDF template are available in Pinweave Pro as a one-time purchase.",
}

LOCALES = {
    "de": {
        "path": "/de/fadenbild-generator/", "og_locale": "de_DE", "name": "Deutsch",
        "ct": "web_string_art_de",
        "title": "Fadenbild-Generator: Vorlage aus eigenem Foto, kostenlos",
        "desc": "Mach aus deinem Foto eine Fadenbild-Vorlage: Vorschau, Materialliste und die ersten 50 nummerierten Schritte. Kostenlos im Browser, ohne Upload und Anmeldung.",
        "eyebrow": "Kostenloses Browser-Tool", "h1": "Fadenbild aus eigenem Foto",
        "lede": "Wähle ein Foto und sieh, wie es als rundes Fadenbild aussieht. Dazu bekommst du Nagelzahl, Fadenlänge und die ersten 50 Schritte. Das Foto bleibt in deinem Browser.",
        "cta_h": "Alle Schritte in Pinweave",
        "cta_body": "In der iPhone-App sind das Umwandeln, alle Vorschauen, die Materialliste und die Schritte 1 bis 50 kostenlos. Pinweave Pro ist ein einmaliger Kauf für alle Schritte ab 51 und die PDF-Schablone in Originalgröße auf A4 oder Letter.",
        "badge": ("Laden im", "Pinweave im App Store laden"),
        "app_link": "Pinweave für iPhone ansehen (Englisch)", "other": "Andere Sprachen",
        "calc": {
            "canvas": "Vorschau des fertigen runden Fadenbilds. Nagel 1 ist oben markiert.",
            "sample": ">Eingebautes Beispiel: geometrische Blume<",
            "photo": "Foto", "photo_hint": "JPEG, PNG oder WebP. Das Foto bleibt in diesem Browser.",
            "pins": "Nägel", "lines": "Höchstzahl der Linien", "size": "Durchmesser des Bretts", "unit": "Einheit für den Durchmesser",
            "palette": "Brett und Faden", "black": "Schwarzer Faden / weißes Brett", "white": "Weißer Faden / schwarzes Brett",
            "ready": "Das Beispiel ist fertig.", "progress": "Fortschritt der Umwandlung", "stop": "Umwandlung anhalten",
            "materials": "Material", "m_pins": "Nägel", "m_spacing": "Nagelabstand", "m_thread": "Fadenlänge", "m_allow": "Mit 20 % Reserve",
            "first50": "Die ersten 50 Schritte", "shown": "{a} angezeigt · {b} berechnet", "steps_aria": "Die ersten 50 Schritte des Fadenbilds",
            "pro": "<strong>Kostenlos: Schritte 1 bis 50.</strong> Alle Schritte ab 51 und die PDF-Schablone in Originalgröße gibt es in Pinweave Pro als einmaligen Kauf.",
        },
        "js": {
            "locale": "de-DE", "pin1": "NAGEL 1", "preparing": "Linien werden vorbereitet …",
            "building": "Vorlage wird berechnet: {c} von höchstens {t} Linien", "done": "Vorlage fertig: {n} Schritte.",
            "hitLimit": "Alle erlaubten Linien wurden verwendet.", "early": "Weitere Linien hätten das Bild nicht mehr verbessert.",
            "calcError": "Die Vorlage konnte nicht berechnet werden.", "stopped": "Umwandlung angehalten.",
            "workerError": "Die Vorlage konnte in diesem Browser nicht berechnet werden. Lade die Seite neu.",
            "heic": "HEIC wird hier nicht unterstützt. Exportiere das Foto als JPEG oder PNG und wähle es noch einmal.",
            "badType": "Dieser Bildtyp wird nicht unterstützt. Wähle eine JPEG-, PNG- oder WebP-Datei.",
            "crop": "{f} (mittiger quadratischer Ausschnitt)",
            "unreadable": "Dieses Bild konnte nicht gelesen werden. Wähle eine gültige JPEG-, PNG- oder WebP-Datei.",
            "stoppedKeep": "Umwandlung angehalten. Die bisherige Vorschau bleibt sichtbar.",
        },
        "sections": [
            ("So machst du aus einem Foto ein Fadenbild", ["Wähle ein Foto. Das Tool nimmt den mittleren quadratischen Ausschnitt, wandelt ihn in Graustufen um und berechnet, in welcher Reihenfolge der Faden von Nagel zu Nagel läuft. Änderst du Nagelzahl, Linien, Durchmesser oder Farben, wird neu gerechnet.", "Knote den Faden an Nagel 1 oben fest und folge der Liste: von der linken Nummer zur rechten Nummer."]),
            ("Wie viele Nägel und Linien?", ["Mehr Nägel zeigen feinere Formen, stehen aber enger. Auf einem Kreis mit 40 cm Durchmesser beträgt der Abstand etwa 10,5 mm bei 120 Nägeln, 5,2 mm bei 240 und 4,2 mm bei 300.", "Die Linienzahl ist eine Obergrenze. Mehr Linien machen dunkle Stellen dichter, brauchen aber mehr Faden und Zeit."]),
            ("Welche Fotos eignen sich?", ["Ein einzelnes, klares Motiv in der Mitte vor ruhigem Hintergrund, mit deutlichen hellen und dunklen Bereichen. Feine Farbunterschiede gehen verloren, weil nur Helligkeit zählt."]),
            ("Wie wird die Fadenlänge berechnet?", ["Das Tool addiert die geraden Strecken zwischen den Nägeln und rechnet sie auf deinen Durchmesser um. Knoten und der Weg um jeden Nagel kommen dazu. Deshalb steht daneben ein Wert mit 20 % Reserve."]),
        ],
        "faq_h": "Fragen",
        "faq": [
            ("Wird mein Foto hochgeladen?", "Nein. Der Browser liest und berechnet das Bild auf deinem Gerät. Die Seite enthält keinen Code, der das Foto an einen Server sendet."),
            ("Wo ist Nagel 1?", "Oben am Kreis. Die Nummern steigen im Uhrzeigersinn."),
            ("Was ist kostenlos?", "Hier siehst du die Vorschau, die Materialliste und die ersten 50 Schritte. In der iPhone-App sind die Schritte 1 bis 50 ebenfalls kostenlos. Ein einmaliger Kauf schaltet alle weiteren Schritte und die PDF-Schablone in Originalgröße frei."),
            ("Kann ich ein HEIC-Foto verwenden?", "In diesem Tool nicht. Exportiere es zuerst als JPEG oder PNG."),
        ],
        "chrome": [(">Free tools</a>", ">Kostenlose Tools</a>"), (">Free templates</a>", ">Vorlagen</a>"), ("an independent app studio.", "ein unabhängiges App-Studio."), (">App Store developer page</a>", ">Entwicklerseite im App Store</a>")],
    },
    "es": {
        "path": "/es/generador-hilorama-con-fotos/", "og_locale": "es_ES", "name": "Español",
        "ct": "web_string_art_es",
        "title": "Hilorama con fotos: generador de string art gratis",
        "desc": "Convierte una foto en un hilorama (string art): vista previa, lista de materiales y los primeros 50 pasos numerados. Gratis en el navegador, sin subir la foto.",
        "eyebrow": "Herramienta gratuita", "h1": "Hilorama con tus fotos",
        "lede": "Elige una foto y mira cómo queda como hilorama circular. También verás cuántos clavos y cuánto hilo necesitas, y los primeros 50 pasos. La foto no sale de tu navegador.",
        "cta_h": "Todos los pasos en Pinweave",
        "cta_body": "En la app para iPhone, convertir fotos, todas las vistas previas, la lista de materiales y los pasos 1 a 50 son gratis. Pinweave Pro es una compra única que desbloquea los pasos a partir del 51 y la plantilla PDF a tamaño real en A4 o Carta.",
        "badge": ("Consíguelo en el", "Consigue Pinweave en el App Store"),
        "app_link": "Ver Pinweave para iPhone (en inglés)", "other": "Otros idiomas",
        "calc": {
            "canvas": "Vista previa del hilorama circular terminado. El clavo 1 está marcado arriba.",
            "sample": ">Ejemplo incluido: flor geométrica<",
            "photo": "Foto", "photo_hint": "JPEG, PNG o WebP. La foto se queda en este navegador.",
            "pins": "Clavos", "lines": "Máximo de líneas", "size": "Diámetro de la tabla", "unit": "Unidad del diámetro",
            "palette": "Tabla e hilo", "black": "Hilo negro / tabla blanca", "white": "Hilo blanco / tabla negra",
            "ready": "El ejemplo está listo.", "progress": "Progreso de la conversión", "stop": "Detener la conversión",
            "materials": "Materiales", "m_pins": "Clavos", "m_spacing": "Separación entre clavos", "m_thread": "Longitud del hilo", "m_allow": "Con un 20 % extra",
            "first50": "Los primeros 50 pasos", "shown": "{a} a la vista · {b} calculados", "steps_aria": "Los primeros 50 pasos del hilorama",
            "pro": "<strong>Gratis: pasos 1 a 50.</strong> Los pasos a partir del 51 y la plantilla PDF a tamaño real están en Pinweave Pro, una compra única.",
        },
        "js": {
            "locale": "es-ES", "pin1": "CLAVO 1", "preparing": "Preparando las líneas…",
            "building": "Calculando el patrón: {c} de un máximo de {t} líneas", "done": "Patrón listo: {n} pasos.",
            "hitLimit": "Se han usado todas las líneas permitidas.", "early": "Añadir más líneas ya no mejoraba el resultado.",
            "calcError": "No se pudo calcular el patrón.", "stopped": "Conversión detenida.",
            "workerError": "No se pudo calcular el patrón en este navegador. Vuelve a cargar la página.",
            "heic": "Aquí no se admite HEIC. Exporta la foto como JPEG o PNG y elígela de nuevo.",
            "badType": "Este tipo de imagen no se admite. Elige un archivo JPEG, PNG o WebP.",
            "crop": "{f} (recorte cuadrado centrado)",
            "unreadable": "No se pudo leer esta imagen. Elige un archivo JPEG, PNG o WebP válido.",
            "stoppedKeep": "Conversión detenida. La vista previa anterior sigue disponible.",
        },
        "sections": [
            ("Cómo hacer un hilorama con una foto", ["Elige una foto. La herramienta toma el recorte cuadrado del centro, lo pasa a escala de grises y calcula en qué orden va el hilo de un clavo a otro. Si cambias los clavos, las líneas, el diámetro o los colores, se calcula de nuevo.", "Ata el hilo al clavo 1, arriba, y sigue la lista: del número de la izquierda al número de la derecha."]),
            ("Cuántos clavos y cuántas líneas usar", ["Con más clavos se ven formas más finas, pero quedan más juntos. En un círculo de 40 cm, la separación es de unos 10,5 mm con 120 clavos, 5,2 mm con 240 y 4,2 mm con 300.", "El número de líneas es un máximo. Con más líneas, las zonas oscuras quedan más densas, pero necesitas más hilo y más tiempo."]),
            ("Qué fotos funcionan mejor", ["Un solo motivo claro en el centro, con un fondo sencillo y zonas claras y oscuras bien marcadas. Las diferencias finas de color se pierden, porque solo cuenta la luminosidad."]),
            ("Cómo se calcula la longitud del hilo", ["La herramienta suma los tramos rectos entre clavos y los ajusta al diámetro de tu tabla. Los nudos y la vuelta alrededor de cada clavo gastan algo más. Por eso también se muestra la longitud con un 20 % extra."]),
        ],
        "faq_h": "Preguntas",
        "faq": [
            ("¿Se sube mi foto?", "No. El navegador lee y convierte la imagen en tu dispositivo. La página no contiene código que envíe la foto a un servidor."),
            ("¿Dónde está el clavo 1?", "En la parte de arriba del círculo. Los números aumentan en sentido horario."),
            ("¿Qué es gratis?", "Aquí ves la vista previa, los materiales y los primeros 50 pasos. En la app para iPhone, los pasos 1 a 50 también son gratis. Una compra única desbloquea el resto de los pasos y la plantilla PDF a tamaño real."),
            ("¿Puedo usar una foto HEIC?", "En esta herramienta no. Expórtala antes como JPEG o PNG."),
        ],
        "chrome": [(">Free tools</a>", ">Herramientas</a>"), (">Free templates</a>", ">Plantillas</a>"), ("an independent app studio.", "un estudio independiente de apps."), (">App Store developer page</a>", ">Página del desarrollador en el App Store</a>")],
    },
    "fr": {
        "path": "/fr/tableau-fil-tendu-photo/", "og_locale": "fr_FR", "name": "Français",
        "ct": "web_string_art_fr",
        "title": "Tableau fil tendu d'après photo : générateur gratuit",
        "desc": "Transformez une photo en patron de tableau fil tendu (string art) : aperçu, matériel et 50 premières étapes numérotées. Gratuit, sans envoi de la photo.",
        "eyebrow": "Outil gratuit en ligne", "h1": "Tableau fil tendu d'après photo",
        "lede": "Choisissez une photo et voyez ce qu'elle donne en tableau fil tendu rond. Vous obtenez aussi le nombre de clous, la longueur de fil et les 50 premières étapes. La photo reste dans votre navigateur.",
        "cta_h": "Toutes les étapes dans Pinweave",
        "cta_body": "Dans l'app iPhone, la conversion, tous les aperçus, la liste de matériel et les étapes 1 à 50 sont gratuits. Pinweave Pro est un achat unique qui débloque les étapes à partir de la 51e et le gabarit PDF en taille réelle, en A4 ou Lettre US.",
        "badge": ("Télécharger dans l'", "Télécharger Pinweave dans l'App Store"),
        "app_link": "Voir Pinweave pour iPhone (en anglais)", "other": "Autres langues",
        "calc": {
            "canvas": "Aperçu du tableau rond terminé. Le clou 1 est indiqué en haut.",
            "sample": ">Exemple intégré : fleur géométrique<",
            "photo": "Photo", "photo_hint": "JPEG, PNG ou WebP. La photo reste dans ce navigateur.",
            "pins": "Clous", "lines": "Nombre maximal de lignes", "size": "Diamètre de la planche", "unit": "Unité du diamètre",
            "palette": "Planche et fil", "black": "Fil noir / planche blanche", "white": "Fil blanc / planche noire",
            "ready": "L'exemple est prêt.", "progress": "Progression de la conversion", "stop": "Arrêter la conversion",
            "materials": "Matériel", "m_pins": "Clous", "m_spacing": "Espacement des clous", "m_thread": "Longueur de fil", "m_allow": "Avec 20 % de marge",
            "first50": "Les 50 premières étapes", "shown": "{a} affichées · {b} calculées", "steps_aria": "Les 50 premières étapes du tableau",
            "pro": "<strong>Gratuit : étapes 1 à 50.</strong> Les étapes à partir de la 51e et le gabarit PDF en taille réelle sont dans Pinweave Pro, un achat unique.",
        },
        "js": {
            "locale": "fr-FR", "pin1": "CLOU 1", "preparing": "Préparation des lignes…",
            "building": "Calcul du patron : {c} lignes sur {t} au maximum", "done": "Patron prêt : {n} étapes.",
            "hitLimit": "Toutes les lignes autorisées ont été utilisées.", "early": "Ajouter des lignes n'améliorait plus le résultat.",
            "calcError": "Le patron n'a pas pu être calculé.", "stopped": "Conversion arrêtée.",
            "workerError": "Le patron n'a pas pu être calculé dans ce navigateur. Rechargez la page.",
            "heic": "Le format HEIC n'est pas pris en charge ici. Exportez la photo en JPEG ou PNG, puis choisissez-la à nouveau.",
            "badType": "Ce type d'image n'est pas pris en charge. Choisissez un fichier JPEG, PNG ou WebP.",
            "crop": "{f} (recadrage carré centré)",
            "unreadable": "Cette image n'a pas pu être lue. Choisissez un fichier JPEG, PNG ou WebP valide.",
            "stoppedKeep": "Conversion arrêtée. L'aperçu précédent reste affiché.",
        },
        "sections": [
            ("Faire un tableau fil tendu à partir d'une photo", ["Choisissez une photo. L'outil prend le carré central, le passe en niveaux de gris et calcule dans quel ordre le fil va d'un clou à l'autre. Si vous changez les clous, les lignes, le diamètre ou les couleurs, le calcul recommence.", "Nouez le fil au clou 1, en haut, puis suivez la liste : du numéro de gauche au numéro de droite."]),
            ("Combien de clous et de lignes ?", ["Avec plus de clous, les formes sont plus fines, mais les clous sont plus serrés. Sur un cercle de 40 cm, l'espacement est d'environ 10,5 mm avec 120 clous, 5,2 mm avec 240 et 4,2 mm avec 300.", "Le nombre de lignes est un maximum. Plus de lignes donnent des zones sombres plus denses, mais demandent plus de fil et de temps."]),
            ("Quelles photos choisir ?", ["Un seul sujet bien net au centre, un fond simple et des zones claires et sombres bien marquées. Les petites différences de couleur disparaissent, car seule la luminosité compte."]),
            ("Comment la longueur de fil est calculée", ["L'outil additionne les segments droits entre les clous et les ramène au diamètre de votre planche. Les nœuds et le tour de chaque clou en demandent un peu plus. La longueur avec 20 % de marge est donc aussi affichée."]),
        ],
        "faq_h": "Questions",
        "faq": [
            ("Ma photo est-elle envoyée ?", "Non. Le navigateur lit et convertit l'image sur votre appareil. La page ne contient aucun code qui envoie la photo à un serveur."),
            ("Où se trouve le clou 1 ?", "En haut du cercle. Les numéros augmentent dans le sens horaire."),
            ("Qu'est-ce qui est gratuit ?", "Ici, vous voyez l'aperçu, le matériel et les 50 premières étapes. Dans l'app iPhone, les étapes 1 à 50 sont aussi gratuites. Un achat unique débloque les étapes suivantes et le gabarit PDF en taille réelle."),
            ("Puis-je utiliser une photo HEIC ?", "Pas dans cet outil. Exportez-la d'abord en JPEG ou PNG."),
        ],
        "chrome": [(">Free tools</a>", ">Outils gratuits</a>"), (">Free templates</a>", ">Modèles</a>"), ("an independent app studio.", "un studio d'apps indépendant."), (">App Store developer page</a>", ">Page du développeur dans l'App Store</a>")],
    },
    "ja": {
        "path": "/ja/string-art-pattern/", "og_locale": "ja_JP", "name": "日本語",
        "ct": "web_string_art_ja",
        "title": "ストリングアートの図案を写真から作る無料ツール（糸かけアート）",
        "desc": "写真を選ぶだけで、ストリングアート（糸かけアート）の図案を作れます。仕上がりの見本、釘の本数、糸の長さ、最初の50手の順番を無料で表示。写真は送信されません。",
        "eyebrow": "ブラウザで使える無料ツール", "h1": "写真からストリングアートの図案を作る",
        "lede": "写真を選ぶと、円形の糸かけアートにした時の見え方を表示します。必要な釘の本数と糸の長さ、最初の50手の順番もわかります。写真はブラウザの外へ送られません。",
        "cta_h": "続きの手順はPinweaveで",
        "cta_body": "iPhoneアプリでは、写真の変換、すべてのプレビュー、材料表、1〜50手目の案内が無料です。買い切りのPinweave Proで、51手目以降のすべてと、A4・レター用紙に印刷できる実寸の型紙PDFが使えます。",
        "badge": ("App Storeから", "App StoreからPinweaveをダウンロード"),
        "app_link": "iPhoneアプリPinweaveを見る（英語）", "other": "ほかの言語",
        "calc": {
            "canvas": "円形の糸かけアートの完成見本。一番上が1番の釘です。",
            "sample": ">内蔵の見本：幾何学模様の花<",
            "photo": "写真", "photo_hint": "JPEG、PNG、WebPに対応。写真はこのブラウザの中だけで使います。",
            "pins": "釘の本数", "lines": "線の上限", "size": "板の直径", "unit": "直径の単位",
            "palette": "板と糸の色", "black": "黒い糸／白い板", "white": "白い糸／黒い板",
            "ready": "見本を表示しています。", "progress": "変換の進み具合", "stop": "変換を止める",
            "materials": "材料", "m_pins": "釘の本数", "m_spacing": "釘の間隔", "m_thread": "糸の長さ", "m_allow": "予備20%込み",
            "first50": "最初の50手", "shown": "{a}手を表示・全{b}手", "steps_aria": "糸をかける順番の最初の50手",
            "pro": "<strong>無料で見られるのは1〜50手目です。</strong>51手目以降と実寸の型紙PDFは、買い切りのPinweave Proで使えます。",
        },
        "js": {
            "locale": "ja-JP", "pin1": "釘1", "preparing": "線の計算を準備しています…",
            "building": "図案を計算中：{c}本（上限{t}本）", "done": "図案ができました：全{n}手。",
            "hitLimit": "上限まで線を使いました。", "early": "これ以上線を足しても写真に近づかないため、ここで終わりました。",
            "calcError": "図案を計算できませんでした。", "stopped": "変換を止めました。",
            "workerError": "このブラウザでは図案を計算できませんでした。ページを再読み込みしてください。",
            "heic": "HEICには対応していません。JPEGかPNGに書き出してから選び直してください。",
            "badType": "この形式の画像には対応していません。JPEG、PNG、WebPのどれかを選んでください。",
            "crop": "{f}（中央を正方形に切り抜き）",
            "unreadable": "画像を読み込めませんでした。JPEG、PNG、WebPのどれかを選んでください。",
            "stoppedKeep": "変換を止めました。直前の見本はそのまま見られます。",
        },
        "sections": [
            ("写真から図案を作る手順", ["写真を選ぶと、中央を正方形に切り抜いて白黒に変え、糸をどの釘からどの釘へかけるかを計算します。釘の本数、線の上限、板の直径、色を変えると計算し直します。", "一番上の釘1に糸を結び、一覧の左の番号から右の番号へ順番に糸をかけていきます。"]),
            ("釘の本数と線の数の決め方", ["釘を増やすと細かい形が出ますが、間隔は狭くなります。直径40cmの円なら、120本で約10.5mm、240本で約5.2mm、300本で約4.2mmです。", "線の数は上限です。増やすと暗い部分が濃くなりますが、糸の量と作業時間も増えます。"]),
            ("向いている写真", ["中央に人や物が1つだけ写っていて、背景がすっきりし、明るい所と暗い所がはっきりした写真が向いています。明るさだけで図案を作るので、細かい色の違いは消えます。"]),
            ("糸の長さの計算", ["釘と釘を結ぶ直線の長さをすべて足し、板の直径に合わせて計算しています。結び目や釘に回す分は含まれないため、予備を20%足した長さも表示します。"]),
        ],
        "faq_h": "よくある質問",
        "faq": [
            ("写真はどこかに送られますか？", "送られません。写真の読み込みと計算は、お使いの端末のブラウザの中で行います。写真をサーバーへ送る処理はこのページに入っていません。"),
            ("1番の釘はどこですか？", "円の一番上です。番号は時計回りに増えます。"),
            ("無料で使える範囲は？", "このページでは、完成の見本、材料、最初の50手を見られます。iPhoneアプリでも1〜50手目は無料です。買い切りの購入で、残りの手順と実寸の型紙PDFが使えます。"),
            ("HEICの写真は使えますか？", "このツールでは使えません。JPEGかPNGに書き出してから選んでください。"),
        ],
        "chrome": [(">Apps</a>", ">アプリ</a>"), (">Free tools</a>", ">無料ツール</a>"), (">Free templates</a>", ">テンプレート</a>"), ("an independent app studio.", "独立系アプリスタジオ"), (">App Store developer page</a>", ">App Storeの開発者ページ</a>")],
    },
}


def hreflang_links(origin):
    links = [("en", EN_PATH)] + [(loc, c["path"]) for loc, c in LOCALES.items()] + [("x-default", EN_PATH)]
    return "".join(f'<link rel="alternate" hreflang="{loc}" href="{origin}{path}">' for loc, path in links)


def language_links(current):
    items = [("en", "English", EN_PATH)] + [(loc, c["name"], c["path"]) for loc, c in LOCALES.items()]
    return " · ".join(f'<a lang="{loc}" hreflang="{loc}" href="{path}">{name}</a>' for loc, name, path in items if loc != current)


def _swap(html, old, new):
    if old not in html:
        raise ValueError(f"English fragment not found: {old!r}")
    return html.replace(old, new)


def _calculator(b, c):
    html, t = b.string_art_calculator(), c["calc"]
    for key, old in EN.items():
        if key == "shown":
            new = t[key].replace("{a}", '<span id="sa-shown-steps">50</span>').replace("{b}", '<span id="sa-total-steps">900</span>')
        elif key in ("canvas", "photo_hint", "sample", "pro"):
            new = t[key]
        elif old.startswith("aria-label="):
            new = f'aria-label="{b.esc(t[key])}"'
        elif old.startswith(">"):
            new = f">{b.esc(t[key])}<"
        else:  # one element: keep its tags, replace its text
            new = re.sub(r">[^<]+<", lambda _: f">{b.esc(t[key])}<", old, count=1)
        html = _swap(html, old, new)
    return html


def pages(b):
    out, a = {}, b.DATA["apps"]["pinweave"]
    for loc, c in LOCALES.items():
        faq_html, faq_ld = b.tool_faq(c["faq"])
        below = "".join(f"\n<section><h2>{b.esc(h)}</h2>" + "".join(f"<p>{b.esc(p)}</p>" for p in ps) + "</section>" for h, ps in c["sections"])
        below += (f'\n<section><h2>{c["faq_h"]}</h2>{faq_html}</section>'
                  f'\n<p class="app-page-link"><a href="/apps/pinweave/">{c["app_link"]}</a></p>'
                  f'\n<p class="fine">{c["other"]}: {language_links(loc)}</p>')
        body = b.tool_shell("pinweave", c["eyebrow"], c["h1"], c["lede"], _calculator(b, c), below, c["ct"], c["cta_h"], c["cta_body"])
        small, aria = c["badge"]
        body = _swap(body, "<small>Download on the</small>", f"<small>{small}</small>")
        body = re.sub(r'aria-label="Download [^"]*"', lambda _: f'aria-label="{b.esc(aria)}"', body)
        ld = b.tool_ld(c["h1"], c["path"], c["desc"], "DesignApplication", faq_ld)
        ld["@graph"][0]["inLanguage"] = loc
        extra = (hreflang_links(b.ORIGIN)
                 + f'<meta property="og:locale" content="{c["og_locale"]}"><meta name="apple-itunes-app" content="app-id={a["id"]}">'
                 + f'<script>window.StringArtText={json.dumps(c["js"], ensure_ascii=False)};</script>'
                 + '<script src="/assets/string-art-core.js" defer></script><script src="/assets/string-art.js" defer></script>')
        if loc == "ja":  # break the heading between phrases, not inside a word
            extra += '<style>.tool-hero h1,.tool-copy h2{word-break:auto-phrase;text-wrap:balance}</style>'
        html = b.page(c["title"], c["desc"], c["path"], body, ld, extra, "/og/tools-string-art-generator.png", lang=loc)
        for old, new in c["chrome"]:
            html = _swap(html, old, new)
        out[c["path"]] = html
    return out
