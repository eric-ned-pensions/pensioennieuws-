#!/usr/bin/env python3
"""Bouwt /kerncijfers/index.html en de pdf uit /kerncijfers/data.json.

Gebruik (vanuit de root van de repository):  python3 tools/kerncijfers.py
Pas alleen data.json aan; draai daarna dit script. Een bedrag dat eindigt op " (v)"
geldt als voorlopig en krijgt op de pagina het label "voorlopig".
Vereist: reportlab (pip install reportlab). Gebruikt het lettertype Carlito als dat
aanwezig is, anders Helvetica.
"""
import html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, "kerncijfers")
DATA = json.load(open(os.path.join(DIR, "data.json"), encoding="utf-8"))
MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"]


def datum_nl(iso):
    j, m, d = iso.split("-")
    return "%d %s %s" % (int(d), MAANDEN[int(m) - 1], j)


def esc(s):
    return html.escape(s, quote=True)


def is_v(c):
    return c.endswith(" (v)")


# ---------------------------------------------------------------- pagina
def cel_html(c):
    if is_v(c):
        return esc(c[:-4]) + '<span class="vl">voorlopig</span>'
    return esc(c)


def tabel_html(t, totaal):
    kop = "".join("<th>%s</th>" % esc(k).replace("Referentieminimumloon", "Referentie&shy;minimumloon") for k in t["kop"])
    groepen = set(t.get("groepen", []))
    rijen = ""
    for i, r in enumerate(t["rijen"]):
        if len(r) == 1 or r[0] in groepen:
            rijen += '<tr class="grp"><td colspan="%d">%s</td></tr>' % (len(t["kop"]), esc(r[0]))
            continue
        cls = ' class="tot"' if totaal and i == len(t["rijen"]) - 1 else ""
        rijen += "<tr%s><td>%s</td>%s</tr>" % (cls, esc(r[0]), "".join('<td class="n">%s</td>' % cel_html(c) for c in r[1:]))
    cap = esc(t["titel"]) + (' <span class="ct">%s</span>' % esc(t["kop_toelichting"]) if t.get("kop_toelichting") else "")
    noot = "".join('<p class="tn">%s</p>' % esc(n) for n in t.get("noot", []))
    return '<div class="tw" id="t-%s"><table><caption>%s</caption><thead><tr>%s</tr></thead><tbody>%s</tbody></table></div>%s' % (t["id"], cap, kop, rijen, noot)


def bouw_pagina():
    d = DATA
    toc = "".join('<a href="#%s">%s</a>' % (s["id"], esc(s["titel"])) for s in d["secties"])
    body = ""
    for s in d["secties"]:
        body += '<h2 id="%s">%s</h2>' % (s["id"], esc(s["titel"]))
        if s.get("intro"):
            body += '<p class="intro">%s</p>' % esc(s["intro"])
        body += "".join(tabel_html(t, t.get("totaalrij")) for t in s["tabellen"])
    bron = '<ul class="src">' + "".join('<li><a href="%s" target="_blank" rel="noopener">%s</a></li>' % (esc(b["url"]), esc(b["tekst"])) for b in d["bronnen"]) + "</ul>"
    wijz = '<ul class="wz">' + "".join("<li>%s: %s</li>" % (datum_nl(w["datum"]), esc(w["tekst"])) for w in reversed(d.get("wijzigingen", []))) + "</ul>"
    css = open(os.path.join(ROOT, "tools", "kerncijfers.css"), encoding="utf-8").read()
    page = """<!DOCTYPE html>
<html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>%(titel)s | Pensioennieuws</title>
<script src="/assets/site.js" defer></script>
<style>
%(css)s
</style></head>
<body>
<div class="wrap">
<div class="head">
<div class="kick">KERNCIJFERS</div>
<div class="h1">%(titel)s</div>
<div class="sub">%(ondertitel)s</div>
<div class="by">Opgesteld door Eric Frans | stand %(stand)s</div>
</div>
<div class="main">
<p class="nav"><a href="/">Archief</a><a href="/zoeken/">Zoeken</a><a href="/agenda/">Agenda</a></p>
<div class="dl"><a class="main" href="/kerncijfers/%(pdf)s" download>Download pdf</a><button type="button" id="share">Delen</button><button type="button" onclick="window.print()">Afdrukken</button></div>
<div class="toc">%(toc)s</div>
%(body)s
<h2 id="bronnen">Bronnen</h2>
%(bron)s
<p class="tn">%(toel)s</p>
<h2 id="wijzigingen">Wijzigingen</h2>
%(wijz)s
<p class="disc">Aan dit overzicht kunnen geen rechten worden ontleend. De primaire bron is leidend. Bedragen met het label "voorlopig" kunnen nog wijzigen.</p>
</div>
<div class="foot"></div>
</div>
<script>
document.getElementById("share").addEventListener("click", function () {
  function go() { if (window.PN) window.PN.share(%(sharetitle)s, location.origin + "/kerncijfers/"); else setTimeout(go, 30); }
  go();
});
</script>
</body></html>
""" % dict(titel=esc(d["titel"]), ondertitel=esc(d["ondertitel"]), stand=datum_nl(d["stand"]), pdf=esc(d["pdf"]), toc=toc, body=body,
           bron=bron, toel=esc(d["toelichting"]), wijz=wijz, css=css, sharetitle=json.dumps(d["titel"]))
    open(os.path.join(DIR, "index.html"), "w", encoding="utf-8").write(page)


