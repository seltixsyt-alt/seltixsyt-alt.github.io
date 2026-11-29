/*
 * Vorführ-Hilfe für die eingebetteten Referenz-Websites unter /demo/<name>/.
 * Wird von _build/demos.py als erstes Skript in jede Demo-Seite gesetzt.
 *
 * Was sie macht:
 *  - Formulare senden nichts: Anfragen an PHP-Skripte beantwortet sie selbst mit
 *    einer Demo-Antwort (Sicherheitsfrage "4 plus 3", richtige Antwort 7).
 *  - Anruf- und Mail-Links rufen nicht die echten Betriebe an, sondern zeigen einen Hinweis.
 *  - Externe Links öffnen in einem neuen Tab statt im Rahmen.
 *  - Fokus und scrollIntoView verschieben nur die Demo, nicht die Seite drumherum.
 *  - Wird eine Demo direkt geöffnet (nicht im Rahmen), steht unten ein Hinweis, dass es
 *    eine Vorführung ist und nicht die offizielle Seite des Betriebs.
 * Keine Cookies, kein Speichern, keine Verbindung nach außen.
 */
(function () {
  "use strict";
  var html = document.documentElement;
  var betrieb = html.getAttribute("data-demo-betrieb") || "diesen Betrieb";
  var fallstudie = html.getAttribute("data-demo-fallstudie") || "/referenzen.html";
  var planStand = html.getAttribute("data-demo-plan") || "";
  var imRahmen = window.top !== window;
  /* Im Rahmen der Vorführung keine Scrollleisten zeigen (scrollen geht weiter mit Rad, Finger und Tastatur) */
  if (imRahmen) html.classList.add("vf-im-rahmen");

  /* ---------- Antworten statt Server ---------- */
  var echtesFetch = window.fetch ? window.fetch.bind(window) : null;
  function antwort(daten) {
    return new Promise(function (fertig) {
      setTimeout(function () {
        fertig(new Response(JSON.stringify(daten), { status: 200, headers: { "Content-Type": "application/json" } }));
      }, 450);
    });
  }
  function feldwert(body, namen) {
    if (!body) return null;
    var get = null;
    if (typeof FormData !== "undefined" && body instanceof FormData) get = function (n) { return body.get(n); };
    else if (typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams) get = function (n) { return body.get(n); };
    else if (typeof body === "string") { var p = new URLSearchParams(body); get = function (n) { return p.get(n); }; }
    if (!get) return null;
    for (var i = 0; i < namen.length; i++) {
      var w = get(namen[i]);
      if (w !== null && w !== undefined) return String(w);
    }
    return null;
  }
  window.fetch = function (eingabe, optionen) {
    var url = typeof eingabe === "string" ? eingabe : (eingabe && eingabe.url) || "";
    var pfad;
    try { pfad = new URL(url, window.location.href).pathname + new URL(url, window.location.href).search; } catch (e) { pfad = url; }
    if (/theorieplan/.test(pfad) && /info=1|theorieplan\.json/.test(pfad)) {
      return antwort({ vorhanden: true, stand: planStand || null });
    }
    if (/token/.test(pfad) && /\.(php|json)/.test(pfad)) {
      return antwort({ token: "demo", frage: "Was ergibt 4 plus 3?" });
    }
    if (/\.php(\?|$)/.test(pfad)) {
      var a = feldwert(optionen && optionen.body, ["antwort", "captcha", "frage", "rechenaufgabe", "security_answer"]);
      var richtig = a === null || String(a).replace(/\s+/g, "") === "7";
      return antwort(richtig ? { status: "ok", ok: true } : { status: "frage", ok: false, fehler: "frage" });
    }
    return echtesFetch ? echtesFetch(eingabe, optionen) : Promise.reject(new Error("fetch fehlt"));
  };

  /* ---------- Scrollen nur innerhalb der Demo ---------- */
  if (imRahmen) {
    /* Solange niemand in der Vorführung klickt oder tippt, darf sie den Fokus nicht an sich ziehen.
       Sonst springt der Tastaturfokus der Seite drumherum beim Laden in den Rahmen. */
    var benutzt = false;
    ["pointerdown", "keydown", "touchstart"].forEach(function (ereignis) {
      document.addEventListener(ereignis, function () { benutzt = true; }, true);
    });
    window.addEventListener("focus", function () { benutzt = true; });
    var echtesFocus = HTMLElement.prototype.focus;
    HTMLElement.prototype.focus = function (opt) {
      if (!benutzt && !document.hasFocus()) return;
      var o = opt || {};
      echtesFocus.call(this, { preventScroll: true, focusVisible: o.focusVisible });
      if (!o.preventScroll) innenScrollen(this, "nearest");
    };
    Element.prototype.scrollIntoView = function (arg) {
      var block = arg && typeof arg === "object" && arg.block ? arg.block : (arg === false ? "end" : "start");
      innenScrollen(this, block, arg && arg.behavior);
    };
  }
  function innenScrollen(el, block, verhalten) {
    if (!el || !el.getBoundingClientRect) return;
    var r = el.getBoundingClientRect();
    var h = window.innerHeight;
    var ziel = null;
    if (block === "center") ziel = window.scrollY + r.top - (h - r.height) / 2;
    else if (block === "end") ziel = window.scrollY + r.bottom - h;
    else if (block === "nearest") {
      if (r.top < 0) ziel = window.scrollY + r.top - 80;
      else if (r.bottom > h) ziel = window.scrollY + r.bottom - h + 24;
    } else ziel = window.scrollY + r.top - 80;
    if (ziel !== null) window.scrollTo({ top: Math.max(0, ziel), behavior: verhalten === "smooth" ? "smooth" : "auto" });
  }

  /* ---------- Hinweise ---------- */
  var toastEl = null, toastTimer = null;
  function hinweis(text) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "vf-hinweis";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    toastEl.classList.add("vf-sichtbar");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("vf-sichtbar"); }, 5200);
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (/^tel:/i.test(href)) {
      e.preventDefault();
      var nummer = (a.textContent || "").replace(/\s+/g, " ").trim();
      if (!/\d{3}/.test(nummer)) nummer = decodeURIComponent(href.slice(4));
      hinweis("Vorführung: Auf der echten Seite startet hier der Anruf (" + nummer + "). In der Vorführung ist das ausgeschaltet.");
      return;
    }
    if (/^mailto:/i.test(href)) {
      e.preventDefault();
      hinweis("Vorführung: Auf der echten Seite öffnet sich hier Ihr Mailprogramm. In der Vorführung ist das ausgeschaltet.");
      return;
    }
    var ziel;
    try { ziel = new URL(a.href, window.location.href); } catch (x) { return; }
    if (ziel.origin !== window.location.origin) {
      e.preventDefault();
      window.open(ziel.href, "_blank", "noopener,noreferrer");
    }
  }, true);

  /* Formulare, die kein Skript abfängt, gar nicht erst abschicken (Bubbling, also nach den Skripten der Seite) */
  document.addEventListener("submit", function (e) {
    var f = e.target;
    var action = f.getAttribute("action") || "";
    if (/\.php(\?|$)/.test(action) && !e.defaultPrevented) {
      e.preventDefault();
      hinweis("Vorführung: Das Formular sendet hier nichts.");
    }
  }, false);

  function leiste() {
    if (imRahmen || window.__vfOhneLeiste || document.querySelector(".vf-leiste")) return;
    var d = document.createElement("div");
    d.className = "vf-leiste";
    var p = document.createElement("p");
    p.textContent = "Vorführung von DMS, David Management Systems: Entwurf für " + betrieb + ", nicht die offizielle Website. Formulare senden nichts. ";
    var l = document.createElement("a");
    l.href = fallstudie;
    l.textContent = "Zur Fallstudie";
    p.appendChild(l);
    d.appendChild(p);
    document.body.appendChild(d);
    document.body.classList.add("vf-mit-leiste");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", leiste);
  else leiste();
})();
