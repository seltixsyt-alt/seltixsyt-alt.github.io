/* Café Staffelei (Beispiel-Website): Menü, Öffnungszeiten, Vitrine, Kartensuche,
   Bestellzettel, Kurstermine und Großansicht. Ohne Cookies, ohne Speicher im Browser. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var TAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  var MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

  /* ---------- Uhrzeit in Berlin ---------- */
  function berlin() {
    var p = {};
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit",
      weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return {
      tag: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday),
      min: +p.hour * 60 + +p.minute,
      datum: new Date(+p.year, +p.month - 1, +p.day)
    };
  }
  var jetzt = berlin();
  function kurz(d) { return TAGE[d.getDay()] + ", " + d.getDate() + ". " + MONATE[d.getMonth()]; }

  /* ---------- Mobiles Menü ---------- */
  var toggle = $(".nav-toggle"), menu = $("#mobile-menu");
  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Menü schließen" : "Menü öffnen");
    menu.classList.toggle("is-open", open);
  }
  if (toggle && menu) {
    toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
    });
    window.matchMedia("(min-width: 920px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });
  }

  /* ---------- Jetzt geöffnet ---------- */
  var HOURS = null;
  $$(".hours-status").forEach(function (el) {
    try {
      HOURS = JSON.parse(el.getAttribute("data-hours"));
      var t = HOURS[String(jetzt.tag)], text = "";
      if (t && jetzt.min >= t[0] * 60 && jetzt.min < t[1] * 60) text = "Jetzt geöffnet, heute bis " + t[1] + " Uhr.";
      else if (t && jetzt.min < t[0] * 60) text = "Heute ab " + t[0] + " Uhr geöffnet.";
      else {
        for (var i = 1; i <= 7; i++) {
          var d = (jetzt.tag + i) % 7, h = HOURS[String(d)];
          if (h) { text = "Gerade geschlossen. Wieder geöffnet " + (i === 1 ? "morgen" : "am " + TAGE[d]) + " ab " + h[0] + " Uhr."; break; }
        }
      }
      if (text) { el.textContent = text; el.hidden = false; }
    } catch (err) { /* feste Zeiten stehen ja da */ }
  });

  /* ---------- Wochenleiste: heute markieren ---------- */
  $$(".woche li").forEach(function (li) {
    if (+li.getAttribute("data-tag") === jetzt.tag) {
      li.classList.add("heute");
      var t = li.querySelector(".w-tag");
      if (t) t.textContent += " (heute)";
    }
  });

  /* ---------- Vitrine: jeden Tag vier andere Kuchen ---------- */
  var vitrine = $("[data-vitrine]");
  if (vitrine) {
    var items = $$(".vitrine-item", vitrine), anzahl = +vitrine.getAttribute("data-vitrine") || 4;
    var start = Math.floor(jetzt.datum.getTime() / 864e5);          // Tage seit 1970, wechselt um Mitternacht
    var zeigen = {};
    for (var k = 0; k < anzahl; k++) zeigen[(start * 3 + k * 7) % items.length] = true;
    var gezeigt = 0;
    items.forEach(function (li, i) {
      var an = !!zeigen[i] && gezeigt < anzahl;
      if (an) gezeigt++;
      li.hidden = !an;
    });
    var dat = $("[data-vitrine-datum]");
    if (dat) dat.textContent = "Stand " + kurz(jetzt.datum) + ". Was weg ist, ist weg.";
  }

  /* ---------- Speisekarte: Suche, Filter, mitlaufende Sprungleiste ---------- */
  var suche = $("#karte-suche");
  if (suche) {
    var eintraege = $$(".m-cat li[data-tags]"), kats = $$(".m-cat"), aktiv = {};
    var treffer = $("[data-treffer]"), keine = $("[data-keine]");
    var filtern = function () {
      var q = suche.value.trim().toLowerCase(), n = 0;
      var f = Object.keys(aktiv).filter(function (k) { return aktiv[k]; });
      eintraege.forEach(function (li) {
        var tags = " " + li.getAttribute("data-tags") + " ";
        var ok = (!q || li.getAttribute("data-such").indexOf(q) > -1) &&
          f.every(function (x) { return tags.indexOf(" " + x + " ") > -1; });
        li.hidden = !ok;
        if (ok) n++;
      });
      kats.forEach(function (k) {
        k.hidden = !k.querySelector("li[data-tags]:not([hidden])");
        $$(".m-note", k).forEach(function (no) { no.hidden = !!(q || f.length); });
      });
      var gefiltert = q || f.length;
      treffer.textContent = gefiltert ? (n === 1 ? "1 Treffer" : n + " Treffer") : "";
      keine.hidden = !(gefiltert && n === 0);
    };
    suche.addEventListener("input", filtern);
    $$(".chip").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-filter");
        aktiv[k] = !aktiv[k];
        b.setAttribute("aria-pressed", String(aktiv[k]));
        filtern();
      });
    });
    // Sprungleiste zeigt, wo man gerade ist
    var links = $$(".jump a");
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting) return;
          links.forEach(function (a) {
            if (a.getAttribute("href") === "#" + en.target.id) a.setAttribute("aria-current", "true");
            else a.removeAttribute("aria-current");
          });
        });
      }, { rootMargin: "-30% 0px -60% 0px" });
      kats.forEach(function (k) { io.observe(k); });
    }
  }

  /* ---------- Bestellzettel für Torten ---------- */
  var planer = $("[data-planer]");
  if (planer && HOURS === null) {
    // Öffnungszeiten stehen auf dieser Seite nicht im Kopf, deshalb hier dieselben Werte
    HOURS = { "3": [12, 18], "4": [12, 18], "5": [12, 18], "6": [10, 18], "0": [10, 18] };
  }
  if (planer) {
    var tagSel = $("[data-abholtag]"), zeitSel = $("[data-abholzeit]");
    var z = function (k) { return $('[data-z="' + k + '"]'); };
    // Abholtage: ab drei Tagen im Voraus, nur Öffnungstage, die nächsten acht
    var d0 = new Date(jetzt.datum.getTime());
    d0.setDate(d0.getDate() + 3);
    for (var n = 0, c = 0; n < 8 && c < 40; c++) {
      var d = new Date(d0.getTime()); d.setDate(d0.getDate() + c);
      if (HOURS[String(d.getDay())]) {
        var o = document.createElement("option");
        o.value = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate() + "|" + d.getDay();
        o.textContent = kurz(d);
        tagSel.appendChild(o); n++;
      }
    }
    var zeiten = function () {
      var v = tagSel.value, alt = zeitSel.value;
      zeitSel.textContent = "";
      var h = v ? HOURS[v.split("|")[1]] : null;
      if (!h) { var leer = document.createElement("option"); leer.value = ""; leer.textContent = "erst Tag wählen"; zeitSel.appendChild(leer); zeitSel.disabled = true; return; }
      zeitSel.disabled = false;
      for (var s = h[0]; s < h[1]; s++) {
        [":00", ":30"].forEach(function (m) {
          var op = document.createElement("option"); op.value = op.textContent = s + m + " Uhr"; zeitSel.appendChild(op);
        });
      }
      if (alt) zeitSel.value = alt;
    };
    var aktualisieren = function () {
      var torte = planer.querySelector('input[name="torte"]:checked');
      var gr = planer.querySelector('input[name="groesse"]:checked').value;
      var name = planer.elements.name.value.trim(), schild = planer.elements.schild.value.trim();
      z("torte").textContent = torte.value;
      z("groesse").textContent = gr === "ganz" ? "Ganze Torte, 12 Stücke" : "Halbe Torte, 6 Stücke";
      z("preis").textContent = torte.getAttribute(gr === "ganz" ? "data-ganz" : "data-halb") + " €";
      z("abholung").textContent = tagSel.value ? tagSel.options[tagSel.selectedIndex].textContent + ", " + zeitSel.value : "noch offen";
      z("name").textContent = name || "noch offen";
      z("schild").textContent = schild ? "„" + schild + "“" : "ohne";
      var fehlt = [];
      if (!tagSel.value) fehlt.push("Abholtag");
      if (!name) fehlt.push("Namen");
      z("fehlt").textContent = fehlt.length ? "Bitte noch " + fehlt.join(" und ") + " angeben." : "Alles da. Rufen Sie uns an und lesen Sie den Zettel vor.";
      z("fehlt").classList.toggle("ok", !fehlt.length);
    };
    tagSel.addEventListener("change", function () { zeiten(); aktualisieren(); });
    planer.addEventListener("input", aktualisieren);
    planer.addEventListener("change", aktualisieren);
    planer.addEventListener("submit", function (e) { e.preventDefault(); });
    var druck = $("[data-drucken]");
    if (druck) druck.addEventListener("click", function () { window.print(); });
    zeiten(); aktualisieren();
  }

  /* ---------- Kurstermine: rechnen sich selbst aus ---------- */
  function nterWochentag(jahr, monat, tag, nr) {
    var d = new Date(jahr, monat, 1);
    var diff = (tag - d.getDay() + 7) % 7;
    return new Date(jahr, monat, 1 + diff + (nr - 1) * 7);
  }
  var naechste = [];
  $$("[data-kurs]").forEach(function (ul) {
    try {
      var r = JSON.parse(ul.getAttribute("data-kurs")), out = [];
      for (var m = 0; m < 6 && out.length < 3; m++) {
        var t = nterWochentag(jetzt.datum.getFullYear(), jetzt.datum.getMonth() + m, r.tag, r.woche);
        if (t >= jetzt.datum) out.push(t);
      }
      ul.textContent = "";
      out.forEach(function (t) {
        var li = document.createElement("li");
        li.textContent = kurz(t) + ", " + r.von + " bis " + r.bis + " Uhr";
        ul.appendChild(li);
      });
      if (out[0]) naechste.push({ d: out[0], titel: ul.closest(".kurs").querySelector("h3").textContent });
    } catch (err) { /* fester Text bleibt stehen */ }
  });
  var nk = $("[data-naechster-kurs]");
  if (nk) {
    // Startseite: Regeln der Kurse stehen hier fest, damit die Seite ohne Atelier-Seite auskommt
    var regeln = [{ titel: "Linoldruck", tag: 6, woche: 1 }, { titel: "Aquarell am Wasser", tag: 0, woche: 3 }];
    var best = null;
    regeln.forEach(function (r) {
      for (var m = 0; m < 3; m++) {
        var t = nterWochentag(jetzt.datum.getFullYear(), jetzt.datum.getMonth() + m, r.tag, r.woche);
        if (t >= jetzt.datum) { if (!best || t < best.d) best = { d: t, titel: r.titel }; break; }
      }
    });
    if (best) nk.textContent = "Nächster Kurs: " + best.titel + " am " + kurz(best.d) + ".";
  }

  /* ---------- Ausstellungen: Stand nach Datum ---------- */
  $$(".zeitleiste li").forEach(function (li) {
    var von = new Date(li.getAttribute("data-von") + "T00:00:00"), bis = new Date(li.getAttribute("data-bis") + "T23:59:59");
    var st = bis < jetzt.datum ? "vorbei" : (von <= jetzt.datum ? "jetzt" : "bald");
    li.className = "zl-" + st;
    li.querySelector(".zl-status").textContent = { vorbei: "Vorbei", jetzt: "Jetzt", bald: "Demnächst" }[st];
  });

  /* ---------- Großansicht der Bilder ---------- */
  var lb = $("[data-lightbox]");
  if (lb && typeof lb.showModal === "function") {
    var werke = $$(".werk"), pos = 0, bild = $("[data-lb-bild]", lb), text = $("[data-lb-text]", lb);
    var zeige = function (i) {
      pos = (i + werke.length) % werke.length;
      bild.src = werke[pos].getAttribute("data-grossbild");
      bild.alt = werke[pos].getAttribute("data-text");
      text.textContent = werke[pos].getAttribute("data-text") + " (" + (pos + 1) + " von " + werke.length + ")";
    };
    werke.forEach(function (b, i) { b.addEventListener("click", function () { zeige(i); lb.showModal(); }); });
    $("[data-lb-zu]", lb).addEventListener("click", function () { lb.close(); });
    $("[data-lb-weiter]", lb).addEventListener("click", function () { zeige(pos + 1); });
    $("[data-lb-zurueck]", lb).addEventListener("click", function () { zeige(pos - 1); });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") zeige(pos + 1);
      if (e.key === "ArrowLeft") zeige(pos - 1);
    });
    lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); });   // Klick neben das Bild
    lb.addEventListener("close", function () { if (werke[pos]) werke[pos].focus(); });
    var x0 = null;                                                                     // Wischen am Handy
    lb.addEventListener("pointerdown", function (e) { x0 = e.clientX; });
    lb.addEventListener("pointerup", function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) zeige(pos + (dx < 0 ? 1 : -1));
    });
  }
})();
