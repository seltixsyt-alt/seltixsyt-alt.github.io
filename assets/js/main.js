/*
 * Website David Stilke: Menü, Vorführbühne und Anfrageformular.
 * Keine Bibliotheken, keine Cookies, nichts wird im Browser gespeichert.
 */
(function () {
  "use strict";

  /* ---------- Menü am Handy ---------- */
  var menueKnopf = document.querySelector(".menue-knopf");
  var nav = document.getElementById("hauptmenue");
  if (menueKnopf && nav) {
    /* Solange das Menü offen ist, steht die Seite dahinter still. Die Klasse am html-Element sperrt
       das Scrollen, der Zuhörer fängt Wischgesten neben dem Menü ab (für Safari am iPhone). */
    var wurzel = document.documentElement;
    var halten = function (e) {
      if (e.touches && e.touches.length > 1) return;                      /* Zoomen mit zwei Fingern bleibt möglich */
      if (nav.contains(e.target) && nav.scrollHeight > nav.clientHeight) return;   /* das Menü selbst darf scrollen */
      if (e.cancelable) e.preventDefault();
    };
    var sperren = function (an) {
      wurzel.classList.toggle("menue-offen", an);
      if (an) document.addEventListener("touchmove", halten, { passive: false });
      else document.removeEventListener("touchmove", halten, { passive: false });
    };
    var schliessen = function (fokus) {
      nav.classList.remove("offen");
      sperren(false);
      menueKnopf.setAttribute("aria-expanded", "false");
      menueKnopf.querySelector("use").setAttribute("href", "/assets/img/icons.svg#list");
      menueKnopf.querySelector(".menue-text").textContent = "Menü";
      if (fokus) menueKnopf.focus();
    };
    menueKnopf.addEventListener("click", function () {
      var offen = nav.classList.toggle("offen");
      sperren(offen);
      menueKnopf.setAttribute("aria-expanded", offen ? "true" : "false");
      menueKnopf.querySelector("use").setAttribute("href", "/assets/img/icons.svg#" + (offen ? "x" : "list"));
      menueKnopf.querySelector(".menue-text").textContent = offen ? "Schließen" : "Menü";
      if (offen) { var erster = nav.querySelector("a"); if (erster) erster.focus({ preventScroll: true }); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("offen")) schliessen(true);
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) schliessen(false);
    });
    window.matchMedia("(min-width: 1101px)").addEventListener("change", function (m) {
      if (m.matches) schliessen(false);
    });
  }

  /* ---------- Maßband unter dem Kopfbereich: Breite des eigenen Bildschirms ---------- */
  document.querySelectorAll(".massband").forEach(function (band) {
    var marke = band.querySelector(".ihr-bildschirm");
    var text = marke && marke.querySelector("span");
    if (!marke) return;
    function zeigen() {
      var b = window.innerWidth;
      var breite = band.clientWidth;
      var x = Math.round(Math.min(1, b / 1600) * breite - 3);
      /* nur transform bewegen, keine Breite animieren */
      marke.style.transform = "translateX(" + x + "px)";
      text.textContent = "Ihr Bildschirm: " + b + " px";
      /* Hinweis links vom Haken, wenn Platz ist, sonst rechts, nie über den Rand hinaus */
      var w = text.offsetWidth, rand = 14, abstand = 10, links;
      if (x - abstand - w >= rand) links = x - abstand - w;
      else if (x + abstand + w <= breite - rand) links = x + abstand;
      else links = Math.max(rand, Math.min(breite - rand - w, x - w / 2));
      text.style.transform = "translateX(" + Math.round(links - x) + "px)";
    }
    /* erst im nächsten Bild messen, damit das Lesen der Breite keine zusätzliche Layout-Runde beim Laden erzwingt */
    requestAnimationFrame(function () { band.classList.add("aktiv"); zeigen(); });
    /* Nach dem Laden der Schrift stimmt die Breite des Hinweises erst genau */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(zeigen);
    var t = null;
    window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(zeigen, 80); });
  });

  /* ---------- Preis-Maßband: Balken nach Preis setzen, Liste und Balken heben sich gegenseitig hervor ---------- */
  document.querySelectorAll(".preisband").forEach(function (band) {
    var skala = Number(band.getAttribute("data-skala")) || 2500;
    var abschnitt = band.parentNode;
    band.querySelectorAll(".preisband-balken").forEach(function (b) {
      var von = Number(b.getAttribute("data-von"));
      var bis = Number(b.getAttribute("data-bis"));
      b.style.left = (von / skala) * 100 + "%";
      b.style.width = Math.max(1.5, ((bis - von) / skala) * 100) + "%";
    });
    function hervor(nr, an) {
      abschnitt.querySelectorAll('[data-paket="' + nr + '"]').forEach(function (el) { el.classList.toggle("hervor", an); });
    }
    abschnitt.querySelectorAll(".preis[data-paket]").forEach(function (p) {
      var nr = p.getAttribute("data-paket");
      p.addEventListener("mouseenter", function () { hervor(nr, true); });
      p.addEventListener("mouseleave", function () { hervor(nr, false); });
    });
  });

  /* ---------- Vorführbühne ---------- */
  var MIN = 320, MAX = 1280;
  var VOREINSTELLUNG = { handy: 390, tablet: 820, rechner: 1280 };
  var RAND = { handy: [24, 24], tablet: [36, 36], rechner: [24, 42] };
  var HOEHE = { handy: 800, tablet: 1100, rechner: 800 };
  function artFuer(breite) { return breite < 600 ? "handy" : (breite < 1000 ? "tablet" : "rechner"); }
  function artName(art) { return art === "handy" ? "Handy" : (art === "tablet" ? "Tablet" : "Rechner"); }
  var schmal = window.matchMedia("(max-width: 640px)");

  document.querySelectorAll("[data-buehne]").forEach(function (wurzel) {
    var buehne = wurzel.querySelector(".buehne");
    var geraet = wurzel.querySelector(".geraet");
    var rahmen = geraet.querySelector("iframe");
    var vorschau = geraet.querySelector(".vorschau");
    var ladeHinweis = wurzel.querySelector(".lade-hinweis");
    var wahlKnoepfe = wurzel.querySelectorAll(".geraete-wahl button");
    var projektKnoepfe = wurzel.querySelectorAll(".projekt-wahl");
    var aufgabenListe = wurzel.querySelector(".aufgaben");
    var neuerTab = wurzel.querySelector(".neuer-tab");
    var fallstudie = wurzel.querySelector(".zur-fallstudie");
    var standText = wurzel.querySelector(".buehne-stand");
    var zug = wurzel.querySelector(".zugband");
    var griff = zug && zug.querySelector(".zugband-griff");
    var bandEl = zug && zug.querySelector(".zugband-band");
    var panel = wurzel.querySelector('[role="tabpanel"]');
    var zahl = zug && zug.querySelector(".zugband-zahl");
    var aktiv = null;
    var breite = window.matchMedia("(max-width: 900px)").matches ? VOREINSTELLUNG.handy : VOREINSTELLUNG[wurzel.getAttribute("data-start-geraet") || "rechner"];
    var sichtbar = false;
    var rahmenTimer = null;

    function projektDaten(knopf) {
      return {
        slug: knopf.getAttribute("data-slug"),
        name: knopf.getAttribute("data-name"),
        start: knopf.getAttribute("data-start"),
        bildRechner: knopf.getAttribute("data-bild-rechner"),
        bildHandy: knopf.getAttribute("data-bild-handy"),
        fallstudie: knopf.getAttribute("data-fallstudie"),
        stand: knopf.getAttribute("data-stand"),
        aufgaben: JSON.parse(knopf.getAttribute("data-aufgaben") || "[]")
      };
    }

    function anteil(wert) { return (wert - MIN) / (MAX - MIN); }

    function bandZeigen() {
      if (!zug) return;
      var a = anteil(breite) * 100;
      bandEl.style.width = a + "%";
      griff.style.left = a + "%";
      var art = artFuer(breite);
      zahl.textContent = breite + " px";
      zahl.style.left = a + "%";
      zahl.classList.toggle("rechts", a < 12);
      griff.setAttribute("aria-valuenow", String(breite));
      griff.setAttribute("aria-valuetext", breite + " Pixel, " + artName(art));
      wahlKnoepfe.forEach(function (x) { x.setAttribute("aria-pressed", Number(x.getAttribute("data-breite")) === breite ? "true" : "false"); });
    }

    function massstab() {
      var art = artFuer(breite);
      var r = RAND[art];
      var platzBreite = buehne.clientWidth - 24;
      var aussenBreite = breite + r[0];
      var faktor = Math.min(1, platzBreite / aussenBreite);
      var klein = schmal.matches;
      var hoehe;
      if (!klein) {
        hoehe = Math.max(420, Math.round((buehne.clientHeight - 28) / faktor) - r[1]);
      } else {
        hoehe = Math.min(HOEHE[art], Math.round((window.innerHeight * 0.78) / faktor) - r[1]);
      }
      geraet.setAttribute("data-art", art);
      geraet.style.width = aussenBreite + "px";
      geraet.style.height = (hoehe + r[1]) + "px";
      geraet.style.transform = "translateX(-50%) scale(" + faktor + ")";
      buehne.style.height = klein ? Math.round((hoehe + r[1]) * faktor + 28) + "px" : "";
      if (vorschau && aktiv) {
        var bild = art === "handy" ? aktiv.bildHandy : aktiv.bildRechner;
        if (vorschau.getAttribute("src") !== bild) vorschau.setAttribute("src", bild);
      }
      bandZeigen();
    }

    function breiteSetzen(neu) {
      breite = Math.round(Math.min(MAX, Math.max(MIN, neu)));
      massstab();
    }

    function laden(pfad) {
      if (!aktiv) return;
      var ziel = "/demo/" + aktiv.slug + "/" + (pfad || aktiv.start || "");
      geraet.classList.remove("geladen");
      if (ladeHinweis) ladeHinweis.hidden = false;
      rahmen.setAttribute("title", "Vorführung der Website " + aktiv.name);
      rahmen.src = ziel;
    }

    rahmen.addEventListener("load", function () {
      if (rahmen.getAttribute("src")) {
        geraet.classList.add("geladen");
        if (ladeHinweis) ladeHinweis.hidden = true;
      }
    });

    function aufgabenZeigen() {
      if (!aufgabenListe || !aktiv) return;
      aufgabenListe.textContent = "";
      aktiv.aufgaben.forEach(function (a) {
        var li = document.createElement("li");
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = a.text;
        b.setAttribute("aria-pressed", "false");
        b.addEventListener("click", function () {
          aufgabenListe.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          sichtbar = true;
          laden(a.pfad);
          buehne.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        });
        li.appendChild(b);
        aufgabenListe.appendChild(li);
      });
    }

    function waehlen(knopf, sofortLaden) {
      projektKnoepfe.forEach(function (k) {
        var an = k === knopf;
        k.setAttribute("aria-selected", an ? "true" : "false");
        k.tabIndex = an ? 0 : -1;
      });
      aktiv = projektDaten(knopf);
      if (panel && knopf.id) panel.setAttribute("aria-labelledby", knopf.id);
      if (sofortLaden && projektKnoepfe.length && window.history && history.replaceState) {
        var u = new URL(window.location.href); u.searchParams.set("referenz", aktiv.slug); history.replaceState(null, "", u.pathname + u.search + u.hash);
      }
      if (neuerTab) neuerTab.href = "/demo/" + aktiv.slug + "/";
      if (fallstudie) fallstudie.href = aktiv.fallstudie;
      if (standText) standText.textContent = aktiv.stand;
      aufgabenZeigen();
      massstab();
      if (sofortLaden || sichtbar) laden();
      else { rahmen.removeAttribute("src"); geraet.classList.remove("geladen"); }
    }

    projektKnoepfe.forEach(function (k, i) {
      k.addEventListener("click", function () { sichtbar = true; waehlen(k, true); });
      k.addEventListener("keydown", function (e) {
        var neu = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") neu = projektKnoepfe[(i + 1) % projektKnoepfe.length];
        if (e.key === "ArrowUp" || e.key === "ArrowLeft") neu = projektKnoepfe[(i - 1 + projektKnoepfe.length) % projektKnoepfe.length];
        if (e.key === "Home") neu = projektKnoepfe[0];
        if (e.key === "End") neu = projektKnoepfe[projektKnoepfe.length - 1];
        if (neu) { e.preventDefault(); neu.focus(); sichtbar = true; waehlen(neu, true); }
      });
    });

    wahlKnoepfe.forEach(function (b) {
      b.setAttribute("data-breite", String(VOREINSTELLUNG[b.getAttribute("data-geraet")]));
      b.addEventListener("click", function () { breiteSetzen(VOREINSTELLUNG[b.getAttribute("data-geraet")]); });
    });

    /* Maßband ziehen: Maus, Finger und Tastatur */
    if (zug) {
      zug.querySelectorAll(".zugband-marken span").forEach(function (s) {
        s.style.left = anteil(Number(s.getAttribute("data-wert"))) * 100 + "%";
      });
      var ziehen = false;
      function ausPosition(x) {
        var r = zug.getBoundingClientRect();
        breiteSetzen(MIN + ((x - r.left) / r.width) * (MAX - MIN));
      }
      griff.addEventListener("pointerdown", function (e) {
        ziehen = true;
        griff.classList.add("zieht");
        griff.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      griff.addEventListener("pointermove", function (e) { if (ziehen) ausPosition(e.clientX); });
      function loslassen() { ziehen = false; griff.classList.remove("zieht"); }
      griff.addEventListener("pointerup", loslassen);
      griff.addEventListener("pointercancel", loslassen);
      /* Auf dem Band: mit der Maus sofort, mit dem Finger erst beim Antippen oder bei seitlicher Bewegung.
         So verstellt senkrechtes Wischen zum Weiterscrollen nichts (das übernimmt der Browser, touch-action: pan-y). */
      var tippStart = null;
      function zugStarten(e, x) {
        ausPosition(x);
        ziehen = true;
        griff.classList.add("zieht");
        try { zug.setPointerCapture(e.pointerId); } catch (f) { /* ohne Capture weiter */ }
      }
      zug.addEventListener("pointerdown", function (e) {
        if (e.target === griff) return;
        if (e.pointerType === "mouse") zugStarten(e, e.clientX);
        else tippStart = { x: e.clientX, y: e.clientY };
      });
      zug.addEventListener("pointermove", function (e) {
        if (ziehen) { ausPosition(e.clientX); return; }
        if (tippStart && Math.abs(e.clientX - tippStart.x) > 8 && Math.abs(e.clientX - tippStart.x) > Math.abs(e.clientY - tippStart.y)) {
          tippStart = null;
          zugStarten(e, e.clientX);
        }
      });
      zug.addEventListener("pointerup", function (e) {
        if (tippStart && Math.abs(e.clientX - tippStart.x) <= 8 && Math.abs(e.clientY - tippStart.y) <= 8) ausPosition(e.clientX);
        tippStart = null;
        loslassen();
      });
      zug.addEventListener("pointercancel", function () { tippStart = null; loslassen(); });
      griff.addEventListener("keydown", function (e) {
        var schritt = e.shiftKey ? 50 : 10;
        var neu = null;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") neu = breite + schritt;
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") neu = breite - schritt;
        if (e.key === "PageUp") neu = breite + 100;
        if (e.key === "PageDown") neu = breite - 100;
        if (e.key === "Home") neu = MIN;
        if (e.key === "End") neu = MAX;
        if (neu !== null) { e.preventDefault(); breiteSetzen(neu); }
      });
    }

    /* ?referenz=cafe in der Adresse wählt die Referenz vor, so lässt sich ein Link auf eine bestimmte Vorführung schicken */
    var gewuenscht = new URLSearchParams(window.location.search).get("referenz");
    var start = (gewuenscht && wurzel.querySelector('.projekt-wahl[data-slug="' + gewuenscht.replace(/[^a-z-]/g, "") + '"]')) || wurzel.querySelector('.projekt-wahl[aria-selected="true"]') || projektKnoepfe[0];
    if (!start) start = wurzel.querySelector("[data-slug]");
    if (!projektKnoepfe.length && start) {
      aktiv = projektDaten(start);
      aufgabenZeigen();
    }
    if (projektKnoepfe.length) waehlen(start, false); else massstab();

    /* Erst laden, wenn die Bühne in der Nähe des Bildschirms ist UND sich der Besucher bewegt hat
       (Maus, Scrollen, Tippen, Tastatur). Bis dahin zeigt sie das Vorschaubild. So bleibt die Seite
       beim ersten Aufbau leicht, denn die Vorführung ist eine ganze zweite Website. */
    var inNaehe = false, bewegt = false;
    function vielleichtLaden() {
      if (inNaehe && bewegt && !sichtbar) { sichtbar = true; laden(); }
    }
    ["pointermove", "pointerdown", "keydown", "scroll", "wheel", "touchstart"].forEach(function (ereignis) {
      window.addEventListener(ereignis, function () { bewegt = true; vielleichtLaden(); }, { once: true, passive: true });
    });
    if ("IntersectionObserver" in window) {
      var beobachter = new IntersectionObserver(function (eintraege) {
        eintraege.forEach(function (e) {
          if (e.isIntersecting) { inNaehe = true; vielleichtLaden(); if (sichtbar) beobachter.disconnect(); }
        });
      }, { rootMargin: "150px 0px" });
      beobachter.observe(buehne);
    } else {
      inNaehe = true;
    }

    window.addEventListener("resize", function () {
      clearTimeout(rahmenTimer);
      rahmenTimer = setTimeout(function () {
        massstab();
      }, 120);
    });
  });

  /* ---------- Anfrageformular ---------- */
  var form = document.getElementById("anfrageformular");
  if (form) {
    var status = form.querySelector(".form-status");
    var frageLabel = form.querySelector("#frage-text");
    var tokenFeld = form.querySelector('input[name="formular_token"]');
    var senden = form.querySelector('button[type="submit"]');
    var sendet = false;

    var meldungen = {
      ok: "Danke, Ihre Anfrage ist angekommen. Ich melde mich so bald wie möglich bei Ihnen.",
      fehler: "Die Anfrage konnte nicht gesendet werden. Bitte prüfen Sie die Felder oder schreiben Sie mir direkt eine E-Mail.",
      zuviel: "Gerade kommen zu viele Anfragen an. Bitte versuchen Sie es später noch einmal oder rufen Sie mich an.",
      frage: "Die Antwort auf die Sicherheitsfrage stimmt nicht. Hier ist eine neue Frage.",
      token: "Die Seite war zu lange offen. Hier ist eine neue Sicherheitsfrage, bitte noch einmal senden.",
      netz: "Keine Verbindung zum Server. Bitte versuchen Sie es noch einmal oder schreiben Sie mir direkt eine E-Mail."
    };

    function zeige(art, text) {
      status.hidden = false;
      status.className = "form-status " + (art === "ok" ? "ok" : "fehler");
      status.textContent = text;
      status.focus();
    }

    function tokenHolen() {
      return fetch(form.getAttribute("data-token-url"), { headers: { Accept: "application/json" }, cache: "no-store" })
        .then(function (r) { if (!r.ok) throw new Error("token"); return r.json(); })
        .then(function (d) {
          tokenFeld.value = d.token || "";
          if (frageLabel && d.frage) frageLabel.textContent = d.frage;
        })
        .catch(function () {
          if (frageLabel) frageLabel.textContent = "Sicherheitsfrage konnte nicht geladen werden. Bitte Seite neu laden.";
        });
    }
    tokenHolen();

    var pruefungen = {
      name: function (v) { return v.trim() ? "" : "Bitte geben Sie Ihren Namen an."; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Bitte geben Sie eine gültige E-Mail-Adresse an, zum Beispiel name@betrieb.de."; },
      telefon: function (v) {
        var rueckruf = form.elements.rueckruf && form.elements.rueckruf.value;
        if (!v.trim()) return rueckruf ? "Für den Rückruf brauche ich Ihre Telefonnummer." : "";
        return /^[0-9+()\/\s-]{6,40}$/.test(v.trim()) ? "" : "Bitte nur Ziffern, Leerzeichen und + ( ) / - verwenden.";
      },
      website: function (v) { return !v.trim() || /^(https?:\/\/)?[a-z0-9äöü.-]+\.[a-z]{2,}(\/\S*)?$/i.test(v.trim()) ? "" : "Bitte die Adresse so angeben: www.ihr-betrieb.de"; },
      nachricht: function (v) { return v.trim() ? "" : "Bitte schreiben Sie kurz, worum es geht."; },
      antwort: function (v) { return /^\s*-?\d+\s*$/.test(v) ? "" : "Bitte die Sicherheitsfrage mit einer Zahl beantworten."; },
      datenschutz: function (v, el) { return el.checked ? "" : "Bitte bestätigen Sie, dass Sie die Datenschutzerklärung gelesen haben."; }
    };

    function feldPruefen(el) {
      var regel = pruefungen[el.name];
      if (!regel) return true;
      var meldung = regel(el.value, el);
      var ausgabe = document.getElementById(el.name + "-fehler");
      if (ausgabe) ausgabe.textContent = meldung;
      if (meldung) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
      return !meldung;
    }

    Object.keys(pruefungen).forEach(function (n) {
      var el = form.elements[n];
      if (!el) return;
      el.addEventListener("blur", function () { if (el.value || el.type === "checkbox") feldPruefen(el); });
      el.addEventListener("input", function () { if (el.getAttribute("aria-invalid")) feldPruefen(el); });
    });

    /* Rückruf gewählt oder abgewählt: Telefon gleich neu prüfen, wenn dort schon ein Hinweis steht */
    if (form.elements.rueckruf && form.elements.telefon) {
      form.elements.rueckruf.addEventListener("change", function () {
        if (form.elements.telefon.getAttribute("aria-invalid") || form.elements.rueckruf.value) feldPruefen(form.elements.telefon);
      });
    }

    /* Senden erst, wenn alle Pflichtfelder stimmen. aria-disabled statt disabled: ein Klick zeigt dann
       trotzdem bei jedem Feld, was noch fehlt, und springt zum ersten. */
    var sendenHinweis = document.getElementById("senden-hinweis");
    function allesOk() {
      return Object.keys(pruefungen).every(function (n) {
        var el = form.elements[n];
        return !el || !pruefungen[n](el.value, el);
      });
    }
    function knopfStand() {
      var ok = allesOk();
      if (ok) senden.removeAttribute("aria-disabled"); else senden.setAttribute("aria-disabled", "true");
      if (sendenHinweis) sendenHinweis.hidden = ok;
    }
    form.addEventListener("input", knopfStand);
    form.addEventListener("change", knopfStand);
    form.addEventListener("reset", function () { window.setTimeout(knopfStand, 0); });
    knopfStand();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sendet) return;
      var erster = null;
      Object.keys(pruefungen).forEach(function (n) {
        var el = form.elements[n];
        if (el && !feldPruefen(el) && !erster) erster = el;
      });
      if (erster) { erster.focus(); return; }
      sendet = true;
      senden.disabled = true;
      senden.textContent = "Wird gesendet…";
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var s = d && d.status ? d.status : "fehler";
          if (s === "ok") {
            form.reset();
            tokenHolen();
          } else if (s === "frage" || s === "token") {
            form.elements.antwort.value = "";
            tokenHolen();
          }
          zeige(s, meldungen[s] || meldungen.fehler);
        })
        .catch(function () { zeige("fehler", meldungen.netz); })
        .then(function () {
          sendet = false;
          senden.disabled = false;
          senden.textContent = "Anfrage senden";
          knopfStand();
        });
    });

    var parameter = new URLSearchParams(window.location.search).get("status");
    if (parameter && meldungen[parameter]) zeige(parameter, meldungen[parameter]);
  }
})();

