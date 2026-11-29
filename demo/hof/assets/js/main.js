/* Hof Kiebitzaue (Beispiel-Website) – Website-Skript
   Kein Tracking, keine externen Bibliotheken. Externe Inhalte (Karte) nur nach Einwilligung. */
(function () {
  "use strict";

  var CONSENT_KEY = "kb-consent";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function store(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* Speicher gesperrt */ }
  }
  function read(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function forget(key) {
    try { window.localStorage.removeItem(key); } catch (e) { /* Speicher gesperrt */ }
  }

  /* ---------- Kopfzeile: deckend ab dem Scrollen ---------- */
  var header = document.querySelector(".site-header");
  if (header && document.body.classList.contains("has-transparent-header")) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 40);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Mobiles Menü ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.querySelector(".mobile-menu");
  if (toggle && menu) {
    var setMenu = function (open) {
      menu.classList.toggle("is-open", open);
      document.body.classList.toggle("nav-open", open);
      document.body.classList.toggle("is-locked", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Menü schließen" : "Menü öffnen");
      menu.setAttribute("aria-hidden", open ? "false" : "true");
    };
    toggle.addEventListener("click", function () {
      setMenu(!menu.classList.contains("is-open"));
    });
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) {
        setMenu(false);
        toggle.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 900 && menu.classList.contains("is-open")) setMenu(false);
    });
  }

  /* ---------- Lightbox ---------- */
  var tiles = document.querySelectorAll(".tile[data-full]");
  if (tiles.length) {
    var box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Bildansicht");
    box.innerHTML =
      '<button type="button" class="lightbox-close">Schließen</button>' +
      '<img src="" alt="">' +
      '<p class="lightbox-caption"></p>';
    document.body.appendChild(box);

    var lbImg = box.querySelector("img");
    var lbCaption = box.querySelector(".lightbox-caption");
    var lbClose = box.querySelector(".lightbox-close");
    var lastFocus = null;

    var openBox = function (tile) {
      var img = tile.querySelector("img");
      lastFocus = tile;
      lbImg.src = tile.getAttribute("data-full") || img.src;
      lbImg.alt = img ? img.alt : "";
      lbCaption.textContent = tile.getAttribute("data-caption") || (img ? img.alt : "");
      box.classList.add("is-open");
      document.body.classList.add("is-locked");
      lbClose.focus();
    };
    var closeBox = function () {
      box.classList.remove("is-open");
      document.body.classList.remove("is-locked");
      if (lastFocus) lastFocus.focus();
    };

    tiles.forEach(function (tile) {
      tile.addEventListener("click", function () { openBox(tile); });
    });
    lbClose.addEventListener("click", closeBox);
    box.addEventListener("click", function (e) { if (e.target === box) closeBox(); });
    document.addEventListener("keydown", function (e) {
      if (!box.classList.contains("is-open")) return;
      if (e.key === "Escape") closeBox();
      if (e.key === "Tab") {
        e.preventDefault();
        lbClose.focus();
      }
    });
  }

  /* ---------- Zahlen hochzählen ---------- */
  var values = document.querySelectorAll(".stat .value[data-count]");
  if (values.length && !reduceMotion && "IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        observer.unobserve(el);
        var target = parseFloat(el.getAttribute("data-count"));
        var suffix = el.getAttribute("data-suffix") || "";
        var separator = el.getAttribute("data-separator") === "true";
        var duration = 1100;
        var start = null;
        var format = function (n) {
          var rounded = Math.round(n);
          return separator ? rounded.toLocaleString("de-DE") : String(rounded);
        };
        var step = function (ts) {
          if (start === null) start = ts;
          var progress = Math.min((ts - start) / duration, 1);
          var eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = format(target * eased) + suffix;
          if (progress < 1) requestAnimationFrame(step);
          else el.textContent = format(target) + suffix;
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    values.forEach(function (el) { observer.observe(el); });
  }

  /* ---------- Einwilligung: Hinweis mit Sperre, Karte erst nach Zustimmung ----------
     Gespeichert wird nur die Auswahl ("all" oder "essential") im lokalen Speicher.
     Solange der Hinweis offen ist, ist der Rest der Seite gesperrt (inert, kein Scrollen).
     Ausgenommen sind Seiten mit data-consent-free im body-Tag (Impressum, Datenschutz,
     Nutzungsbedingungen), die muss man auch ohne Auswahl lesen können. */
  var choice = read(CONSENT_KEY);
  if (choice !== "all" && choice !== "essential") choice = null;

  var consentFree = document.body.hasAttribute("data-consent-free");
  var mapFrames = document.querySelectorAll(".map-frame[data-map-src]");
  var dialog = null;
  var dialogReturnFocus = null;
  var inertParts = [];
  var privacyLink = document.querySelector('.footer-legal a[href$="datenschutz.html"]');
  var privacyHref = privacyLink ? privacyLink.getAttribute("href") : "datenschutz.html";

  /* Statistik: erst nach Einwilligung. Trägt der Betrieb später eine
     datensparsame Lösung ein (z. B. Plausible oder Matomo), reicht die URL im html-Tag. */
  var analyticsStarted = false;
  function startAnalytics() {
    var endpoint = document.documentElement.getAttribute("data-analytics-src");
    if (!endpoint || analyticsStarted) return;
    analyticsStarted = true;
    var script = document.createElement("script");
    script.defer = true;
    script.src = endpoint;
    var site = document.documentElement.getAttribute("data-analytics-domain");
    if (site) script.setAttribute("data-domain", site);
    document.head.appendChild(script);
  }

  function loadMap(frame) {
    var url = frame.getAttribute("data-map-src");
    if (!url || frame.querySelector("iframe")) return;
    var iframe = document.createElement("iframe");
    iframe.src = url;
    iframe.loading = "lazy";
    iframe.title = "Karte der Gegend im Kölner Norden (Beispiel-Standort)";
    iframe.setAttribute("referrerpolicy", "no-referrer");
    frame.appendChild(iframe);
  }

  /* Karte nur bei Zustimmung. Wird später abgelehnt, verschwindet sie sofort wieder. */
  function updateMaps() {
    mapFrames.forEach(function (frame) {
      var gate = frame.querySelector(".map-consent");
      var note = frame.querySelector("[data-map-note]");
      var iframe = frame.querySelector("iframe");
      if (choice === "all") {
        loadMap(frame);
        if (gate) gate.hidden = true;
        return;
      }
      if (iframe) iframe.remove();
      if (gate) gate.hidden = false;
      if (note) {
        note.textContent = choice === "essential"
          ? "Du hast externe Inhalte abgelehnt, deshalb bleibt die Karte aus. Du kannst das hier jederzeit ändern."
          : "Die Karte wird erst geladen, wenn du externen Inhalten zustimmst.";
      }
    });
  }

  function setChoice(value) {
    choice = value;
    store(CONSENT_KEY, value);
    updateMaps();
    if (value === "all") startAnalytics();
    closeDialog();
  }

  function setPageInert(on) {
    if (on) {
      Array.prototype.forEach.call(document.body.children, function (el) {
        if (el === dialog || el.tagName === "SCRIPT" || el.inert) return;
        el.inert = true;
        inertParts.push(el);
      });
    } else {
      inertParts.forEach(function (el) { el.inert = false; });
      inertParts = [];
    }
  }

  function closeDialog() {
    if (!dialog) return;
    var old = dialog;
    dialog = null;
    old.classList.remove("is-open");
    document.documentElement.classList.remove("consent-open");
    setPageInert(false);
    window.setTimeout(function () { old.remove(); }, reduceMotion ? 0 : 300);
    if (dialogReturnFocus && dialogReturnFocus.focus) dialogReturnFocus.focus();
    dialogReturnFocus = null;
  }

  function openDialog() {
    if (dialog) return;
    var closable = choice !== null || consentFree;
    dialogReturnFocus = document.activeElement;

    var current = "";
    if (choice === "all") current = "Deine aktuelle Auswahl: akzeptiert.";
    else if (choice === "essential") current = "Deine aktuelle Auswahl: abgelehnt.";

    dialog = document.createElement("div");
    dialog.className = "consent-overlay";
    dialog.innerHTML =
      '<div class="consent-dialog" role="dialog" aria-modal="true" aria-labelledby="consent-title" aria-describedby="consent-text">' +
      '<h2 id="consent-title">Cookies und externe Inhalte</h2>' +
      '<div id="consent-text">' +
      "<p>Diese Website setzt keine Tracking-Cookies und zeigt keine Werbung. Gespeichert wird nur deine Auswahl hier in deinem Browser.</p>" +
      "<p>Wenn du akzeptierst, laden wir auf der Kontaktseite die Karte von OpenStreetMap. Dabei wird deine IP-Adresse an den Kartendienst übertragen. " +
      "Wenn du ablehnst, bleibt die Karte aus. Deine Auswahl kannst du jederzeit im Fußbereich unter „Cookie-Einstellungen“ ändern.</p>" +
      '<p>Mehr dazu in der <a href="' + privacyHref + '">Datenschutzerklärung</a>.</p>' +
      (current ? '<p class="consent-current">' + current + "</p>" : "") +
      "</div>" +
      '<div class="consent-actions">' +
      '<button type="button" class="btn btn--sand" data-consent="essential">Ablehnen</button>' +
      '<button type="button" class="btn btn--sand" data-consent="all">Akzeptieren</button>' +
      "</div>" +
      (closable ? '<button type="button" class="consent-cancel" data-consent-cancel>Schließen ohne Änderung</button>' : "") +
      "</div>";
    document.body.appendChild(dialog);
    document.documentElement.classList.add("consent-open");
    setPageInert(true);

    var box = dialog.querySelector(".consent-dialog");
    dialog.querySelectorAll("[data-consent]").forEach(function (button) {
      button.addEventListener("click", function () { setChoice(button.getAttribute("data-consent")); });
    });
    var cancel = dialog.querySelector("[data-consent-cancel]");
    if (cancel) cancel.addEventListener("click", closeDialog);

    /* Tastatur: Tab bleibt im Dialog, Escape schließt nur, wenn schon eine Auswahl existiert */
    dialog.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && closable) {
        e.preventDefault();
        closeDialog();
        return;
      }
      if (e.key !== "Tab") return;
      var items = box.querySelectorAll("a[href], button");
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    var firstButton = box.querySelector("[data-consent]");
    if (firstButton) firstButton.focus();
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () { if (dialog) dialog.classList.add("is-open"); });
    });
  }

  /* Karte: der Knopf im Platzhalter ist die nachträgliche Zustimmung */
  mapFrames.forEach(function (frame) {
    var button = frame.querySelector("[data-load-map]");
    if (button) button.addEventListener("click", function () { setChoice("all"); });
  });

  /* Link "Cookie-Einstellungen" im Fußbereich jeder Seite (ohne JavaScript gäbe es nichts zu öffnen) */
  document.querySelectorAll(".footer-legal").forEach(function (nav) {
    var opener = document.createElement("button");
    opener.type = "button";
    opener.className = "footer-legal-button";
    opener.textContent = "Cookie-Einstellungen";
    opener.setAttribute("data-consent-open", "");
    nav.appendChild(opener);
  });
  document.querySelectorAll("[data-consent-open]").forEach(function (el) {
    el.hidden = false;
    el.addEventListener("click", openDialog);
  });

  updateMaps();
  if (choice === "all") startAnalytics();
  else if (choice === null && !consentFree) openDialog();

  /* ---------- Kontaktformular ---------- */
  var form = document.querySelector("form[data-contact-form]");
  if (form) {
    var status = form.querySelector(".form-status");
    var fields = form.querySelectorAll("[required]");
    var tokenField = form.querySelector('input[name="formular_token"]');
    var captchaField = form.querySelector("#antwort");
    var captchaLabel = form.querySelector("[data-frage]");
    var submitButton = form.querySelector('button[type="submit"]');
    var tokenUrl = form.getAttribute("data-token-url");
    var sending = false;

    var CONTACT_HINT = "Bitte versuch es noch einmal oder schreib uns direkt an post@hof-kiebitzaue.de.";

    var showStatus = function (kind, text) {
      if (!status) return;
      status.hidden = false;
      status.className = "form-status" + (kind ? " form-status--" + kind : "");
      status.textContent = text;
    };

    /* Die Meldung steht oben im Formular. Wer unten auf Senden gedrückt hat, soll sie sehen. */
    var scrollToStatus = function () {
      if (!status || !status.scrollIntoView) return;
      status.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
    };

    var setFieldError = function (field, message) {
      var row = field.closest(".form-row");
      var slot = row ? row.querySelector(".field-error") : null;
      if (slot) slot.textContent = message;
      field.setAttribute("aria-invalid", message ? "true" : "false");
    };

    /* Sicherheitsfrage und Token vom Server holen. Die Antwort steht nicht im HTML. */
    var loadToken = function () {
      if (!tokenUrl || !tokenField || !window.fetch) return Promise.resolve(false);
      return window.fetch(tokenUrl, { cache: "no-store", headers: { Accept: "application/json" } })
        .then(function (res) {
          if (!res.ok) throw new Error("token");
          return res.json();
        })
        .then(function (data) {
          if (!data || !data.token || !data.frage) throw new Error("token");
          tokenField.value = data.token;
          if (captchaLabel) captchaLabel.textContent = "Sicherheitsfrage: " + data.frage;
          if (captchaField) {
            captchaField.value = "";
            setFieldError(captchaField, "");
          }
          return true;
        })
        .catch(function () {
          tokenField.value = "";
          if (captchaLabel) captchaLabel.textContent = "Sicherheitsfrage (konnte nicht geladen werden)";
          return false;
        });
    };

    loadToken().then(function (ok) {
      if (!ok && tokenUrl) {
        showStatus("error", "Die Sicherheitsfrage konnte nicht geladen werden. Bitte lade die Seite neu oder ruf uns an unter 0221 4710 482.");
      }
    });

    /* Rückmeldung nach einem Absenden ohne JavaScript (send-contact.php leitet mit ?status= zurück) */
    var result = new URLSearchParams(window.location.search).get("status");
    if (result === "ok") {
      showStatus("ok", "Vorführung: Auf der echten Seite ginge die Nachricht jetzt an den Hof. Hier wurde nichts gesendet.");
    } else if (result === "zuviel") {
      showStatus("error", "Von deinem Anschluss kamen gerade mehrere Nachrichten. Bitte versuch es später noch einmal oder ruf uns an unter 0221 4710 482.");
    } else if (result === "fehler") {
      showStatus("error", "Das hat leider nicht geklappt. " + CONTACT_HINT);
    }

    var messageFor = function (field) {
      var value = field.value.trim();
      if (!value) return "Bitte ausfüllen.";
      if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(value)) {
        return "Bitte eine gültige E-Mail-Adresse angeben.";
      }
      if (field.name === "nachricht" && value.length < 10) {
        return "Bitte schreib uns ein paar Worte mehr.";
      }
      if (field.name === "antwort" && !/^\d{1,2}$/.test(value)) {
        return "Bitte eine Zahl eingeben.";
      }
      return "";
    };

    var checkField = function (field) {
      var message = messageFor(field);
      setFieldError(field, message);
      return !message;
    };

    form.setAttribute("novalidate", "novalidate");

    var handleAnswer = function (answer) {
      if (answer === "ok") {
        form.reset();
        fields.forEach(function (field) { setFieldError(field, ""); });
        loadToken();
        showStatus("ok", "Vorführung: Auf der echten Seite ginge die Nachricht jetzt an den Hof. Hier wurde nichts gesendet.");
        scrollToStatus();
      } else if (answer === "zuviel") {
        showStatus("error", "Von deinem Anschluss kamen gerade mehrere Nachrichten. Bitte versuch es später noch einmal oder ruf uns an unter 0221 4710 482.");
        scrollToStatus();
      } else if (answer === "frage") {
        loadToken().then(function () {
          if (captchaField) {
            setFieldError(captchaField, "Das Ergebnis stimmt nicht. Hier ist eine neue Frage.");
            captchaField.focus();
          }
          showStatus("error", "Bitte beantworte die Sicherheitsfrage noch einmal.");
        });
      } else if (answer === "token") {
        loadToken().then(function () {
          showStatus("error", "Die Sicherheitsfrage war abgelaufen. Bitte beantworte die neue Frage und sende noch einmal.");
          scrollToStatus();
        });
      } else {
        showStatus("error", "Das hat leider nicht geklappt. " + CONTACT_HINT);
        scrollToStatus();
      }
    };

    var send = function () {
      if (sending) return;
      sending = true;
      if (submitButton) submitButton.disabled = true;
      showStatus("", "Nachricht wird gesendet ...");

      window.fetch(form.getAttribute("action"), {
        method: "POST",
        body: new URLSearchParams(new FormData(form)),
        headers: { Accept: "application/json" }
      })
        .then(function (res) { return res.json(); })
        .then(function (data) { handleAnswer(data && data.status); })
        .catch(function () {
          showStatus("error", "Das hat leider nicht geklappt. " + CONTACT_HINT);
          scrollToStatus();
        })
        .then(function () {
          sending = false;
          if (submitButton) submitButton.disabled = false;
        });
    };

    form.addEventListener("submit", function (event) {
      var firstInvalid = null;
      fields.forEach(function (field) {
        if (!checkField(field) && !firstInvalid) firstInvalid = field;
      });

      if (firstInvalid) {
        event.preventDefault();
        showStatus("error", "Bitte schau dir die markierten Felder noch einmal an.");
        firstInvalid.focus();
        return;
      }

      /* Honigtopf: von Bots ausgefüllt, von Menschen nicht */
      var honey = form.querySelector(".hp input");
      if (honey && honey.value) {
        event.preventDefault();
        return;
      }

      /* Sehr alte Browser ohne fetch: normales Absenden mit Weiterleitung */
      if (!window.fetch || !window.FormData || !window.URLSearchParams) {
        showStatus("", "Nachricht wird gesendet ...");
        return;
      }

      event.preventDefault();
      send();
    });

    /* Beim Verlassen nur das eine Feld prüfen, und nur wenn schon etwas drinsteht */
    fields.forEach(function (field) {
      field.addEventListener("blur", function () {
        if (field.value.trim() !== "" || field.getAttribute("aria-invalid") === "true") checkField(field);
      });
      field.addEventListener("input", function () {
        if (field.getAttribute("aria-invalid") === "true") checkField(field);
      });
    });
  }

  /* ---------- Jahreszahl im Fußbereich ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
