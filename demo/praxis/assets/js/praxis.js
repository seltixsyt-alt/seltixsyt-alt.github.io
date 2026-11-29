/*
 * Beispiel-Website "Hausarztpraxis Lindenkamp" (die Praxis ist erfunden).
 * Menü, Öffnungsstatus mit Tagesleiste, Urlaubshinweis, Karte nach Klick, Rezeptbestellung.
 * Keine Cookies, kein Speicher im Browser, keine fremden Dienste ohne Klick.
 */
(function () {
  'use strict';
  document.documentElement.classList.remove('ohne-js');

  /* ---------- Menü ---------- */
  var menueKnopf = document.querySelector('.menue-knopf');
  var nav = document.getElementById('navigation');
  if (menueKnopf && nav) {
    var setzeMenue = function (offen) {
      nav.classList.toggle('offen', offen);
      menueKnopf.setAttribute('aria-expanded', String(offen));
    };
    menueKnopf.addEventListener('click', function () {
      var offen = menueKnopf.getAttribute('aria-expanded') !== 'true';
      setzeMenue(offen);
      if (offen) { var erster = nav.querySelector('a'); if (erster) erster.focus(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('offen')) { setzeMenue(false); menueKnopf.focus(); }
    });
  }

  /* ---------- Datum und Feiertage in Schleswig-Holstein ---------- */
  function zweistellig(n) { return (n < 10 ? '0' : '') + n; }
  function isoDatum(d) { return d.getFullYear() + '-' + zweistellig(d.getMonth() + 1) + '-' + zweistellig(d.getDate()); }
  function plusTage(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function ostersonntag(j) {
    var a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4;
    var f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(j, monat - 1, tag);
  }
  var feiertagCache = {};
  function feiertage(j) {
    if (feiertagCache[j]) return feiertagCache[j];
    var o = ostersonntag(j);
    var liste = [j + '-01-01', j + '-05-01', j + '-10-03', j + '-10-31', j + '-12-25', j + '-12-26',
      isoDatum(plusTage(o, -2)), isoDatum(plusTage(o, 1)), isoDatum(plusTage(o, 39)), isoDatum(plusTage(o, 50))];
    feiertagCache[j] = liste;
    return liste;
  }
  function minuten(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }
  function uhrzeit(t) { var p = t.split(':'); return +p[0] + (p[1] === '00' ? '' : ':' + p[1]); }
  var tagNamen = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

  /* ---------- Öffnungsstatus und Tagesleiste ---------- */
  var status = document.getElementById('status');
  if (status) {
    var woche = JSON.parse(status.getAttribute('data-woche') || '[]');   // Index 0 = Montag
    var zu = (status.getAttribute('data-zu') || '').split('/');
    var bereitschaft = status.getAttribute('data-bereitschaft') || '116117';

    var zeitenAm = function (d) {
      var iso = isoDatum(d), w = d.getDay();
      if (w === 0 || w === 6) return [];
      if (feiertage(d.getFullYear()).indexOf(iso) !== -1) return [];
      if (zu.length === 2 && iso >= zu[0] && iso <= zu[1]) return [];
      return (woche[w - 1] || []).filter(Boolean);
    };

    var jetzt = new Date();
    var nunMin = jetzt.getHours() * 60 + jetzt.getMinutes();
    var heute = zeitenAm(jetzt);
    var offenBis = null, naechste = null;
    heute.forEach(function (z) {
      if (nunMin >= minuten(z[0]) && nunMin < minuten(z[1])) offenBis = z[1];
      else if (!naechste && nunMin < minuten(z[0])) naechste = { tag: 0, d: jetzt, von: z[0] };
    });
    for (var n = 1; !offenBis && !naechste && n < 40; n++) {
      var d = plusTage(jetzt, n), z = zeitenAm(d);
      if (z.length) naechste = { tag: n, d: d, von: z[0][0] };
    }

    var zeile = status.querySelector('.status-zeile span:last-child');
    var text = status.querySelector('.status-text');
    if (offenBis) {
      status.classList.add('ist-offen');
      zeile.textContent = 'Jetzt geöffnet bis ' + uhrzeit(offenBis) + ' Uhr';
      text.textContent = 'Telefon und Anmeldung sind besetzt.';
    } else {
      var wann = '';
      if (naechste) {
        if (naechste.tag === 0) wann = 'heute ab ' + uhrzeit(naechste.von) + ' Uhr';
        else if (naechste.tag === 1) wann = 'morgen ab ' + uhrzeit(naechste.von) + ' Uhr';
        else wann = 'am ' + tagNamen[naechste.d.getDay()] + ', ' + naechste.d.getDate() + '.' + (naechste.d.getMonth() + 1) + '., ab ' + uhrzeit(naechste.von) + ' Uhr';
      }
      zeile.textContent = 'Jetzt geschlossen' + (wann ? ', wieder geöffnet ' + wann : '');
      text.textContent = 'Wenn Sie nicht bis dahin warten können: ärztlicher Bereitschaftsdienst ';
      var a = document.createElement('a');
      a.href = 'tel:' + bereitschaft.replace(/\s/g, '');
      a.textContent = bereitschaft;
      text.appendChild(a);
      text.appendChild(document.createTextNode('. Bei Lebensgefahr 112.'));
    }

    var leiste = status.querySelector('.leiste');
    if (leiste) {
      var start = 7 * 60, ende = 20 * 60, spanne = ende - start;
      var prozent = function (m) { return (Math.max(0, Math.min(spanne, m - start)) / spanne * 100).toFixed(2) + '%'; };
      heute.forEach(function (z) {
        var teil = document.createElement('span');
        teil.className = 'leiste-teil';
        teil.style.setProperty('--von', prozent(minuten(z[0])));
        teil.style.setProperty('--breit', ((minuten(z[1]) - minuten(z[0])) / spanne * 100).toFixed(2) + '%');
        leiste.appendChild(teil);
      });
      if (nunMin >= start && nunMin <= ende) {
        var marke = document.createElement('span');
        marke.className = 'leiste-jetzt';
        marke.style.setProperty('--jetzt', prozent(nunMin));
        leiste.appendChild(marke);
      }
      var beschreibung = status.querySelector('.leiste-text');
      if (beschreibung) {
        beschreibung.textContent = heute.length
          ? 'Heute geöffnet ' + heute.map(function (z) { return uhrzeit(z[0]) + ' bis ' + uhrzeit(z[1]) + ' Uhr'; }).join(' und ') + '.'
          : 'Heute ist die Praxis geschlossen.';
      }
    }
  }

  /* ---------- Heutigen Tag in der Sprechzeiten-Tabelle markieren ---------- */
  var wTag = new Date().getDay();
  document.querySelectorAll('.zeiten tr[data-tag="' + wTag + '"]').forEach(function (tr) { tr.classList.add('heute'); });

  /* ---------- Hinweise mit Ablaufdatum ---------- */
  var heuteIso = isoDatum(new Date());
  document.querySelectorAll('[data-bis]').forEach(function (el) {
    if (heuteIso >= el.getAttribute('data-bis')) el.hidden = true;
  });

  /* ---------- Karte erst nach Klick ---------- */
  var karteKnopf = document.getElementById('karte-laden');
  if (karteKnopf) {
    karteKnopf.addEventListener('click', function () {
      var karte = document.getElementById('karte');
      var rahmen = document.createElement('iframe');
      rahmen.src = karte.getAttribute('data-quelle');
      rahmen.title = karte.getAttribute('data-titel') || 'Karte';
      rahmen.referrerPolicy = 'no-referrer';
      karte.textContent = '';
      karte.appendChild(rahmen);
    });
  }

  /* ---------- Rezeptbestellung ---------- */
  var form = document.getElementById('bestellung');
  if (!form) return;
  var meldung = document.getElementById('meldung');
  var frage = document.getElementById('frage');
  var schein = form.elements.pruefschein;
  var absenden = document.getElementById('absenden');
  var rtel = form.getAttribute('data-telefon') || '';

  var texte = {
    ok: 'Vorführung: So sieht die Bestätigung aus. Auf einer echten Praxisseite käme die Bestellung jetzt verschlüsselt in der Praxis an. Hier wurde nichts gesendet und nichts gespeichert.',
    fehlt: 'Bitte prüfen Sie die markierten Felder.',
    frage: 'Die Antwort auf die Rechenfrage stimmt nicht. Bitte rechnen Sie die neue Aufgabe.',
    schein: 'Die Seite war zu lange offen. Wir haben eine neue Rechenfrage geladen, bitte noch einmal absenden.',
    schnell: 'Das ging sehr schnell. Bitte warten Sie einen Moment und senden Sie dann noch einmal.',
    grenze: 'Von Ihrem Anschluss kamen gerade viele Bestellungen. Bitte rufen Sie stattdessen an: ' + rtel + '.',
    fehler: 'Die Bestellung konnte gerade nicht angenommen werden. Bitte rufen Sie an: ' + rtel + '.',
    laden: 'Die Rechenfrage konnte nicht geladen werden. Bitte laden Sie die Seite neu oder rufen Sie an: ' + rtel + '.'
  };
  var feldFehler = {
    vorname: 'Bitte geben Sie Ihren Vornamen an.',
    nachname: 'Bitte geben Sie Ihren Nachnamen an.',
    geburtsdatum: 'Bitte als Tag.Monat.Jahr eingeben, zum Beispiel 04.09.1958.',
    telefon: 'Bitte eine Telefonnummer angeben, unter der wir Sie erreichen.',
    art: 'Bitte wählen Sie, was Sie brauchen.',
    medikamente: 'Bitte tragen Sie die Medikamente ein, ohne Links.',
    ueberweisung: 'Bitte schreiben Sie, wohin die Überweisung gehen soll, ohne Links.',
    einwilligung: 'Ohne Ihre Einwilligung können wir die Bestellung nicht bearbeiten.',
    antwort: 'Bitte tragen Sie das Ergebnis als Zahl ein.'
  };

  function zeige(art) {
    if (!Object.prototype.hasOwnProperty.call(texte, art)) art = 'fehler';
    meldung.textContent = texte[art];
    meldung.classList.toggle('ist-fehler', art !== 'ok');
    meldung.hidden = false;
    meldung.focus();
  }

  function neueFrage() {
    schein.value = '';
    frage.textContent = 'Rechenfrage wird geladen …';
    fetch('/anfrage-token.php', { headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (d) { frage.textContent = 'Sicherheitsfrage: ' + d.frage; schein.value = d.pruefschein || d.token; })
      .catch(function () { frage.textContent = 'Rechenfrage konnte nicht geladen werden'; });
  }
  neueFrage();

  function markiere(namen) {
    form.querySelectorAll('.fehler-text').forEach(function (p) { p.remove(); });
    form.querySelectorAll('[aria-invalid]').forEach(function (f) { f.removeAttribute('aria-invalid'); });
    namen.forEach(function (name) {
      var feld = form.elements[name];
      var erstes = feld && feld.length && !feld.tagName ? feld[0] : feld;
      if (!erstes) return;
      var huelle = erstes.closest('.feld, fieldset, .einwilligung');
      var p = document.createElement('p');
      p.className = 'fehler-text';
      p.id = 'fehler-' + name;
      p.textContent = feldFehler[name] || feldFehler.art;
      (huelle || erstes.parentNode).appendChild(p);
      if (erstes.tagName) {
        erstes.setAttribute('aria-invalid', 'true');
        erstes.setAttribute('aria-describedby', ((erstes.getAttribute('data-hilfe') || '') + ' fehler-' + name).trim());
      }
    });
    if (namen.length) {
      var f = form.elements[namen[0]];
      var ziel = f && f.length && !f.tagName ? f[0] : f;
      if (ziel && ziel.focus) ziel.focus();
    }
  }

  function pruefeLokal() {
    var fehlt = [], e = form.elements;
    var art = (form.querySelector('input[name="art"]:checked') || {}).value;
    if (!e.vorname.value.trim()) fehlt.push('vorname');
    if (!e.nachname.value.trim()) fehlt.push('nachname');
    if (!/^\d{2}\.\d{2}\.\d{4}$/.test(e.geburtsdatum.value.trim())) fehlt.push('geburtsdatum');
    if (!/^\+?[0-9][0-9 \/()-]{5,28}$/.test(e.telefon.value.trim())) fehlt.push('telefon');
    if (!art) fehlt.push('art');
    if (art && art !== 'ueberweisung' && !e.medikamente.value.trim()) fehlt.push('medikamente');
    if (art && art !== 'rezept' && !e.ueberweisung.value.trim()) fehlt.push('ueberweisung');
    if (!e.einwilligung.checked) fehlt.push('einwilligung');
    if (!/^-?\d{1,2}$/.test(e.antwort.value.trim())) fehlt.push('antwort');
    return fehlt;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    meldung.hidden = true;
    var fehlt = pruefeLokal();
    markiere(fehlt);
    if (fehlt.length) { zeige('fehlt'); markiere(fehlt); return; }
    if (!schein.value) { zeige('laden'); return; }
    absenden.disabled = true;
    absenden.textContent = 'Wird gesendet …';
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var s = d && d.status ? d.status : 'fehler';
        if (s === 'ok') { form.reset(); markiere([]); }
        if (s === 'fehlt' && d.felder) markiere(d.felder);
        zeige(s);
        if (s !== 'fehlt' && s !== 'schnell') { form.elements.antwort.value = ''; neueFrage(); }
      })
      .catch(function () { zeige('fehler'); })
      .then(function () { absenden.disabled = false; absenden.textContent = 'Bestellung absenden'; });
  });
})();