/* =====================================================================
   Premium-Elemente: Messwort im Kopfbereich, Funktionen zum Anfassen, Zahlen,
   mitlaufender Ablauf, Preisrechner, Auswahl ins Anfrageformular übernehmen.
   ===================================================================== */
(function () {
  "use strict";
  var ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Kopfbereich: Wörter wechseln einmal durch und bleiben bei "Ihren Betrieb" stehen ---------- */
  var wechsel = document.querySelector(".wechsel");
  if (wechsel) {
    var wort = wechsel.querySelector(".wechsel-wort");
    var mass = wechsel.querySelector(".wechsel-mass");
    var woerter = (wechsel.getAttribute("data-woerter") || "").split("|");
    var demos = (wechsel.getAttribute("data-demos") || "").split("|");
    /* Jede Branche in Schrift und Farbe ihrer Beispiel-Website, Rechner und Handy wechseln mit */
    var figur = document.querySelector(".held-bild");
    var geraete = {};
    try { geraete = JSON.parse((figur && figur.getAttribute("data-geraete")) || "{}"); } catch (f) { geraete = {}; }
    var bildRechner = figur && figur.querySelector(".rechner img");
    var bildHandy = figur && figur.querySelector(".handy img");
    var unterschrift = figur && figur.querySelector("figcaption");
    var SCHRIFT = { hof: '600 1em "W Fraunces"', cafe: '600 1em "W Garamond"', tischlerei: '700 1em "W Hanken"', fahrschule: '800 1em "W Jakarta"', blumen: '700 1em "W Bricolage"' };
    var TAKT = 3200;
    function messen() {
      var b = Math.round(wort.getBoundingClientRect().width);
      /* Das Band unterstreicht nur das Wort. Keine Pixelzahl, sonst wirkt ein kurzes Wort wie eine kleinere Website */
      mass.style.width = b + "px";
    }
    function bildLaden(info) {
      return new Promise(function (fertig) {
        var probe = new Image();
        probe.sizes = bildRechner ? bildRechner.sizes : "";
        probe.srcset = info.srcset;
        probe.src = info.src;
        if (probe.decode) probe.decode().then(fertig, fertig); else { probe.onload = fertig; probe.onerror = fertig; }
      });
    }
    function vorladen(slug) {
      var info = geraete[slug || "ende"];
      var warten = [];
      if (slug && SCHRIFT[slug] && document.fonts && document.fonts.load) warten.push(document.fonts.load(SCHRIFT[slug], woerter.join("")).catch(function () {}));
      if (info) { warten.push(bildLaden(info.rechner)); warten.push(bildLaden(info.handy)); }
      return Promise.all(warten);
    }
    function bildTauschen(basis, info) {
      if (!basis || !info || basis.getAttribute("src") === info.src) return;
      var neu = basis.cloneNode(false);
      neu.removeAttribute("fetchpriority");
      neu.className = "geraet-neu";
      neu.alt = "";
      neu.srcset = info.srcset;
      neu.src = info.src;
      basis.parentNode.appendChild(neu);
      requestAnimationFrame(function () { requestAnimationFrame(function () { neu.classList.add("an"); }); });
      setTimeout(function () {
        basis.srcset = info.srcset; basis.src = info.src; basis.alt = info.alt;
        var weg = function () { neu.remove(); };
        if (basis.decode) basis.decode().then(weg, weg); else weg();
      }, 900);
    }
    function zeigen(i) {
      var slug = demos[i] || "";
      return vorladen(slug).then(function () {
        wort.classList.add("raus");
        setTimeout(function () {
          wort.textContent = woerter[i];
          wort.className = "wechsel-wort rein" + (slug ? " w-" + slug : "");
          messen();
          var info = geraete[slug || "ende"];
          if (info) {
            bildTauschen(bildRechner, info.rechner);
            bildTauschen(bildHandy, info.handy);
            if (unterschrift) unterschrift.textContent = info.text;
          }
          setTimeout(function () { wort.classList.remove("rein"); }, 650);
        }, 350);
      });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(messen); else messen();
    window.addEventListener("resize", messen);
    if (!ruhig && woerter.length > 1) {
      /* Mit Vorspann erst loslegen, wenn er weg ist, sonst sieht niemand die ersten Wörter */
      var vorlauf = document.documentElement.classList.contains("mit-vorspann") ? 1700 : 600;
      var schritt = function (i) {
        zeigen(i).then(function () {
          if (i < woerter.length - 1) {
            vorladen(demos[i + 1]);
            setTimeout(function () { schritt(i + 1); }, TAKT);
          }
        });
      };
      setTimeout(function () { schritt(0); }, vorlauf);
    }
  }

  /* ---------- Helfer 1: Öffnungszeiten, die mitdenken (auch mit ausprobierter Uhrzeit) ---------- */
  document.querySelectorAll(".live-status").forEach(function (box) {
    var zeiten = JSON.parse(box.getAttribute("data-zeiten") || "{}");
    var text = box.querySelector(".live-text");
    var namen = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
    var karte = box.closest(".funktion");
    var tagWahl = karte && karte.querySelector("#probe-tag");
    var uhr = karte && karte.querySelector("#probe-uhr");
    var uhrWert = karte && karte.querySelector("#probe-uhr-wert");
    var zurueck = karte && karte.querySelector(".zeit-probe-jetzt");
    var probeZeit = null;
    function jetzt() {
      var teile = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", weekday: "short", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date());
      var tagKurz = teile.find(function (t) { return t.type === "weekday"; }).value.replace(".", "");
      var tag = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"].indexOf(tagKurz);
      var std = Number(teile.find(function (t) { return t.type === "hour"; }).value);
      var min = Number(teile.find(function (t) { return t.type === "minute"; }).value);
      return { tag: tag, zeit: std + min / 60 };
    }
    function zeigen() {
      var j = probeZeit || jetzt();
      var probe = !!probeZeit;
      box.querySelectorAll(".live-woche li").forEach(function (li) { li.classList.toggle("heute", Number(li.getAttribute("data-tag")) === j.tag); });
      var heute = zeiten[String(j.tag)];
      var vorne = probe ? namen[j.tag] + ", " + Math.floor(j.zeit) + " Uhr: " : "";
      if (heute && j.zeit >= heute[0] && j.zeit < heute[1]) {
        box.classList.add("offen");
        text.textContent = vorne + (probe ? "geöffnet bis " : "Jetzt geöffnet, heute bis ") + heute[1] + " Uhr";
        return;
      }
      box.classList.remove("offen");
      for (var n = 0; n < 8; n++) {
        var t = (j.tag + n) % 7;
        var z = zeiten[String(t)];
        if (!z) continue;
        if (n === 0 && j.zeit >= z[0]) continue;
        var wann = n === 0 ? (probe ? "am selben Tag" : "heute") : n === 1 ? (probe ? "am nächsten Tag" : "morgen") : "am " + namen[t];
        text.textContent = vorne + (probe ? "geschlossen. Wieder geöffnet " : "Gerade geschlossen. Wieder geöffnet ") + wann + " ab " + z[0] + " Uhr";
        return;
      }
    }
    function ausprobieren() {
      var h = Number(uhr.value);
      if (uhrWert) uhrWert.textContent = h + " Uhr";
      probeZeit = { tag: Number(tagWahl.value), zeit: h + 0.5 };
      if (zurueck) zurueck.hidden = false;
      zeigen();
    }
    if (tagWahl && uhr) {
      var j = jetzt();
      tagWahl.value = String(j.tag);
      uhr.value = String(Math.floor(j.zeit));
      if (uhrWert) uhrWert.textContent = Math.floor(j.zeit) + " Uhr";
      tagWahl.addEventListener("change", ausprobieren);
      uhr.addEventListener("input", ausprobieren);
      if (zurueck) {
        zurueck.hidden = true;
        zurueck.addEventListener("click", function () {
          probeZeit = null;
          var k = jetzt();
          tagWahl.value = String(k.tag);
          uhr.value = String(Math.floor(k.zeit));
          if (uhrWert) uhrWert.textContent = Math.floor(k.zeit) + " Uhr";
          zurueck.hidden = true;
          zeigen();
        });
      }
    }
    zeigen();
    setInterval(function () { if (!probeZeit) zeigen(); }, 60000);
  });

  /* ---------- Helfer 2: Kontaktformular, das beim Tippen prüft und zeigt, was beim Betrieb ankäme ---------- */
  var probe = document.getElementById("probe-mail");
  var mailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); };
  if (probe) {
    var hinweis = document.getElementById("probe-mail-hinweis");
    probe.addEventListener("input", function () {
      var v = probe.value.trim();
      hinweis.className = "probe-hinweis";
      if (!v) { hinweis.textContent = "Wird beim Tippen geprüft."; return; }
      if (v.indexOf("@") < 0) { hinweis.textContent = "Da fehlt noch das @."; hinweis.classList.add("fehlt"); return; }
      if (!mailOk(v)) { hinweis.textContent = "Nach dem @ fehlt noch etwas, zum Beispiel betrieb.de."; hinweis.classList.add("fehlt"); return; }
      hinweis.textContent = "Sieht gut aus.";
      hinweis.classList.add("gut");
    });
  }
  var probeForm = document.getElementById("probe-formular");
  if (probeForm) {
    var ergebnis = probeForm.parentNode.querySelector(".probe-ergebnis");
    probeForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = document.getElementById("probe-name").value.trim();
      var mail = document.getElementById("probe-mail").value.trim();
      var nachricht = document.getElementById("probe-text").value.trim();
      var fehlt = [];
      if (!name) fehlt.push("Ihr Name");
      if (!mailOk(mail)) fehlt.push("eine gültige E-Mail-Adresse");
      if (!nachricht) fehlt.push("ein paar Worte");
      ergebnis.textContent = "";
      ergebnis.hidden = false;
      ergebnis.classList.toggle("fehlt", fehlt.length > 0);
      if (fehlt.length) {
        var p = document.createElement("p");
        p.textContent = "Fast geschafft. Es fehlt noch: " + fehlt.join(", ") + ". Genau so freundlich sagt es Ihre Website Ihren Kunden.";
        ergebnis.appendChild(p);
        return;
      }
      var titel = document.createElement("p");
      titel.className = "probe-ergebnis-titel";
      titel.textContent = "So käme Ihre Nachricht beim Betrieb an:";
      var dl = document.createElement("dl");
      [["An", "die E-Mail-Adresse des Betriebs"], ["Von", name + " (" + mail + ")"], ["Nachricht", nachricht.slice(0, 300)]].forEach(function (z) {
        var dt = document.createElement("dt"); dt.textContent = z[0];
        var dd = document.createElement("dd"); dd.textContent = z[1];
        dl.appendChild(dt); dl.appendChild(dd);
      });
      var still = document.createElement("p");
      still.className = "probe-ergebnis-hinweis";
      still.textContent = "Das war nur eine Probe, gesendet wurde nichts.";
      ergebnis.appendChild(titel); ergebnis.appendChild(dl); ergebnis.appendChild(still);
    });
  }

  /* ---------- Helfer 3: echte Karte von Kiel, erst nach Klick (OpenStreetMap) ---------- */
  document.querySelectorAll(".karte-probe-knopf").forEach(function (k) {
    k.addEventListener("click", function () {
      var box = k.closest(".karte-probe");
      var rahmen = document.createElement("iframe");
      rahmen.title = "Karte von Kiel (OpenStreetMap), mit Maus oder Finger verschieben und vergrößern";
      rahmen.src = "https://www.openstreetmap.org/export/embed.html?bbox=10.105%2C54.305%2C10.170%2C54.340&layer=mapnik&marker=54.3233%2C10.1361";
      rahmen.className = "karte-rahmen";
      rahmen.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      /* Die Karte darf nur sich selbst steuern, nicht diese Seite umleiten */
      rahmen.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups");
      box.textContent = "";
      box.classList.add("geladen");
      box.appendChild(rahmen);
      var link = document.createElement("a");
      link.href = "https://www.openstreetmap.org/?mlat=54.3233&mlon=10.1361#map=14/54.3233/10.1361";
      link.target = "_blank";
      link.rel = "noopener";
      link.className = "karte-gross";
      link.textContent = "Größere Karte öffnen";
      box.appendChild(link);
    });
  });

  /* ---------- Zahlen zählen einmal hoch, wenn sie sichtbar werden ---------- */
  var zaehler = document.querySelectorAll("[data-zaehlen]");
  if (zaehler.length && !ruhig && "IntersectionObserver" in window) {
    var beob = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) {
        if (!e.isIntersecting) return;
        beob.unobserve(e.target);
        var el = e.target, ziel = Number(el.getAttribute("data-zaehlen")), von = Number(el.getAttribute("data-von") || 0), start = null;
        function schritt(t) {
          if (start === null) start = t;
          var p = Math.min(1, (t - start) / 900);
          var w = 1 - Math.pow(1 - p, 3);
          el.textContent = String(Math.round(von + (ziel - von) * w));
          if (p < 1) requestAnimationFrame(schritt);
        }
        requestAnimationFrame(schritt);
      });
    }, { threshold: 0.6 });
    zaehler.forEach(function (z) { beob.observe(z); });
  }

  /* ---------- Ablauf: aktiver Schritt und Maßband links ---------- */
  var schritte = document.querySelectorAll(".ablauf-raster .ablauf li");
  var fuell = document.querySelector(".ablauf-band-fuell");
  var nummer = document.querySelector(".ablauf-band-text b");
  if (schritte.length && "IntersectionObserver" in window) {
    var ablaufBeob = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) {
        if (!e.isIntersecting) return;
        var idx = Array.prototype.indexOf.call(schritte, e.target);
        schritte.forEach(function (s, k) { s.classList.toggle("aktiv", k === idx); });
        if (fuell) fuell.style.width = ((idx + 1) / schritte.length) * 100 + "%";
        if (nummer) nummer.textContent = String(idx + 1);
      });
    }, { rootMargin: "-45% 0px -45% 0px" });
    schritte.forEach(function (s) { ablaufBeob.observe(s); });
  }

  /* ---------- Preisrechner ---------- */
  var rechner = document.getElementById("preisrechner");
  if (rechner) {
    var summe = rechner.querySelector('output[name="summe"]');
    var monat = rechner.querySelector(".rechner-monat");
    var anfragen = rechner.querySelector(".rechner-anfragen");
    var zahlFormat = new Intl.NumberFormat("de-DE");
    function rechnen() {
      var paket = rechner.querySelector('input[name="paket"]:checked');
      var von = Number(paket.getAttribute("data-von"));
      var bisWert = paket.getAttribute("data-bis");
      var bis = bisWert ? Number(bisWert) : null;
      var auswahl = [paket.parentNode.querySelector("b").textContent];
      var extra = 0;
      rechner.querySelectorAll('input[name="extra"]:checked').forEach(function (x) {
        extra += Number(x.getAttribute("data-preis"));
        auswahl.push(x.value);
      });
      var seitenFeld = rechner.querySelector('input[name="seiten"]');
      var seiten = Math.max(0, Math.min(40, Math.round(Number(seitenFeld.value) || 0)));
      if (seiten > 0) { extra += seiten * (Number(seitenFeld.getAttribute("data-preis")) || 15); auswahl.push("Inhalte übernehmen (" + seiten + " Seiten)"); }
      var text = bis === null ? "ab " + zahlFormat.format(von + extra) + " €" : zahlFormat.format(von + extra) + " bis " + zahlFormat.format(bis + extra) + " €";
      summe.textContent = text;
      var wartungFeld = rechner.querySelector('input[name="wartung"]');
      var wartung = wartungFeld.checked;
      monat.textContent = wartung ? wartungFeld.getAttribute("data-text") : "";
      if (wartung) auswahl.push("Wartung");
      /* Funktionen auf Anfrage: ohne Preis, aber mit in der Anfrage */
      var sonder = [];
      rechner.querySelectorAll('input[name="anfrage"]:checked').forEach(function (x) { sonder.push(x.value); });
      var sonderText = rechner.querySelector(".rechner-sonder-text");
      if (sonderText) sonderText.textContent = sonder.length ? "dazu auf Anfrage: " + sonder.join(", ") : "";
      var anfrageTeil = sonder.length ? "; auf Anfrage: " + sonder.join(", ") : "";
      anfragen.href = "/kontakt.html?auswahl=" + encodeURIComponent(auswahl.join(", ") + " (Rahmen " + text + ")" + anfrageTeil);
    }
    /* ?paket=0 bis 4 aus dem Wegweiser wählt das Paket vor */
    var vorwahl = new URLSearchParams(window.location.search).get("paket");
    if (vorwahl !== null && /^[0-4]$/.test(vorwahl)) {
      var wahl = rechner.querySelector('input[name="paket"][value="' + vorwahl + '"]');
      if (wahl) wahl.checked = true;
    }
    rechner.addEventListener("change", rechnen);
    rechner.addEventListener("input", rechnen);
    rechner.addEventListener("submit", function (e) { e.preventDefault(); });
    rechnen();
  }

  /* ---------- Auswahl aus dem Preisrechner ins Anfrageformular übernehmen ---------- */
  var nachricht = document.getElementById("nachricht");
  if (nachricht) {
    var auswahlText = new URLSearchParams(window.location.search).get("auswahl");
    if (auswahlText && !nachricht.value) {
      nachricht.value = "Meine Auswahl aus dem Preisrechner: " + auswahlText.slice(0, 700) + "\n\n";
    }
    var checkText = new URLSearchParams(window.location.search).get("check");
    if (checkText && !nachricht.value) {
      nachricht.value = "Mein Ergebnis aus dem Website-Check: " + checkText.slice(0, 700) + "\n\n";
    }
  }

  /* ---------- Website-Check: zählt offene Punkte, zeigt das passende Ergebnis (08.12.2026) ---------- */
  var test = document.getElementById("selbsttest");
  if (test) {
    var anzahl = parseInt(test.getAttribute("data-anzahl"), 10) || 0;
    var stand = test.querySelector(".st-stand");
    var skala = test.querySelector(".st-skala");
    var urteile = test.querySelectorAll(".st-urteil");
    var neuKnopf = test.querySelector(".st-neu");
    var auswerten = function () {
      var beantwortet = 0, offen = [];
      test.querySelectorAll("fieldset").forEach(function (f) {
        var wahl = f.querySelector("input:checked");
        f.parentNode.classList.toggle("offen", !!wahl && wahl.value !== "ja");
        f.parentNode.classList.toggle("passt", !!wahl && wahl.value === "ja");
        if (!wahl) return;
        beantwortet++;
        if (wahl.value !== "ja") offen.push(f.getAttribute("data-befund"));
      });
      skala.setAttribute("data-stand", String(beantwortet));
      neuKnopf.hidden = beantwortet === 0;
      var fertig = beantwortet === anzahl;
      var stufe = offen.length === 0 ? "gut" : (offen.length <= 2 ? "mittel" : "neu");
      urteile.forEach(function (u) {
        var zeigen = fertig && u.getAttribute("data-stufe") === stufe;
        u.hidden = !zeigen;
        if (!zeigen) return;
        var liste = u.querySelector(".st-punkte");
        if (liste) {
          while (liste.firstChild) liste.removeChild(liste.firstChild);
          offen.forEach(function (text) { var li = document.createElement("li"); li.textContent = text; liste.appendChild(li); });
        }
        var link = u.querySelector(".st-anfragen");
        if (link) link.href = "/kontakt.html?check=" + encodeURIComponent(offen.length + " von " + anzahl + " Punkten offen: " + offen.join(", "));
      });
      if (beantwortet === 0) stand.textContent = "Noch keine Frage beantwortet.";
      else if (!fertig) stand.textContent = beantwortet + " von " + anzahl + " Fragen beantwortet, bisher " + (offen.length === 1 ? "1 offener Punkt" : offen.length + " offene Punkte") + ".";
      else stand.textContent = offen.length === 0 ? "Alle " + anzahl + " Punkte passen." : (offen.length === 1 ? "1 von " : offen.length + " von ") + anzahl + " Punkten " + (offen.length === 1 ? "ist" : "sind") + " offen.";
    };
    test.addEventListener("change", auswerten);
    test.addEventListener("reset", function () { setTimeout(auswerten, 0); });
    test.addEventListener("submit", function (e) { e.preventDefault(); });
    auswerten();
  }
})();

