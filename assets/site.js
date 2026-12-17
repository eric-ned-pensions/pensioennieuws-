/* Pensioennieuws: gedeelde functies voor edities, zoeken en agenda.
   De edities blijven zonder JavaScript volledig leesbaar; dit script voegt
   inklapbare rubrieken, een zoekbalk en directe links naar items toe. */
(function () {
  "use strict";

  var C = { navy: "#0C2340", gold: "#E3A82B", ivory: "#FBFAF6", text: "#3A4A63", label: "#B67E12", link: "#2F6DA6", muted: "#6B7A90", line: "#E4DED0" };

  function slug(s) {
    return (s || "").toString().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/&amp;/g, "en").replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "").slice(0, 80);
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
            r.items.push({ el: n, id: id, title: title, meta: meta ? meta.textContent.trim() : "", text: body, links: links });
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

  function css() {
    var s = document.createElement("style");
    s.textContent = [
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
      ".pn-notes{font-size:12px;color:" + C.muted + ";}",
      ".pn-notes-t{font-size:12px;color:" + C.link + ";cursor:pointer;margin:6px 0;display:inline-block;}",
      ".pn-hidden{display:none !important;}",
      ".pn-rc{display:none !important;}",
      ".pn-flash{animation:pnflash 2s ease-out;}",
      "@keyframes pnflash{0%{background:#F6E7C4;}100%{background:transparent;}}",
      "@media print{.pn-bar,.pn-nav,.pn-toggle,.pn-notes-t{display:none !important;}.pn-more{display:inline !important;}.pn-hidden,.pn-rc{display:block !important;}}"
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

  function toolbar(anchor, withButtons) {
    var wrap = document.createElement("div");
    var nav = document.createElement("p");
    nav.className = "pn-nav";
    nav.innerHTML = '<a href="/">Archief</a><a href="/zoeken/">Zoeken</a><a href="/agenda/">Agenda</a>';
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

  function enhanceEdition() {
    var rubrics = parseEdition(document);
    if (!rubrics.length) return;

    /* Toolbar in plaats van de losse archieflink bovenaan */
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

      /* Items: titel en datum zichtbaar, samenvatting en links na klik */
      r.items.forEach(function (it) {
        var el = it.el;
        el.id = it.id;
        el.classList.add("pn-item");
        var meta = el.querySelector("span");
        var more = document.createElement("span");
        more.className = "pn-more";
        var cur = meta ? meta.nextSibling : el.firstElementChild.nextSibling;
        while (cur) { var nx = cur.nextSibling; more.appendChild(cur); cur = nx; }
        el.appendChild(more);
        var tog = document.createElement("span");
        tog.className = "pn-toggle";
        tog.textContent = "lees meer";
        (meta || el.firstElementChild).insertAdjacentElement("afterend", tog);
        it.tog = tog;
        var flip = function () { setItem(it, !el.classList.contains("pn-open")); };
        el.firstElementChild.addEventListener("click", flip);
        tog.addEventListener("click", flip);
      });

      /* Toelichtende alinea's (controles e.d.) in rubrieken met items achter een kopje.
         De vaste GIP-verwijzing blijft altijd zichtbaar. */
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
      /* Rubrieken met nieuws staan open (alleen titels), lege rubrieken en bronnen dicht */
      setRubric(r, !r.sources && n > 0);
    });

    bar.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("button[data-pn]") : null;
      if (!b) return;
      var open = b.getAttribute("data-pn") === "open";
      rubrics.forEach(function (r) {
        if (!r.sources) setRubric(r, open);
        r.items.forEach(function (it) { setItem(it, open); });
      });
    });

    /* Directe link naar een item via #id */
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
  }

  function enhanceArchive() {
    var first = document.querySelector("h2");
    if (!first) return;
    var holder = document.createElement("p");
    first.parentNode.insertBefore(holder, first);
    toolbar(holder, false);
  }

  window.PN = { slug: slug, parseEdition: parseEdition, colors: C, toolbar: toolbar };

  function init() {
    ensureViewport();
    css();
    var path = location.pathname;
    if (/^\/\d{4}\/week-\d{2}\/?(index\.html)?$/.test(path)) enhanceEdition();
    else if (path === "/" || path === "/index.html") enhanceArchive();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
