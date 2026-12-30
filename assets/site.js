/* Pensioennieuws: gedeelde functies voor edities, zoeken, agenda en bewaarde items.
   De edities blijven zonder JavaScript volledig leesbaar; dit script voegt
   inklapbare rubrieken, labels, delen, bewaren, een zoekbalk en navigatie toe. */
(function () {
  "use strict";

  var C = { navy: "#0C2340", gold: "#E3A82B", ivory: "#FBFAF6", text: "#3A4A63", label: "#B67E12", link: "#2F6DA6", muted: "#6B7A90", line: "#E4DED0" };

  function slug(s) {
    return (s || "").toString().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/&amp;/g, "en").replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "").slice(0, 80);
  }
  function norm(s) { return (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function esc(s) { return (s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* Labels: expliciet via data-labels op het item, anders automatisch op trefwoorden.
     min = minimaal aantal treffers in de samenvatting als het woord niet in de titel staat. */
  var LABELS = [
    { name: "Fiscaal", re: /fiscal|wet lb|wet ib|belasting|box 3|aftoppingsgrens|loonheffing|revisierente|lijfrente|centraal aanspreekpunt/g, min: 1 },
    { name: "DGA's", re: /\bdga|eigen beheer|directeur-grootaandeelhouder/g, min: 1 },
    { name: "Werkgevers", re: /werkgever/g, min: 2 },
    { name: "Verzekerde regelingen", re: /verzekeraar|verzekerde regeling|\bppi|premiepensioeninstelling|levensverzeker/g, min: 1 },
    { name: "Bpf", re: /bedrijfstakpensioenfonds|verplichtstelling|\bbpf|vrijstellingsbesluit|werkingssfeer|verplichte deelneming/g, min: 1 },
    { name: "Wtp-transitie", re: /invaren|invaar|transitie|\bwtp\b|wet toekomst pensioenen/g, min: 2 },
    { name: "Nabestaanden", re: /nabestaanden|partnerpensioen|wezenpensioen|\banw\b/g, min: 1 },
    { name: "Arbeidsongeschiktheid", re: /arbeidsongeschik|\bwia\b|\bwga\b|premievrije|premievrijstelling/g, min: 1 },
    { name: "Zelfstandigen", re: /zelfstandig|\bzzp/g, min: 1 },
    { name: "AOW", re: /\baow\b/g, min: 2 }
  ];
  function labelsFor(title, text, explicit) {
    if (explicit) return explicit.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var t = norm(title), b = norm(text), out = [];
    LABELS.forEach(function (l) {
      l.re.lastIndex = 0;
      var inTitle = l.re.test(t);
      l.re.lastIndex = 0;
      var m = b.match(l.re);
      if (inTitle || (m && m.length >= l.min)) out.push(l.name);
    });
    return out.slice(0, 4);
  }

  function isItem(p) {
    if (!p || p.tagName !== "P") return false;
    var first = p.firstElementChild;
    return !!first && first.tagName === "B" && p.firstChild === first;
  }

  /* Leest een editie (document) uit in rubrieken en items. Wordt ook door de zoekpagina gebruikt. */
  function parseEdition(doc) {
    var rubrics = [];
    var h2s = doc.querySelectorAll("h2");
    var used = {};
    for (var i = 0; i < h2s.length; i++) {
      var h = h2s[i];
      var r = { title: h.textContent.trim(), h2: h, nodes: [], items: [], notes: [] };
      var n = h.nextSibling;
      while (n && !(n.nodeType === 1 && n.tagName === "H2")) {
        r.nodes.push(n);
        if (n.nodeType === 1) {
          if (isItem(n)) {
            var title = n.firstElementChild.textContent.trim();
            var id = slug(title) || "item";
            if (used[id]) { used[id] += 1; id = id + "-" + used[id]; } else { used[id] = 1; }
            var meta = n.querySelector("span");
            var links = [];
            var as = n.querySelectorAll("a");
            for (var k = 0; k < as.length; k++) links.push({ text: as[k].textContent.trim(), href: as[k].getAttribute("href") });
            var clone = n.cloneNode(true);
            var rm = clone.querySelectorAll("b, span, a");
            for (var q = 0; q < rm.length; q++) rm[q].parentNode.removeChild(rm[q]);
            var body = clone.textContent.replace(/\s*\|\s*/g, " ").replace(/\s+/g, " ").trim();
            r.items.push({ el: n, id: id, title: title, meta: meta ? meta.textContent.trim() : "", text: body, links: links,
              labels: labelsFor(title, body, n.getAttribute("data-labels")) });
          } else if (n.tagName === "P") {
            r.notes.push(n);
          }
        }
        n = n.nextSibling;
      }
      rubrics.push(r);
    }
    return rubrics;
  }

  /* Bewaren: alleen in deze browser op dit apparaat */
  var KEY = "pn-bewaard";
  function savedList() { try { return JSON.parse(localStorage.getItem(KEY) || "[]") || []; } catch (e) { return []; } }
  function savedWrite(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }
  function isSaved(url, id) { return savedList().some(function (x) { return x.url === url && x.id === id; }); }
  function toggleSaved(entry) {
    var list = savedList(), i = -1;
    list.forEach(function (x, k) { if (x.url === entry.url && x.id === entry.id) i = k; });
    if (i >= 0) list.splice(i, 1); else { entry.saved = new Date().toISOString(); list.unshift(entry); }
    var ok = savedWrite(list);
    if (!ok) toast("Bewaren werkt niet in deze browser (opslag geblokkeerd)");
    return i < 0 && ok;
  }

  function toast(msg) {
    var t = document.createElement("div");
    t.className = "pn-toast";
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add("pn-toast-out"); }, 1800);
    setTimeout(function () { t.remove(); }, 2400);
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? res() : rej(); } catch (e) { rej(e); }
      ta.remove();
    });
  }

  /* Delen: deelmenu van het toestel als dat er is, anders link kopiëren */
  function share(title, url) {
    if (navigator.share) {
      navigator.share({ title: title, text: title + " (Pensioennieuws)", url: url }).catch(function () {});
      return;
    }
    copy(url).then(function () { toast("Link gekopieerd"); }, function () { window.prompt("Kopieer de link", url); });
  }
  function mailHref(title, url) {
    return "mailto:?subject=" + encodeURIComponent("Pensioennieuws: " + title) + "&body=" + encodeURIComponent(title + "\n\n" + url);
  }

  /* Mail: keuzemenu, omdat mailto zonder ingesteld mailprogramma (webmail) niets doet */
  var mailPop = null;
  function closeMail() { if (mailPop) { mailPop.remove(); mailPop = null; } }
  function mailMenu(anchor, href) {
    closeMail();
    var q = href.slice(href.indexOf("?") + 1), subject = "", body = "";
    q.split("&").forEach(function (kv) {
      var i = kv.indexOf("="), k = kv.slice(0, i), v = decodeURIComponent(kv.slice(i + 1));
      if (k === "subject") subject = v; else if (k === "body") body = v;
    });
    var es = encodeURIComponent(subject), eb = encodeURIComponent(body);
    var opts = [
      ["Mailprogramma op dit apparaat", href, false],
      ["Gmail", "https://mail.google.com/mail/?view=cm&fs=1&su=" + es + "&body=" + eb, true],
      ["Outlook.com", "https://outlook.live.com/mail/0/deeplink/compose?subject=" + es + "&body=" + eb, true]
    ];
    var d = document.createElement("div");
    d.className = "pn-mailpop";
    d.setAttribute("role", "menu");
    d.innerHTML = opts.map(function (o) {
      return '<a role="menuitem" href="' + esc(o[1]) + '"' + (o[2] ? ' target="_blank" rel="noopener"' : "") + ">" + esc(o[0]) + "</a>";
    }).join("") + '<button type="button" role="menuitem">Kopieer tekst voor een mail</button>';
    d.querySelector("button").addEventListener("click", function () {
      copy(subject + "\n\n" + body).then(function () { toast("Tekst gekopieerd, plak hem in je mail"); },
        function () { window.prompt("Kopieer de tekst", subject + " " + body.replace(/\n+/g, " ")); });
      closeMail();
    });
    d.addEventListener("click", function (e) { if (e.target.tagName === "A") setTimeout(closeMail, 0); });
    document.body.appendChild(d);
    var r = anchor.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight;
    var left = Math.max(8, Math.min(r.left + window.scrollX, window.scrollX + document.documentElement.clientWidth - w - 8));
    var top = r.bottom + window.scrollY + 4;
    if (r.bottom + h + 80 > window.innerHeight && r.top - h - 4 > 0) top = r.top + window.scrollY - h - 4;
    d.style.left = left + "px"; d.style.top = top + "px";
    mailPop = d;
    var first = d.querySelector("a"); if (first) first.focus();
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="mailto:?"]') : null;
    if (a && !(mailPop && mailPop.contains(a))) { e.preventDefault(); mailMenu(a, a.getAttribute("href")); return; }
    if (mailPop && !mailPop.contains(e.target)) closeMail();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMail(); });
  window.addEventListener("resize", closeMail);

  function actionsHtml(title, url, id) {
    var saved = isSaved(url.split("#")[0].replace(location.origin, ""), id);
    return '<span class="pn-acts">' +
      '<button type="button" class="pn-act" data-act="share">' + (navigator.share ? "Delen" : "Kopieer link") + "</button>" +
      '<a class="pn-act" data-act="mail" href="' + esc(mailHref(title, url)) + '">Mail</a>' +
      '<button type="button" class="pn-act' + (saved ? " pn-on" : "") + '" data-act="save">' + (saved ? "Bewaard" : "Bewaren") + "</button></span>";
  }

  function chipsHtml(labels) {
    if (!labels || !labels.length) return "";
    return '<span class="pn-chips">' + labels.map(function (l) {
      return '<a class="pn-chip" href="/zoeken/?l=' + encodeURIComponent(l) + '">' + esc(l) + "</a>";
    }).join("") + "</span>";
  }

  function css() {
    var s = document.createElement("style");
    s.textContent = [
      "body{padding-bottom:64px;}",
      ".pn-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0 4px 0;}",
      ".pn-bar form{flex:1 1 220px;display:flex;}",
      ".pn-bar input{flex:1;min-width:0;padding:8px 10px;border:1px solid #CFC7B4;border-radius:6px 0 0 6px;font-size:14px;font-family:inherit;color:" + C.text + ";background:#fff;}",
      ".pn-bar button,.pn-btn{padding:8px 12px;border:1px solid " + C.navy + ";background:" + C.navy + ";color:#fff;font-size:13px;font-family:inherit;cursor:pointer;}",
      ".pn-bar form button{border-radius:0 6px 6px 0;}",
      ".pn-btn{border-radius:6px;background:#fff;color:" + C.navy + ";}",
      ".pn-nav{font-size:13px;margin:6px 0 0 0;}",
      ".pn-nav a{color:" + C.link + ";margin-right:14px;}",
      ".pn-rub{cursor:pointer;display:flex;justify-content:space-between;align-items:baseline;gap:10px;user-select:none;}",
      ".pn-rub:before{content:'\\25BE';color:" + C.gold + ";font-size:14px;margin-right:6px;}",
      ".pn-rub.pn-closed:before{content:'\\25B8';}",
      ".pn-rub .pn-count{font-size:12px;font-weight:normal;color:" + C.label + ";white-space:nowrap;}",
      ".pn-rub .pn-t{flex:1;}",
      ".pn-item{border-left:3px solid " + C.line + ";padding:2px 0 2px 10px;margin:10px 0;}",
      ".pn-item.pn-open{border-left-color:" + C.gold + ";}",
      ".pn-item > b{cursor:pointer;}",
      ".pn-item > b:hover{text-decoration:underline;}",
      ".pn-more{display:none;}",
      ".pn-item.pn-open .pn-more{display:inline;}",
      ".pn-toggle{font-size:12px;color:" + C.link + ";cursor:pointer;margin-left:4px;white-space:nowrap;}",
      ".pn-chips{display:block;margin:3px 0 1px 0;}",
      ".pn-chip{display:inline-block;font-size:11px;line-height:1.4;padding:1px 7px;margin:0 4px 3px 0;border:1px solid #D9CFB8;border-radius:999px;color:" + C.navy + ";background:#F4EFE3;text-decoration:none;}",
      ".pn-chip:hover{border-color:" + C.gold + ";}",
      ".pn-acts{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px 0;}",
      ".pn-act{font-size:12px;font-family:inherit;padding:5px 10px;border:1px solid " + C.navy + ";border-radius:6px;background:#fff;color:" + C.navy + ";cursor:pointer;text-decoration:none;line-height:1.3;}",
      ".pn-act.pn-on{background:" + C.gold + ";border-color:" + C.gold + ";}",
      ".pn-notes{font-size:12px;color:" + C.muted + ";}",
      ".pn-notes-t{font-size:12px;color:" + C.link + ";cursor:pointer;margin:6px 0;display:inline-block;}",
      ".pn-disc{font-size:12px;color:" + C.muted + ";border-top:1px solid " + C.line + ";padding-top:8px;margin-top:18px;}",
      ".pn-hidden{display:none !important;}",
      ".pn-rc{display:none !important;}",
      ".pn-flash{animation:pnflash 2s ease-out;}",
      "@keyframes pnflash{0%{background:#F6E7C4;}100%{background:transparent;}}",
      ".pn-tabs{position:fixed;left:0;right:0;bottom:0;z-index:50;background:#fff;border-top:1px solid " + C.line + ";box-shadow:0 -2px 8px rgba(12,35,64,.06);}",
      ".pn-tabs nav{max-width:720px;margin:0 auto;display:flex;}",
      ".pn-tabs a{flex:1;min-width:0;text-align:center;padding:8px 1px 9px 1px;font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:" + C.muted + ";text-decoration:none;font-family:Arial,Helvetica,sans-serif;}",
      ".pn-tabs a svg{display:block;margin:0 auto 2px auto;width:20px;height:20px;}",
      ".pn-tabs a.pn-cur{color:" + C.navy + ";font-weight:bold;}",
      ".pn-tabs a.pn-cur svg{stroke:" + C.gold + ";}",
      ".pn-toast{position:fixed;left:50%;bottom:78px;transform:translateX(-50%);background:" + C.navy + ";color:#fff;padding:8px 14px;border-radius:6px;font-size:13px;z-index:60;font-family:Arial,Helvetica,sans-serif;transition:opacity .5s;}",
      ".pn-toast-out{opacity:0;}",
      ".pn-mailpop{position:absolute;z-index:70;min-width:220px;background:#fff;border:1px solid " + C.navy + ";border-radius:8px;box-shadow:0 4px 14px rgba(12,35,64,.15);padding:4px 0;font-family:Arial,Helvetica,sans-serif;}",
      ".pn-mailpop a,.pn-mailpop button{display:block;width:100%;box-sizing:border-box;text-align:left;padding:9px 14px;font-size:13px;color:" + C.navy + ";text-decoration:none;background:none;border:0;cursor:pointer;font-family:inherit;}",
      ".pn-mailpop a:hover,.pn-mailpop button:hover,.pn-mailpop a:focus,.pn-mailpop button:focus{background:#F4EFE3;outline:none;}",
      ".pn-mailpop button{border-top:1px solid " + C.line + ";}",
      "@media print{body{padding-bottom:0;}.pn-bar,.pn-nav,.pn-toggle,.pn-notes-t,.pn-acts,.pn-tabs,.pn-chips{display:none !important;}.pn-more{display:inline !important;}.pn-hidden,.pn-rc{display:block !important;}}"
    ].join("\n");
    document.head.appendChild(s);
  }

  function ensureViewport() {
    if (!document.querySelector('meta[name="viewport"]')) {
      var m = document.createElement("meta");
      m.name = "viewport"; m.content = "width=device-width,initial-scale=1";
      document.head.appendChild(m);
    }
  }

  /* Navigatiebalk onderaan */
  var ICONS = {
    week: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    zoek: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    agenda: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    bewaard: '<path d="M7 4h10v16l-5-4-5 4z"/>',
    cijfers: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 10v10"/>',
    archief: '<rect x="4" y="4" width="16" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/>'
  };
  function tabs(cur) {
    var items = [["week", "Deze week", "/"], ["zoek", "Zoeken", "/zoeken/"], ["agenda", "Agenda", "/agenda/"], ["cijfers", "Kerncijfers", "/kerncijfers/"], ["bewaard", "Bewaard", "/bewaard/"], ["archief", "Archief", "/"]];
    var div = document.createElement("div");
    div.className = "pn-tabs";
    div.innerHTML = "<nav>" + items.map(function (t) {
      return '<a href="' + t[2] + '" data-tab="' + t[0] + '"' + (t[0] === cur ? ' class="pn-cur"' : "") + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICONS[t[0]] + "</svg>" + t[1] + "</a>";
    }).join("") + "</nav>";
    document.body.appendChild(div);
    latestEdition(function (url) {
      var a = div.querySelector('a[data-tab="week"]');
      if (url && a) a.setAttribute("href", url);
    });
  }
  function latestEdition(cb) {
    try { var c = sessionStorage.getItem("pn-latest"); if (c) return cb(c); } catch (e) {}
    fetch("/", { cache: "no-cache" }).then(function (r) { return r.text(); }).then(function (h) {
      var m = h.match(/Meest recente editie[\s\S]*?href="(\/\d{4}\/week-\d{2}\/)"/);
      if (m) { try { sessionStorage.setItem("pn-latest", m[1]); } catch (e) {} cb(m[1]); }
    }).catch(function () {});
  }

  function toolbar(anchor, withButtons) {
    var wrap = document.createElement("div");
    var nav = document.createElement("p");
    nav.className = "pn-nav";
    nav.innerHTML = '<a href="/">Archief</a><a href="/zoeken/">Zoeken</a><a href="/agenda/">Agenda</a><a href="/kerncijfers/">Kerncijfers</a><a href="/jaaroverzicht/">Jaaroverzicht 2026</a><a href="/bewaard/">Bewaard</a>';
    var bar = document.createElement("div");
    bar.className = "pn-bar";
    bar.innerHTML = '<form action="/zoeken/" method="get" role="search"><input type="search" name="q" placeholder="Zoek in alle edities" aria-label="Zoeken"><button type="submit">Zoek</button></form>' +
      (withButtons ? '<button type="button" class="pn-btn" data-pn="open">Alles uitklappen</button><button type="button" class="pn-btn" data-pn="close">Alles inklappen</button>' : "");
    wrap.appendChild(nav);
    wrap.appendChild(bar);
    if (anchor && anchor.parentNode) anchor.parentNode.replaceChild(wrap, anchor);
    return bar;
  }

  function setRubric(r, open) {
    r.open = open;
    r.h2.classList.toggle("pn-closed", !open);
    r.h2.setAttribute("aria-expanded", open ? "true" : "false");
    for (var i = 0; i < r.box.length; i++) r.box[i].classList.toggle("pn-rc", !open);
  }

  function setItem(it, open) {
    it.el.classList.toggle("pn-open", open);
    if (it.tog) it.tog.textContent = open ? "minder" : "lees meer";
  }

  /* Klikken op delen, mail en bewaren binnen een container */
  function bindActions(root, lookup) {
    root.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-act]") : null;
      if (!b) return;
      var info = lookup(b);
      if (!info) return;
      var act = b.getAttribute("data-act");
      if (act === "share") { e.preventDefault(); share(info.title, info.abs); }
      else if (act === "save") {
        e.preventDefault();
        var on = toggleSaved({ url: info.url, id: info.id, title: info.title, meta: info.meta, week: info.week, labels: info.labels || [] });
        b.classList.toggle("pn-on", on);
        b.textContent = on ? "Bewaard" : "Bewaren";
        toast(on ? "Bewaard op dit apparaat" : "Verwijderd uit bewaard");
        if (info.onChange) info.onChange(on);
      }
    });
  }

  function enhanceEdition() {
    var rubrics = parseEdition(document);
    if (!rubrics.length) return;
    var path = location.pathname.replace(/index\.html$/, "");
    var wm = path.match(/\/(\d{4})\/week-(\d{2})\//);
    var weekLabel = wm ? "Week " + (+wm[2]) + " " + wm[1] : "";
    var byId = {};

    var top = null, ps = document.querySelectorAll("p");
    for (var p = 0; p < ps.length; p++) {
      var a = ps[p].querySelector('a[href="/"]');
      if (a && ps[p].textContent.trim() === a.textContent.trim()) { top = ps[p]; break; }
    }
    var bar = toolbar(top, true);

    rubrics.forEach(function (r) {
      r.sources = /^Geraadpleegde bronnen/i.test(r.title);
      var n = r.items.length;
      var label = r.sources ? "" : (n ? n + (n === 1 ? " item" : " items") : "geen nieuws");
      r.h2.innerHTML = '<span class="pn-t">' + r.h2.innerHTML + "</span>" + (label ? '<span class="pn-count">' + label + "</span>" : "");
      r.h2.classList.add("pn-rub");
      r.h2.id = "r-" + slug(r.title.replace(/^[IVX]+\.\s*/, ""));
      r.h2.setAttribute("role", "button");
      r.h2.setAttribute("tabindex", "0");

      r.items.forEach(function (it) {
        var el = it.el;
        el.id = it.id;
        el.setAttribute("data-id", it.id);
        el.classList.add("pn-item");
        byId[it.id] = it;
        var meta = el.querySelector("span");
        var more = document.createElement("span");
        more.className = "pn-more";
        var cur = meta ? meta.nextSibling : el.firstElementChild.nextSibling;
        while (cur) { var nx = cur.nextSibling; more.appendChild(cur); cur = nx; }
        /* Eerste regelafbreking vervalt als er labels tussen meta en tekst komen */
        var lead = more.firstChild;
        while (lead && lead.nodeType === 3 && !lead.textContent.trim()) lead = lead.nextSibling;
        if (it.labels.length && lead && lead.nodeName === "BR") lead.parentNode.removeChild(lead);
        var abs = location.origin + path + "#" + it.id;
        more.insertAdjacentHTML("beforeend", actionsHtml(it.title, abs, it.id));
        el.appendChild(more);
        var tog = document.createElement("span");
        tog.className = "pn-toggle";
        tog.textContent = "lees meer";
        var anchorEl = meta || el.firstElementChild;
        anchorEl.insertAdjacentElement("afterend", tog);
        if (it.labels.length) tog.insertAdjacentHTML("afterend", chipsHtml(it.labels));
        it.tog = tog;
        var flip = function () { setItem(it, !el.classList.contains("pn-open")); };
        el.firstElementChild.addEventListener("click", flip);
        tog.addEventListener("click", flip);
      });

      if (n && !r.sources) {
        var notes = r.notes.filter(function (x) {
          return !(x.querySelector('a[href*="geschilleninstantiepensioenfondsen.nl/uitspraken-register"]') && /geraadpleegd worden/.test(x.textContent));
        });
        if (notes.length) {
          var t = document.createElement("span");
          t.className = "pn-notes-t";
          t.textContent = "Toelichting bij deze rubriek";
          notes[0].parentNode.insertBefore(t, notes[0]);
          r.nodes.push(t);
          notes.forEach(function (x) { x.classList.add("pn-notes", "pn-hidden"); });
          r.noteEls = notes;
          t.addEventListener("click", function () { notes.forEach(function (x) { x.classList.toggle("pn-hidden"); }); });
        }
      }

      r.box = r.nodes.filter(function (x) { return x.nodeType === 1; });
      var toggle = function () { setRubric(r, !r.open); };
      r.h2.addEventListener("click", toggle);
      r.h2.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
      setRubric(r, !r.sources && n > 0);
    });

    bindActions(document.body, function (b) {
      var el = b.closest(".pn-item"); if (!el) return null;
      var it = byId[el.getAttribute("data-id")]; if (!it) return null;
      return { url: path, id: it.id, abs: location.origin + path + "#" + it.id, title: it.title, meta: it.meta, week: weekLabel, labels: it.labels };
    });

    /* Disclaimer onder de laatste rubriek met nieuws, boven de bronnen */
    var src = rubrics.filter(function (r) { return r.sources; })[0];
    if (src) {
      var d = document.createElement("p");
      d.className = "pn-disc";
      d.textContent = "Samenvattingen in eigen woorden, geen advies. De primaire bron is leidend. Labels worden automatisch toegekend.";
      src.h2.parentNode.insertBefore(d, src.h2);
    }

    bar.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button[data-pn]") : null;
      if (!b) return;
      var open = b.getAttribute("data-pn") === "open";
      rubrics.forEach(function (r) {
        if (!r.sources) setRubric(r, open);
        r.items.forEach(function (it) { setItem(it, open); });
      });
    });

    function openHash() {
      var id = decodeURIComponent((location.hash || "").slice(1));
      if (!id) return;
      rubrics.forEach(function (r) {
        if (r.h2.id === id) {
          setRubric(r, true);
          (r.noteEls || []).forEach(function (x) { x.classList.remove("pn-hidden"); });
          setTimeout(function () { r.h2.scrollIntoView({ block: "start" }); }, 30);
        }
        r.items.forEach(function (it) {
          if (it.id === id) {
            setRubric(r, true);
            setItem(it, true);
            it.el.classList.remove("pn-flash"); void it.el.offsetWidth; it.el.classList.add("pn-flash");
            setTimeout(function () { it.el.scrollIntoView({ block: "start" }); }, 30);
          }
        });
      });
    }
    window.addEventListener("hashchange", openHash);
    openHash();
    tabs(null);
    latestEdition(function (url) {
      if (url === path) { var a = document.querySelector('.pn-tabs a[data-tab="week"]'); if (a) a.classList.add("pn-cur"); }
    });
  }

  function enhanceArchive() {
    var first = document.querySelector("h2");
    if (!first) return;
    var holder = document.createElement("p");
    first.parentNode.insertBefore(holder, first);
    toolbar(holder, false);
    tabs("archief");
  }

  window.PN = { slug: slug, norm: norm, esc: esc, parseEdition: parseEdition, labelsFor: labelsFor, LABELS: LABELS.map(function (l) { return l.name; }),
    colors: C, toolbar: toolbar, tabs: tabs, share: share, mailHref: mailHref, actionsHtml: actionsHtml, chipsHtml: chipsHtml,
    bindActions: bindActions, savedList: savedList, savedWrite: savedWrite, isSaved: isSaved, toggleSaved: toggleSaved, toast: toast };

  function init() {
    ensureViewport();
    css();
    var path = location.pathname;
    if (/^\/\d{4}\/week-\d{2}\/?(index\.html)?$/.test(path)) enhanceEdition();
    else if (path === "/" || path === "/index.html") enhanceArchive();
    else if (/^\/zoeken\//.test(path)) tabs("zoek");
    else if (/^\/agenda\//.test(path)) tabs("agenda");
    else if (/^\/bewaard\//.test(path)) tabs("bewaard");
    else if (/^\/kerncijfers\//.test(path)) tabs("cijfers");
    else if (/^\/jaaroverzicht\//.test(path)) tabs("");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