/* ---------- Vorspann und Ortszeit (26.11.2026) ---------- */
(function () {
  "use strict";
  /* Vorspann: Zahl misst mit dem Maßband die Breite des eigenen Bildschirms, danach wird er entfernt */
  var vorspann = document.querySelector(".vorspann");
  if (vorspann && document.documentElement.classList.contains("mit-vorspann")) {
    var zahl = vorspann.querySelector(".vorspann-zahl");
    var ziel = window.innerWidth;
    var start = performance.now() + 100;
    var dauer = 1000;
    /* Zahl nur etwa 12-mal pro Sekunde setzen: sieht gleich aus, kostet beim Laden aber kaum Rechenzeit */
    var zuletzt = 0;
    (function schritt(jetzt) {
      var t = Math.min(1, Math.max(0, (jetzt - start) / dauer));
      if (jetzt - zuletzt > 80 || t >= 1) {
        zuletzt = jetzt;
        zahl.textContent = Math.round(ziel * (1 - Math.pow(1 - t, 3))) + " px";
      }
      if (t < 1) requestAnimationFrame(schritt);
    })(performance.now());
    var weg = function () { if (vorspann.isConnected) vorspann.remove(); };
    vorspann.addEventListener("animationend", function (e) { if (e.animationName === "vorspann-weg") weg(); });
    setTimeout(weg, 5000);
  } else if (vorspann) {
    vorspann.remove();
  }

  /* Ortszeit im Fuß, wie bei Agenturen mit Standort */
  var zeitZeile = document.querySelector(".fuss-zeit");
  var zeit = zeitZeile && zeitZeile.querySelector(".ortszeit");
  if (zeit && window.Intl) {
    var format = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit" });
    var setzen = function () { zeit.textContent = format.format(new Date()) + " Uhr"; };
    setzen();
    zeitZeile.hidden = false;
    setInterval(setzen, 20000);
  }
})();


