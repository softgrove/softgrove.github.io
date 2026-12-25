"""Localized cut-plan calculator pages (pt-BR, es) for Boardcut. 2026-12-09.

Why: 83% of Boardcut installs (11/09-12/06) come from outside the US
(BR 99, ES-language markets ~213 of 810) while every web page is English and the
English head terms rank ~50. These pages run the same Boardcut packer as
/tools/cut-list-optimizer/ with local sheet sizes and copy, and are joined to the
English tool with reciprocal hreflang.

Called from build.main(): pages(b) where b is the build module (no circular import).
Every sheet size below has a source in SOURCES; do not add sizes without one.
"""

EN_PATH = "/tools/cut-list-optimizer/"
LOCALES = {
    "pt-BR": {
        "path": "/pt-br/plano-de-corte-mdf/",
        "name": "Português", "other": "Outros idiomas", "html_lang": "pt-BR", "og_locale": "pt_BR", "num_locale": "pt-BR",
        "ct": "site_cutplan_ptbr",
        "title": "Plano de corte de MDF online grátis — calculadora de chapas",
        "desc": "Plano de corte de MDF grátis: informe a chapa (2750 × 1850 mm), as peças e a espessura do corte da serra e veja o diagrama, as chapas usadas e o aproveitamento.",
        "eyebrow": "Ferramenta gratuita de marcenaria",
        "h1": "Plano de corte de MDF online grátis",
        "lede": "Informe o tamanho da chapa, as peças e a largura do corte da serra em milímetros. A calculadora monta o plano de corte, mostra quantas chapas você vai usar e o aproveitamento de cada uma. Sem limite de peças, sem cadastro, roda no seu navegador.",
        "presets_label": "Chapa",
        "presets": [("2750x1850", "2750 × 1850 mm (MDF)"), ("2440x1220", "2440 × 1220 mm"), ("custom", "Outra medida")],
        "ui": {
            "sheet_l": "Comprimento da chapa (mm)", "sheet_w": "Largura da chapa (mm)",
            "kerf": "Largura de corte da serra (mm)", "rotation": "Rotação",
            "rotation_opt": "Permitir girar a peça 90°", "parts_h": "Peças",
            "add": "+ Adicionar peça", "go": "Gerar plano de corte",
            "hint": "Sem limite de peças · medidas em mm · roda no navegador",
            "yield": "Aproveitamento", "sheets": "Chapas usadas", "parts": "Peças", "area": "Área das peças",
            "name": "Nome", "len": "Comprimento", "wid": "Largura", "qty": "Qtd.", "remove": "Remover peça",
            "sheet_of": "Chapa {i} de {n}", "used": "{p}% usado",
            "part_n": "Peça {n}",
            "err_sheet": "Informe comprimento e largura da chapa maiores que 0.",
            "err_kerf": "Informe uma largura de corte válida.",
            "err_part": "Cada peça precisa de comprimento e largura maiores que 0.",
            "err_fit": "Uma peça não cabe na chapa: {m} Confira as medidas da peça e da chapa.",
            "diagram": "Diagrama de corte da chapa {i}",
            "result_cta": "<strong>Salvar o projeto e exportar PDF ficam no app.</strong> O Boardcut para iPhone guarda este plano como projeto, trava o sentido do veio, desconta o refilo das bordas, numera a sequência de cortes e exporta o plano em PDF (no Boardcut Pro).",
        },
        "demo": [("Lateral", 700, 550, 2), ("Prateleira", 764, 500, 3), ("Fundo", 780, 700, 1)],
        "badge": ("Baixar na", "Baixar o Boardcut na App Store"),
        "cta_h": "Continue o plano no Boardcut",
        "cta_body": "O Boardcut para iPhone usa a mesma lógica de chapa, peças e corte da serra e acrescenta trava do sentido do veio, refilo das bordas, planos alternativos, custo do material e a sequência de cortes numerada. Funciona offline e o app está em português.",
        "below": """
<section><h2>Como fazer o plano de corte</h2><ol class="sources">
<li>Escolha a medida da chapa ou digite outra. Use a área útil, depois de descontar bordas danificadas ou o refilo.</li>
<li>Digite cada peça com o nome, o comprimento, a largura e a quantidade, sempre na medida final.</li>
<li>Informe a largura de corte da serra (a espessura que o disco remove). Não some esse valor às medidas das peças.</li>
<li>Clique em Gerar plano de corte. A calculadora testa 48 combinações de ordem, encaixe e direção de corte e fica com a que usa menos chapas.</li>
<li>Confira a quantidade de peças e as medidas no diagrama antes de cortar.</li>
</ol></section>
<section><h2>Medidas de chapa de MDF</h2><p>A medida de 2750 × 1850 mm aparece nas chapas de MDF cru da base de insumos do Orçamentor (SINAPI) e em anúncios de MDF da Eucatex e da Arauco. Também há chapas de 2440 × 1220 mm. A largura varia entre fabricantes e linhas, então confira a medida com o seu fornecedor e digite em Outra medida quando for diferente.</p></section>
<section><h2>Como ler o resultado</h2><p><strong>Chapas usadas</strong> é o número de chapas que o plano precisa. <strong>Peças</strong> precisa bater com a soma das quantidades da sua lista. <strong>Aproveitamento</strong> é a área das peças dividida pela área de todas as chapas usadas. As sobras reaproveitáveis não entram nessa conta.</p><p>Cada corte é reto, de ponta a ponta, como numa seccionadora ou esquadrejadeira, e entre peças vizinhas fica reservada uma largura de corte. A busca é prática e não prova o mínimo matemático. Use o diagrama para planejar e confira na chapa real.</p></section>
<section><h2>Perguntas frequentes</h2>{faq}</section>
<p class="fine">{languages}</p>""",
        "faq": [
            ("O plano de corte de MDF é grátis?", "Sim. A calculadora é gratuita, não pede cadastro e não tem limite de peças. O cálculo roda no seu navegador."),
            ("Qual largura de corte da serra devo usar?", "Use a largura que o seu disco realmente remove. Faça um corte de teste e meça. O valor inicial de 3 mm é só um ponto de partida."),
            ("Dá para travar o sentido do veio?", "Não nesta ferramenta web: todas as peças podem girar. No Boardcut para iPhone você trava o veio por peça."),
            ("Posso misturar tamanhos de chapa?", "Não. Cada cálculo usa um tamanho de chapa. Rode materiais e espessuras diferentes separadamente."),
        ],
    },
    "es": {
        "path": "/es/optimizador-de-cortes/",
        "name": "Español", "other": "Otros idiomas", "html_lang": "es", "og_locale": "es_ES", "num_locale": "es-ES",
        "ct": "site_cutplan_es",
        "title": "Optimizador de cortes de tableros online gratis — melamina y MDF",
        "desc": "Optimizador de cortes gratis para tableros de melamina, MDF y aglomerado: indica el tablero, las piezas y el ancho de corte y obtén el despiece y los tableros usados.",
        "eyebrow": "Herramienta gratuita de carpintería",
        "h1": "Optimizador de cortes de tableros online gratis",
        "lede": "Indica la medida del tablero, las piezas y el ancho de corte de la sierra en milímetros. El optimizador dibuja el despiece, calcula cuántos tableros necesitas y el aprovechamiento de cada uno. Sin límite de piezas ni registro, funciona en tu navegador.",
        "presets_label": "Tablero",
        "presets": [("2440x1220", "2440 × 1220 mm"), ("2440x2150", "2440 × 2150 mm"), ("2500x1830", "2500 × 1830 mm"), ("custom", "Otra medida")],
        "ui": {
            "sheet_l": "Largo del tablero (mm)", "sheet_w": "Ancho del tablero (mm)",
            "kerf": "Ancho de corte de la sierra (mm)", "rotation": "Rotación",
            "rotation_opt": "Permitir girar la pieza 90°", "parts_h": "Piezas",
            "add": "+ Añadir pieza", "go": "Generar despiece",
            "hint": "Sin límite de piezas · medidas en mm · funciona en el navegador",
            "yield": "Aprovechamiento", "sheets": "Tableros usados", "parts": "Piezas", "area": "Área de piezas",
            "name": "Nombre", "len": "Largo", "wid": "Ancho", "qty": "Cant.", "remove": "Quitar pieza",
            "sheet_of": "Tablero {i} de {n}", "used": "{p}% usado",
            "part_n": "Pieza {n}",
            "err_sheet": "Indica un largo y un ancho del tablero mayores que 0.",
            "err_kerf": "Indica un ancho de corte válido.",
            "err_part": "Cada pieza necesita un largo y un ancho mayores que 0.",
            "err_fit": "Una pieza no cabe en el tablero: {m} Revisa las medidas de la pieza y del tablero.",
            "diagram": "Despiece del tablero {i}",
            "result_cta": "<strong>Guardar el proyecto y exportar a PDF se hace en la app.</strong> Boardcut para iPhone guarda este despiece como proyecto, bloquea la dirección de la veta, descuenta el refilado de los bordes, numera la secuencia de cortes y exporta el plano en PDF (con Boardcut Pro).",
        },
        "demo": [("Lateral", 700, 550, 2), ("Estante", 764, 500, 3), ("Fondo", 780, 700, 1)],
        "badge": ("Descárgalo en el", "Descarga Boardcut en el App Store"),
        "cta_h": "Sigue el despiece en Boardcut",
        "cta_body": "Boardcut para iPhone usa la misma lógica de tablero, piezas y ancho de corte y añade bloqueo de la veta, refilado de bordes, despieces alternativos, costo del material y la secuencia de cortes numerada. Funciona sin conexión y la app está en español.",
        "below": """
<section><h2>Cómo hacer el despiece</h2><ol class="sources">
<li>Elige la medida del tablero o escribe otra. Usa la medida útil, después de descontar bordes dañados o el refilado.</li>
<li>Escribe cada pieza con su nombre, largo, ancho y cantidad, siempre en medida final.</li>
<li>Indica el ancho de corte de la sierra (lo que se lleva el disco). No lo sumes a las medidas de las piezas.</li>
<li>Haz clic en Generar despiece. El optimizador prueba 48 combinaciones de orden, colocación y dirección de corte y se queda con la que usa menos tableros.</li>
<li>Comprueba el número de piezas y las medidas en el dibujo antes de cortar.</li>
</ol></section>
<section><h2>Medidas de tableros de melamina</h2><p>La medida de 2440 × 1220 mm es la de los tableros de melamina que venden Leroy Merlin y Obramat en España y la que figura en la ficha técnica de melamina de Arauco México. En Perú se venden tableros de melamina de 2440 × 2150 mm (Sodimac) y Arauco fabrica la línea Vesto en 2500 × 1830 mm. Cada fabricante tiene sus formatos, así que confirma la medida con tu proveedor y escríbela en Otra medida si no coincide.</p></section>
<section><h2>Cómo leer el resultado</h2><p><strong>Tableros usados</strong> es el número de tableros que necesita el despiece. <strong>Piezas</strong> debe coincidir con la suma de cantidades de tu lista. <strong>Aprovechamiento</strong> es el área de las piezas dividida entre el área de todos los tableros usados. Los sobrantes reutilizables no se cuentan.</p><p>Todos los cortes son rectos y de lado a lado, como en una seccionadora o escuadradora, y entre piezas vecinas se reserva un ancho de corte. La búsqueda es práctica y no demuestra el mínimo matemático. Usa el dibujo para planificar y compruébalo sobre el tablero real.</p></section>
<section><h2>Preguntas frecuentes</h2>{faq}</section>
<p class="fine">{languages}</p>""",
        "faq": [
            ("¿El optimizador de cortes es gratis?", "Sí. Es gratuito, no pide registro y no tiene límite de piezas. El cálculo se hace en tu navegador."),
            ("¿Qué ancho de corte pongo?", "El que realmente se lleva tu disco. Haz un corte de prueba y mídelo. Los 3 mm iniciales son solo un punto de partida."),
            ("¿Puedo bloquear la dirección de la veta?", "No en esta herramienta web: todas las piezas pueden girar. En Boardcut para iPhone puedes bloquear la veta de cada pieza."),
            ("¿Puedo mezclar medidas de tablero?", "No. Cada cálculo usa una sola medida de tablero. Calcula por separado los materiales y grosores distintos."),
        ],
    },
}