# ---------------------------------------------------------------- pdf
def bouw_pdf():
    from reportlab.lib.pagesizes import A4
    from reportlab.platypus import BaseDocTemplate, PageTemplate, Frame, Paragraph, Table, TableStyle, Spacer, PageBreak, KeepTogether
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib import colors
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.lib.fonts import addMapping

    fd = "/usr/share/fonts/truetype/crosextra/"
    if os.path.exists(fd + "Carlito-Regular.ttf"):
        for n, f in [("Carlito", "Regular"), ("Carlito-Bold", "Bold"), ("Carlito-Italic", "Italic"), ("Carlito-BoldItalic", "BoldItalic")]:
            pdfmetrics.registerFont(TTFont(n, fd + "Carlito-%s.ttf" % f))
        addMapping("Carlito", 0, 0, "Carlito"); addMapping("Carlito", 1, 0, "Carlito-Bold")
        addMapping("Carlito", 0, 1, "Carlito-Italic"); addMapping("Carlito", 1, 1, "Carlito-BoldItalic")
        R, B, I = "Carlito", "Carlito-Bold", "Carlito-Italic"
    else:
        R, B, I = "Helvetica", "Helvetica-Bold", "Helvetica-Oblique"

    BLUE = colors.HexColor("#3276B1"); ALT = colors.HexColor("#EAF1F8"); GRID = colors.HexColor("#C5D6E8")
    TXT = colors.HexColor("#222222"); GREY = colors.HexColor("#5F6368")
    ML = 56; W = A4[0] - 2 * ML
    sTitle = ParagraphStyle("t", fontName=B, fontSize=24, leading=28, textColor=BLUE, spaceAfter=2)
    sSub = ParagraphStyle("s", fontName=R, fontSize=10.5, leading=13, textColor=GREY, spaceAfter=8)
    sCell = ParagraphStyle("c", fontName=R, fontSize=10, leading=12, textColor=TXT)
    sCellB = ParagraphStyle("cb", parent=sCell, fontName=B)
    sCellR = ParagraphStyle("cr", parent=sCell, alignment=2)
    sCellRB = ParagraphStyle("crb", parent=sCellR, fontName=B)
    sHead = ParagraphStyle("h", fontName=B, fontSize=10, leading=12, textColor=colors.white)
    sHeadR = ParagraphStyle("hr", parent=sHead, alignment=2)
    sNote = ParagraphStyle("n", fontName=I, fontSize=8.5, leading=10.5, textColor=GREY, spaceBefore=2, spaceAfter=2)
    sSrc = ParagraphStyle("src", fontName=R, fontSize=8.5, leading=11, textColor=GREY)

    def x(s):
        return esc(s)

    def breedtes(t):
        n = len(t["kop"]) - 1
        jaren = all(re.fullmatch(r"\d{4}", k) for k in t["kop"][1:])
        cw = (95 if n <= 2 else 72) if jaren else (72 if n >= 4 else (96 if n == 3 else 100))
        return [W - n * cw] + [cw] * n

    def kopcel(k):
        k = x(k).replace("Referentieminimumloon", "Referentie-<br/>minimumloon").replace(" Anw (*)", "<br/>Anw (*)")
        return k.replace(" vanaf", "<br/>vanaf").replace("Alleenstaand ", "Alleenstaand<br/>")

    def tabel(t):
        kop0 = "<b>%s</b>" % x(t["titel"]) + (' <font name="%s">%s</font>' % (R, x(t["kop_toelichting"])) if t.get("kop_toelichting") else "")
        data = [[Paragraph(kop0, sHead)] + [Paragraph(kopcel(k), sHeadR) for k in t["kop"][1:]]]
        st = [("BACKGROUND", (0, 0), (-1, 0), BLUE), ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
              ("TOPPADDING", (0, 0), (-1, -1), 2.6), ("BOTTOMPADDING", (0, 0), (-1, -1), 2.6),
              ("LEFTPADDING", (0, 0), (-1, -1), 5), ("RIGHTPADDING", (0, 0), (-1, -1), 5),
              ("BOX", (0, 0), (-1, -1), 0.6, GRID), ("LINEBELOW", (0, 1), (-1, -1), 0.4, GRID), ("LINEBEFORE", (1, 1), (-1, -1), 0.4, GRID)]
        groepen = set(t.get("groepen", []))
        for i, r in enumerate(t["rijen"], start=1):
            if len(r) == 1 or r[0] in groepen:
                data.append([Paragraph("<b>%s</b>" % x(r[0]), sCell)] + [""] * (len(t["kop"]) - 1))
                st += [("SPAN", (0, i), (-1, i))]
                continue
            tot = t.get("totaalrij") and i == len(t["rijen"])
            data.append([Paragraph(x(r[0]), sCellB if tot else sCell)] + [Paragraph(x(c), sCellRB if tot else sCellR) for c in r[1:]])
            if i % 2 == 0:
                st.append(("BACKGROUND", (0, i), (-1, i), ALT))
            if tot:
                st.append(("LINEABOVE", (0, i), (-1, i), 1.2, TXT))
        tb = Table(data, colWidths=breedtes(t), repeatRows=1)
        tb.setStyle(TableStyle(st))
        return KeepTogether([tb] + [Paragraph(x(n), sNote) for n in t.get("noot", [])] + [Spacer(1, 7)])

    def voet(c, doc):
        c.saveState(); c.setFont(R, 8.5); c.setFillColor(GREY)
        c.drawString(ML, 24, "Aan dit overzicht met fiscale en sociale cijfers kunnen geen rechten worden ontleend." + (" (v) = voorlopig." if '(v)"' in json.dumps(DATA, ensure_ascii=False) else ""))
        c.drawRightString(A4[0] - ML, 24, "Pagina %d" % doc.page)
        c.restoreState()

    S = []
    for k, s in enumerate(DATA["secties"]):
        if s.get("pdf_kop"):
            if k > 0 and not s.get("pdf_geen_paginabreuk"):
                S.append(PageBreak())
            sub = s.get("pdf_onderkop", "")
            if k == 0:
                sub += ". Stand %s." % datum_nl(DATA["stand"])
            S += [Paragraph(x(s["pdf_kop"]), sTitle), Paragraph(x(sub), sSub)]
        S += [tabel(t) for t in s["tabellen"]]
    S.append(Spacer(1, 6))
    S.append(Paragraph("<b>Bronnen</b>: " + "; ".join(x(b["tekst"]) for b in DATA["bronnen"]) +
                       ". Online overzicht met links naar de bronnen: pensioennieuws.netlify.app/kerncijfers/", sSrc))
    out = os.path.join(DIR, DATA["pdf"])
    doc = BaseDocTemplate(out, pagesize=A4, leftMargin=ML, rightMargin=ML, topMargin=40, bottomMargin=46,
                          title=DATA["titel"], author="Eric Frans", subject=DATA["ondertitel"])
    doc.addPageTemplates([PageTemplate(id="p", frames=[Frame(ML, 46, W, A4[1] - 86, id="f", leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)], onPage=voet)])
    doc.build(S)


if __name__ == "__main__":
    bouw_pagina()
    if "--alleen-pagina" not in sys.argv:
        bouw_pdf()
    print("kerncijfers bijgewerkt")