/* ---------- Branchensuche über den Farbwelten (29.11.2026) ---------- */
(function () {
  "use strict";
  var wurzel = document.getElementById("farben");
  var datenEl = wurzel && wurzel.querySelector(".branchen-daten");
  if (!datenEl) return;
  var daten;
  try { daten = JSON.parse(datenEl.textContent); } catch (e) { return; }
  function q(s) { return wurzel.querySelector(s); }
  var suche = q(".branchen-suche"), eingabe = q("#branche-eingabe"), liste = q(".branche-vorschlaege");
  var ergebnis = q(".branche-ergebnis"), warum = q(".branche-warum"), demo = q(".branche-demo");
  var karten = wurzel.querySelectorAll(".fw-wahl"), alleZeile = q(".fw-alle-zeile"), alleKnopf = q(".fw-alle");
  var chips = wurzel.querySelectorAll(".branche-chip");
  var hinweis = q(".branche-hinweis"), HINWEIS = hinweis.textContent;
  var v = { betrieb: q(".fv-betrieb"), band: q(".fv-band"), titel: q(".fv-titel"), text: q(".fv-text"), knopf: q(".fv-knopf"), karten: wurzel.querySelectorAll(".fv-karten b") };
  var alle = [];
  karten.forEach(function (k) { alle.push(k.getAttribute("data-fw")); });

  function norm(t) {
    return t.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/é/g, "e").replace(/[^a-z0-9]/g, "");
  }
  /* Grobe Form: Umlaute ohne e und ohne Endung, damit "Zahnärztin" den "Zahnarzt" und "Tischlereien" die "Tischlerei" findet */
  function grob(t) {
    var g = t.toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss").replace(/é/g, "e").replace(/[^a-z0-9]/g, "");
    return g.length > 5 ? g.replace(/(innen|in|en|er|e|n|s)$/, "") : g;
  }
  var eintraege = [];
  daten.gruppen.forEach(function (g) {
    g.begriffe.forEach(function (b) { eintraege.push({ g: g, b: b, n: norm(b), r: grob(b) }); });
    eintraege.push({ g: g, b: g.titel, n: norm(g.titel), r: grob(g.titel) });
  });
  /* Treffer: Anfang des Begriffs zählt am meisten, dann "Bäckereien" findet "Bäckerei", dann irgendwo im Wort */
  function finden(text) {
    var n = norm(text), r = grob(text);
    if (n.length < 2) return [];
    var treffer = [];
    eintraege.forEach(function (e) {
      var p = 0;
      if (e.n.indexOf(n) === 0 || (r.length >= 3 && e.r.indexOf(r) === 0)) p = 3;
      else if ((n.indexOf(e.n) === 0 && e.n.length >= 4) || (r.indexOf(e.r) === 0 && e.r.length >= 4)) p = 2;
      else if (n.length >= 3 && e.n.indexOf(n) > 0) p = 1;
      if (p) treffer.push({ e: e, p: p });
    });
    treffer.sort(function (a, b) { return b.p - a.p || a.e.b.length - b.e.b.length; });
    var gesehen = {};
    return treffer.filter(function (t) { if (gesehen[t.e.g.k]) return false; gesehen[t.e.g.k] = true; return true; })
      .slice(0, 6).map(function (t) { return t.e; });
  }

  function zeigeNur(fws) {
    var reihe = {};
    fws.forEach(function (k, i) { reihe[k] = i; });
    karten.forEach(function (k) {
      var kenn = k.getAttribute("data-fw");
      var an = Object.prototype.hasOwnProperty.call(reihe, kenn);
      k.hidden = !an;
      k.style.order = an ? String(reihe[kenn]) : "";
    });
    alleZeile.hidden = fws.length >= karten.length;
    var gewaehlt = q(".fw-liste input:checked");
    if (!gewaehlt || gewaehlt.closest(".fw-wahl").hidden) waehle(fws[0]);
  }
  /* Farbwelt per Skript wählen und change auslösen, damit die Vorschau umfärbt */
  function waehle(kenn) {
    var inp = q("#fw-" + kenn);
    if (!inp) return;
    inp.checked = true;
    inp.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function texte(b) {
    v.betrieb.textContent = b.betrieb; v.band.textContent = b.band; v.titel.textContent = b.titel;
    v.text.textContent = b.text; v.knopf.textContent = b.knopf;
    v.karten.forEach(function (el, i) { if (b.karten[i]) el.textContent = b.karten[i]; });
  }
  function listeZu() { liste.hidden = true; }

  function gruppeWaehlen(g, begriff) {
    hinweis.textContent = HINWEIS;
    zeigeNur(g.fw);
    waehle(g.fw[0]);
    texte(g.bsp);
    warum.textContent = "";
    var b = document.createElement("b");
    b.textContent = (begriff || g.titel) + ": ";
    warum.appendChild(b);
    warum.appendChild(document.createTextNode(g.warum + " Dazu passen " + g.fw.length + " Farbwelten, die erste ist schon ausgewählt."));
    if (g.demo) {
      var a = demo.querySelector("a");
      a.href = g.demo.url;
      a.textContent = "Beispiel-Website aus dieser Branche ansehen: " + g.demo.name;
      demo.hidden = false;
    } else {
      demo.hidden = true;
    }
    ergebnis.hidden = false;
    chips.forEach(function (c) { c.setAttribute("aria-pressed", c.getAttribute("data-gruppe") === g.k ? "true" : "false"); });
    listeZu();
  }

  function vorschlaegeZeigen() {
    var t = eingabe.value.trim();
    liste.textContent = "";
    hinweis.textContent = HINWEIS;
    if (norm(t).length < 2) { listeZu(); return; }
    var treffer = finden(t);
    if (!treffer.length) {
      /* Kein Treffer: keine Klappliste, die über den Knöpfen liegt, sondern ein Satz darunter */
      listeZu();
      if (norm(t).length >= 3) {
        hinweis.textContent = "Für diese Branche gibt es keine feste Zuordnung. Unten sehen Sie alle Farbwelten, oder wählen Sie eine häufige Branche:";
        zeigeNur(alle);
        texte(daten.standard);
        ergebnis.hidden = true;
        chips.forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
      }
      return;
    }
    treffer.forEach(function (e) {
      var li = document.createElement("li");
      var knopf = document.createElement("button");
      knopf.type = "button";
      knopf.textContent = e.b;
      if (e.b !== e.g.titel) { var s = document.createElement("span"); s.textContent = e.g.titel; knopf.appendChild(s); }
      knopf.addEventListener("click", function () { eingabe.value = e.b; gruppeWaehlen(e.g, e.b); });
      li.appendChild(knopf);
      liste.appendChild(li);
    });
    liste.hidden = false;
  }

  suche.hidden = false;
  chips.forEach(function (c) {
    c.setAttribute("aria-pressed", "false");
    c.addEventListener("click", function () {
      var g = daten.gruppen.filter(function (x) { return x.k === c.getAttribute("data-gruppe"); })[0];
      if (g) { eingabe.value = c.textContent; gruppeWaehlen(g, c.textContent); }
    });
  });
  eingabe.addEventListener("input", vorschlaegeZeigen);
  eingabe.addEventListener("keydown", function (e) {
    var erster = liste.querySelector("button");
    if (e.key === "ArrowDown" && erster && !liste.hidden) { e.preventDefault(); erster.focus(); }
    if (e.key === "Enter") { e.preventDefault(); if (erster && !liste.hidden) erster.click(); }
    if (e.key === "Escape") listeZu();
  });
  liste.addEventListener("keydown", function (e) {
    var knoepfe = Array.prototype.slice.call(liste.querySelectorAll("button"));
    var i = knoepfe.indexOf(document.activeElement);
    if (e.key === "ArrowDown" && i < knoepfe.length - 1) { e.preventDefault(); knoepfe[i + 1].focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); if (i > 0) knoepfe[i - 1].focus(); else eingabe.focus(); }
    if (e.key === "Escape") { listeZu(); eingabe.focus(); }
  });
  document.addEventListener("click", function (e) { if (!e.target.closest || !e.target.closest(".branche-feld")) listeZu(); });
  alleKnopf.addEventListener("click", function () { zeigeNur(alle); });
  texte(daten.standard);
  zeigeNur(daten.start);
})();