import i18n_cutplan_more  # de / fr / ja / it / pl (2026-12-25)
LOCALES.update(i18n_cutplan_more.LOCALES)

SOURCES = {  # checked 2026-12-09 via web search; see work_logs/quota_burn_20261209/burn-webtool.md
    "2750x1850": "orcamentor.com/insumos/chapas-de-mdf (SINAPI), madeiramadeira Eucatex/Arauco 1850x2750",
    "2440x1220": "leroymerlin.es / obramat.es 244x122, tablered.mx.arauco.com arauco-melamina.pdf",
    "2440x2150": "sodimac.com.pe tablero de melamina 18mm 2.10x2.44 listing (2440 x 2150 mm)",
    "2500x1830": "tablered.mx.arauco.com melamina-vesto.pdf 2.50 x 1.83",
}


def hreflang_links(origin):
    links = [f'<link rel="alternate" hreflang="en" href="{origin}{EN_PATH}">']
    links += [f'<link rel="alternate" hreflang="{loc}" href="{origin}{c["path"]}">' for loc, c in LOCALES.items()]
    links.append(f'<link rel="alternate" hreflang="x-default" href="{origin}{EN_PATH}">')
    return "".join(links)


def language_links(current):
    items = [("en", "English", EN_PATH)] + [(loc, c["name"], c["path"]) for loc, c in LOCALES.items()]
    return " · ".join(f'<a lang="{loc}" hreflang="{loc}" href="{path}">{name}</a>' for loc, name, path in items if loc != current)