/* ---------- Farbwelten: gewählte Farbwelt als Attribut, damit CSS die Vorschau umfärbt (auch ohne Branchensuche) ---------- */
(function () {
  "use strict";
  document.querySelectorAll(".farbwelten").forEach(function (fw) {
    function setzen() { var c = fw.querySelector('.fw-liste input:checked'); if (c) fw.setAttribute("data-fw", c.value); }
    fw.addEventListener("change", setzen);
    setzen();
  });
})();

/* ---------- Farbwelten am Handy: wischen, die Karte in der Mitte ist gewählt, Pfeile und Zähler darunter ---------- */
(function () {
  "use strict";
  if (!window.matchMedia) return;
  var mq = window.matchMedia("(max-width: 1000px)");
  var ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".farbwelten").forEach(function (fw) {
    var liste = fw.querySelector(".fw-liste"), st = fw.querySelector(".fw-steuerung");
    if (!liste || !st) return;
    var zurueck = st.querySelector(".fw-zurueck"), vor = st.querySelector(".fw-vor"), zaehler = st.querySelector(".fw-zaehler");
    var an = false, warten = 0, vonHand = false;
    function sichtbare() {
      return Array.prototype.filter.call(liste.querySelectorAll(".fw-wahl"), function (k) { return !k.hidden; })
        .sort(function (a, b) { return a.getBoundingClientRect().left - b.getBoundingClientRect().left; });
    }
    function aktiv() { var c = liste.querySelector("input:checked"); return c ? c.closest(".fw-wahl") : null; }
    function mitte(k, weich) {
      if (!k) return;
      var lr = liste.getBoundingClientRect(), kr = k.getBoundingClientRect();
      liste.scrollTo({ left: liste.scrollLeft + (kr.left + kr.width / 2) - (lr.left + lr.width / 2), behavior: weich && !ruhig ? "smooth" : "auto" });
    }
    function anzeigen() {
      var ks = sichtbare(), i = ks.indexOf(aktiv());
      zaehler.textContent = (i + 1) + " von " + ks.length;
      zurueck.disabled = i <= 0;
      vor.disabled = i < 0 || i >= ks.length - 1;
    }
    function waehle(k) {
      var inp = k && k.querySelector("input");
      if (!inp || inp.checked) return;
      inp.checked = true;
      inp.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function amNaechsten() {
      var lr = liste.getBoundingClientRect(), m = lr.left + lr.width / 2, best = null, abstand = Infinity;
      sichtbare().forEach(function (k) {
        var r = k.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - m);
        if (d < abstand) { abstand = d; best = k; }
      });
      return best;
    }
    function einschalten() {
      an = mq.matches;
      liste.classList.toggle("wischen", an);
      st.hidden = !an;
      if (an) { anzeigen(); mitte(aktiv(), false); }
    }
    liste.addEventListener("scroll", function () {
      if (!an) return;
      clearTimeout(warten);
      warten = setTimeout(function () {
        var k = amNaechsten();
        if (k && k !== aktiv()) { vonHand = true; waehle(k); vonHand = false; }
      }, 120);
    }, { passive: true });
    liste.addEventListener("change", function () {
      if (!an) return;
      anzeigen();
      if (!vonHand) mitte(aktiv(), true);
    });
    zurueck.addEventListener("click", function () { var ks = sichtbare(), i = ks.indexOf(aktiv()); if (i > 0) waehle(ks[i - 1]); });
    vor.addEventListener("click", function () { var ks = sichtbare(), i = ks.indexOf(aktiv()); if (i < ks.length - 1) waehle(ks[i + 1]); });
    /* Die Branchensuche blendet Karten ein und aus: Zähler und Lage nachziehen */
    if ("MutationObserver" in window) {
      new MutationObserver(function () { if (an) { anzeigen(); mitte(aktiv(), false); } })
        .observe(liste, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
    }
    if (mq.addEventListener) mq.addEventListener("change", einschalten);
    einschalten();
  });
})();