def _calculator(b, loc, c):
    import json
    a = b.DATA["apps"]["boardcut"]
    u = c["ui"]
    badge = _localize_badge(b.store_badge(a["id"], a["name"], c["ct"] + "_result"), c)
    first = c["presets"][0][0].split("x")
    opts = "".join(f'<option value="{v}">{b.esc(t)}</option>' for v, t in c["presets"])
    cfg = json.dumps({"ui": u, "demo": c["demo"], "num": c["num_locale"]}, ensure_ascii=False).replace("</", "<\\/")
    # long German compound / 10-character Japanese title: keep the h1 inside a 360px screen
    h1_mobile = f'main h1,h1{{font-size:{c["h1_mobile"]}px!important}}\n' if c.get("h1_mobile") else ""
    return f'''
<div class="fields">
<div class="field wide"><label for="preset">{b.esc(c["presets_label"])}</label><select id="preset">{opts}</select></div>
<div class="field"><label for="sheet-l">{b.esc(u["sheet_l"])}</label><input id="sheet-l" type="number" min="1" step="any" inputmode="decimal" value="{first[0]}"></div>
<div class="field"><label for="sheet-w">{b.esc(u["sheet_w"])}</label><input id="sheet-w" type="number" min="1" step="any" inputmode="decimal" value="{first[1]}"></div>
<div class="field"><label for="kerf">{b.esc(u["kerf"])}</label><input id="kerf" type="number" min="0" step="any" inputmode="decimal" value="3"></div>
<div class="field"><span class="label">{b.esc(u["rotation"])}</span><label class="check-opt"><input type="checkbox" id="rotation" checked> {b.esc(u["rotation_opt"])}</label></div>
</div>
<h3 style="margin-top:28px;font-size:15px;font-weight:600">{b.esc(u["parts_h"])}</h3>
<div class="rows" id="part-rows"></div>
<button type="button" class="secondary" id="add-part" style="margin-top:10px">{b.esc(u["add"])}</button>
<div class="actions"><button id="cut-calc" type="button">{b.esc(u["go"])}</button><span class="hint">{b.esc(u["hint"])}</span></div>
<p id="cut-error" class="error" role="alert"></p>
<div id="cut-result" class="result" aria-live="polite" hidden>
<span class="eyebrow">{b.esc(u["yield"])}</span><strong class="big" id="yield-pct">0%</strong>
<dl><div><dt>{b.esc(u["sheets"])}</dt><dd id="sheets-used">0</dd></div><div><dt>{b.esc(u["parts"])}</dt><dd id="parts-placed">0</dd></div><div><dt>{b.esc(u["area"])}</dt><dd id="parts-area">0 m²</dd></div></dl>
<div class="sheet-output" id="sheet-output"></div>
<div class="result-cta"><p>{u["result_cta"]}</p>{badge}</div>
</div>
<style>
.check-opt{{display:inline-flex;align-items:center;gap:6px;font-weight:500;font-size:14px;min-height:46px}}
.check-opt input{{width:18px;height:18px;min-height:0;margin:0}}
.part-row{{display:grid;grid-template-columns:2fr 1fr 1fr 1fr auto;gap:8px;align-items:end}}
.part-row .rlabel{{font-size:11px;color:var(--muted);margin-bottom:3px;display:block}}
.sheet-output figcaption{{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}}
.result-cta{{margin-top:22px;padding-top:18px;border-top:1px solid rgba(44,40,44,.15)}}
.result-cta p{{margin:0 0 14px;max-width:62ch;font-size:15px}}
@media(max-width:640px){{
.part-row{{grid-template-columns:1fr 1fr 1fr;row-gap:8px}}
.part-row>div:first-child{{grid-column:1/-1}}
.part-row>button{{grid-column:1/-1;justify-self:start;padding:4px 10px}}
{h1_mobile}}}
</style>
<script>{b.BOARDCUT_LOGIC_JS}</script>
<script>window.CUTPLAN={cfg};</script>
<script>{CALC_JS}</script>'''


CALC_JS = r'''
(()=>{
"use strict";
// Localized DOM glue for BoardcutCalculator.packSheets (same packer as /tools/cut-list-optimizer/). mm only.
const C=window.CUTPLAN, U=C.ui;
const PALETTE=["#B87333","#3E8E8C","#7A2E33","#2E5E54","#E07A5F","#5B5EA6","#C4572A","#4C6E8C","#8A6D3B","#6B4C7A"];
const $=s=>document.querySelector(s);
const t=(s,o)=>s.replace(/\{(\w+)\}/g,(_,k)=>o[k]);
const partWrap=$("#part-rows");
function escAttr(x){return String(x).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;")}
function esc(x){return String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}
function rowHTML(name,l,w,qty){
 return `<div class="part-row"><div><span class="rlabel">${esc(U.name)}</span><input class="c-name" value="${escAttr(name)}"></div>`+
 `<div><span class="rlabel">${esc(U.len)} (mm)</span><input class="c-l" type="number" min="1" step="any" inputmode="decimal" value="${l}"></div>`+
 `<div><span class="rlabel">${esc(U.wid)} (mm)</span><input class="c-w" type="number" min="1" step="any" inputmode="decimal" value="${w}"></div>`+
 `<div><span class="rlabel">${esc(U.qty)}</span><input class="c-qty" type="number" min="1" step="1" inputmode="numeric" value="${qty}"></div>`+
 `<button type="button" class="danger" aria-label="${escAttr(U.remove)}">&times;</button></div>`;
}
function addPart(name,l,w,qty){const d=document.createElement("div");d.innerHTML=rowHTML(name,l,w,qty);const row=d.firstElementChild;row.querySelector(".danger").addEventListener("click",()=>{if(partWrap.children.length>1)row.remove()});partWrap.append(row)}
C.demo.forEach(p=>addPart(...p));
$("#add-part").addEventListener("click",()=>addPart(t(U.part_n,{n:partWrap.children.length+1}),300,300,1));
$("#preset").addEventListener("change",e=>{const v=e.target.value;if(v==="custom"){$("#sheet-l").focus();return}const [l,w]=v.split("x");$("#sheet-l").value=l;$("#sheet-w").value=w;run()});
const fmt=v=>Number(Number(v).toFixed(1)).toLocaleString(C.num);
function svgFor(sheet,index){
 const maxW=700,maxH=420,scale=Math.min(maxW/sheet.width,maxH/sheet.height);
 const W=sheet.width*scale,H=sheet.height*scale;
 let s=`<svg viewBox="0 0 ${W.toFixed(1)} ${H.toFixed(1)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escAttr(t(U.diagram,{i:index+1}))}">`;
 s+=`<rect x="0" y="0" width="${W.toFixed(1)}" height="${H.toFixed(1)}" fill="#f8f5ef" stroke="#B9B2A6"/>`;
 for(const p of sheet.placements){
  const px=p.x*scale,py=p.y*scale,pw=p.width*scale,ph=p.height*scale;
  const color=PALETTE[Number(p.id.split("-")[0])%PALETTE.length];
  const dims=`${fmt(p.sourceWidth)}×${fmt(p.sourceHeight)}${p.rotated?" ⟳":""}`;
  s+=`<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" fill="${color}" fill-opacity="0.82" stroke="#2C282C" stroke-width="1.5"><title>${esc(p.name)}: ${esc(dims)}</title></rect>`;
  if(pw>46&&ph>20){
   s+=`<text x="${(px+pw/2).toFixed(1)}" y="${(py+ph/2-5).toFixed(1)}" font-size="11" font-family="ui-monospace,monospace" fill="#fff" text-anchor="middle">${esc(p.name)}</text>`;
   s+=`<text x="${(px+pw/2).toFixed(1)}" y="${(py+ph/2+9).toFixed(1)}" font-size="10" font-family="ui-monospace,monospace" fill="#fff" text-anchor="middle">${esc(dims)}</text>`;
  }
 }
 return s+"</svg>";
}
function run(){
 const err=$("#cut-error"); err.textContent=""; $("#cut-result").hidden=true;
 const L=Number($("#sheet-l").value),W=Number($("#sheet-w").value),kerf=Number($("#kerf").value);
 if(!(L>0)||!(W>0)){err.textContent=U.err_sheet;return}
 if(!Number.isFinite(kerf)||kerf<0){err.textContent=U.err_kerf;return}
 const parts=[...partWrap.children].map((row,i)=>({
  name:row.querySelector(".c-name").value.trim()||t(U.part_n,{n:i+1}),
  width:Number(row.querySelector(".c-l").value),height:Number(row.querySelector(".c-w").value),
  quantity:Math.max(1,Math.round(Number(row.querySelector(".c-qty").value)||1))}));
 if(parts.some(p=>!(p.width>0)||!(p.height>0))){err.textContent=U.err_part;return}
 let result;
 try{result=BoardcutCalculator.packSheets({sheetWidth:L,sheetHeight:W,kerf,allowRotation:$("#rotation").checked,parts})}
 catch(e){const m=parts.find(p=>!((p.width<=L&&p.height<=W)||($("#rotation").checked&&p.height<=L&&p.width<=W)));err.textContent=t(U.err_fit,{m:m?`${m.name} (${fmt(m.width)} × ${fmt(m.height)} mm)${C.num==="ja-JP"?"。":"."}`:""});return}
 let partArea=0;for(const sh of result.sheets)for(const p of sh.placements)partArea+=p.sourceWidth*p.sourceHeight;
 $("#yield-pct").textContent=result.yieldPercent.toLocaleString(C.num,{maximumFractionDigits:1,minimumFractionDigits:1})+"%";
 $("#sheets-used").textContent=String(result.sheets.length);
 $("#parts-placed").textContent=String(result.partCount);
 $("#parts-area").textContent=(partArea/1e6).toLocaleString(C.num,{maximumFractionDigits:2,minimumFractionDigits:2})+" m²";
 const out=$("#sheet-output");out.innerHTML="";
 result.sheets.forEach((sh,i)=>{
  const fig=document.createElement("figure");
  const used=sh.placements.reduce((n,p)=>n+p.width*p.height,0);
  fig.innerHTML=`<figcaption><span>${esc(t(U.sheet_of,{i:i+1,n:result.sheets.length}))} — ${fmt(sh.width)}×${fmt(sh.height)} mm</span><span>${esc(t(U.used,{p:(used/(sh.width*sh.height)*100).toFixed(0)}))}</span></figcaption>`+svgFor(sh,i);
  out.append(fig);
 });
 $("#cut-result").hidden=false;
}
$("#cut-calc").addEventListener("click",run);
run();
})();
'''