/* ---------- Helle und dunkle Ansicht (08.12.2026). thema.js setzt data-thema schon vor dem ersten Bild. ---------- */
(function () {
  var wurzel = document.documentElement;
  var knoepfe = document.querySelectorAll(".thema-knopf");
  var farbe = document.querySelector('meta[name="theme-color"]');
  function setzen(dunkel, merken) {
    wurzel.setAttribute("data-thema", dunkel ? "dunkel" : "hell");
    knoepfe.forEach(function (k) { k.setAttribute("aria-pressed", dunkel ? "true" : "false"); k.hidden = false; });
    if (farbe) farbe.setAttribute("content", dunkel ? "#383e42" : "#ffffff");
    if (merken) { try { window.localStorage.setItem("dms-thema", dunkel ? "dunkel" : "hell"); } catch (e) { /* dann gilt die Wahl nur für diese Seite */ } }
  }
  setzen(wurzel.getAttribute("data-thema") === "dunkel", false);
  knoepfe.forEach(function (k) {
    k.addEventListener("click", function () { setzen(wurzel.getAttribute("data-thema") !== "dunkel", true); });
  });
})();

/* Vorschau auf GitHub: Das Anfrageformular sendet nichts, es zeigt einen Hinweis */
(function () {
  var form = document.getElementById("anfrageformular");
  if (!form) return;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    var status = form.querySelector(".form-status");
    if (status) {
      status.hidden = false;
      status.textContent = "Das ist die Vorschau der Website, hier wird nichts gesendet. Erreichen Sie mich am schnellsten per Telefon oder WhatsApp.";
      status.className = "form-status ok";
      status.focus();
    }
  }, true);
})();