def _localize_badge(html, c):
    small, aria = c["badge"]
    html = html.replace("<small>Download on the</small>", f"<small>{small}</small>")
    import re
    return re.sub(r'aria-label="Download [^"]*"', f'aria-label="{aria}"', html)


def _localize_chrome(html, loc):
    """Header nav / footer of build.page() are English; swap the visible words."""
    words = {
        "pt-BR": [('>Apps</a>', '>Apps</a>'), ('>Free tools</a>', '>Ferramentas</a>'), ('>Free templates</a>', '>Modelos</a>'),
                  ('an independent app studio.', 'um estúdio independente de apps.'), ('>App Store developer page</a>', '>Página do desenvolvedor na App Store</a>')],
        "es": [('>Free tools</a>', '>Herramientas</a>'), ('>Free templates</a>', '>Plantillas</a>'),
               ('an independent app studio.', 'un estudio independiente de apps.'), ('>App Store developer page</a>', '>Página del desarrollador en el App Store</a>')],
        **i18n_cutplan_more.CHROME,
    }[loc]
    for a, b_ in words:
        html = html.replace(a, b_)
    return html


def pages(b):
    out = {}
    head_alt = hreflang_links(b.ORIGIN)
    for loc, c in LOCALES.items():
        a = b.DATA["apps"]["boardcut"]
        faq_html, faq_ld = b.tool_faq(c["faq"])
        below = c["below"].replace("{faq}", faq_html).replace("{languages}", f'{c["other"]}: {language_links(loc)}')
        body = b.tool_shell("boardcut", c["eyebrow"], c["h1"], c["lede"], _calculator(b, loc, c), below, c["ct"], c["cta_h"], c["cta_body"])
        body = _localize_badge(body, c)
        ld = {"@context": "https://schema.org", "@graph": [
            {"@type": "WebApplication", "name": c["h1"], "inLanguage": c["html_lang"],
             "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any", "browserRequirements": "Requires JavaScript",
             "url": b.ORIGIN + c["path"], "isAccessibleForFree": True,
             "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
             "description": c["desc"], "publisher": {"@type": "Organization", "name": "Softgrove", "url": b.ORIGIN + "/"}},
            faq_ld]}
        extra = head_alt + f'<meta property="og:locale" content="{c["og_locale"]}"><meta name="apple-itunes-app" content="app-id={a["id"]}">'
        html = b.page(c["title"], c["desc"], c["path"], body, ld, extra, "/og/tools-cut-list-optimizer.png", lang=c["html_lang"])
        out[c["path"]] = _localize_chrome(html, loc)
    return out
