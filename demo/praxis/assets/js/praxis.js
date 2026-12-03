/*
 * Beispiel-Website "Hausarztpraxis Lindenkamp" (die Praxis ist erfunden).
 * Menü, "Jetzt geöffnet" mit Feiertagen in Schleswig-Holstein, Hinweise mit Ablaufdatum,
 * Karte erst nach Klick und das Formular für Rezept, Überweisung und Terminwunsch.
 * Keine Cookies, kein Speicher im Browser, nichts von fremden Servern ohne Klick.
 */
(function () {
  'use strict';

  /* ---------- Menü ---------- */
  var menueKnopf = document.querySelector('.menue-knopf');
  var nav = document.getElementById('navigation');
  if (menueKnopf && nav) {
    var setze = function (offen) { nav.classList.toggle('offen', offen); menueKnopf.setAttribute('aria-expanded', String(offen)); };
    menueKnopf.addEventListener('click', function () {
      var offen = menueKnopf.getAttribute('aria-expanded') !== 'true';
      setze(offen);
      if (offen) { var a = nav.querySelector('a'); if (a) a.focus(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('offen')) { setze(false); menueKnopf.focus(); }
    });
  }

  /* ---------- Kalender ---------- */
  function zw(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + zw(d.getMonth() + 1) + '-' + zw(d.getDate()); }
  function plus(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function ostern(j) {
    var a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    var g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    return new Date(j, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
  }
  function feiertag(d) {
    var j = d.getFullYear(), o = ostern(j), s = iso(d);
    return [j + '-01-01', j + '-05-01', j + '-10-03', j + '-10-31', j + '-12-25', j + '-12-26',
      iso(plus(o, -2)), iso(plus(o, 1)), iso(plus(o, 39)), iso(plus(o, 50))].indexOf(s) !== -1;
  }
  function min(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }
  function uhr(t) { var p = t.split(':'); return +p[0] + (p[1] === '00' ? '' : ':' + p[1]); }
  var tage = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

  /* ---------- Öffnungsstatus ---------- */
  var daten = document.getElementById('praxisdaten');
  if (daten) {
    var woche = JSON.parse(daten.getAttribute('data-woche') || '[]');
    var zu = (daten.getAttribute('data-zu') || '').split('/');
    var zeitenAm = function (d) {
      var w = d.getDay(), s = iso(d);
      if (w === 0 || w === 6 || feiertag(d)) return [];
      if (zu.length === 2 && s >= zu[0] && s <= zu[1]) return [];
      return woche[w - 1] || [];
    };
    var jetzt = new Date(), nun = jetzt.getHours() * 60 + jetzt.getMinutes();
    var heute = zeitenAm(jetzt), bis = null, naechst = null;
    heute.forEach(function (z) {
      if (nun >= min(z[0]) && nun < min(z[1])) bis = z[1];
      else if (!naechst && nun < min(z[0])) naechst = { n: 0, d: jetzt, von: z[0] };
    });
    for (var n = 1; !bis && !naechst && n < 40; n++) {
      var dd = plus(jetzt, n), zz = zeitenAm(dd);
      if (zz.length) naechst = { n: n, d: dd, von: zz[0][0] };
    }
    var kurz, lang;
    if (bis) {
      kurz = 'Jetzt geöffnet bis ' + uhr(bis) + ' Uhr';
      lang = 'Telefon und Anmeldung sind besetzt.';
    } else {
      var wann = '';
      if (naechst) {
        wann = naechst.n === 0 ? 'heute ab ' + uhr(naechst.von) + ' Uhr'
          : naechst.n === 1 ? 'morgen ab ' + uhr(naechst.von) + ' Uhr'
          : 'am ' + tage[naechst.d.getDay()] + ', ' + naechst.d.getDate() + '.' + (naechst.d.getMonth() + 1) + '., ab ' + uhr(naechst.von) + ' Uhr';
      }
      kurz = 'Jetzt geschlossen' + (wann ? ', wieder geöffnet ' + wann : '');
      lang = 'Wenn es nicht warten kann: ärztlicher Bereitschaftsdienst 116117. Bei Lebensgefahr 112.';
    }
    document.querySelectorAll('[data-status]').forEach(function (el) {
      el.classList.toggle('ist-offen', !!bis);
      var t = el.querySelector('[data-status-text]');
      if (t) t.textContent = kurz;
      var l = el.querySelector('[data-status-lang]');
      if (l) l.textContent = lang;
    });
    var liste = document.querySelector('[data-heute]');
    if (liste) {
      while (liste.firstChild) liste.removeChild(liste.firstChild);
      var eintraege = heute.length ? heute.map(function (z) { return uhr(z[0]) + ' bis ' + uhr(z[1]) + ' Uhr'; }) : ['Heute geschlossen'];
      eintraege.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; liste.appendChild(li); });
    }
    var w = jetzt.getDay();
    document.querySelectorAll('.zeiten tr[data-tag="' + w + '"]').forEach(function (tr) { tr.classList.add('heute'); });
  }

  /* ---------- Hinweise mit Ablaufdatum ---------- */
  var heuteIso = iso(new Date());
  document.querySelectorAll('[data-bis]').forEach(function (el) { if (heuteIso >= el.getAttribute('data-bis')) el.hidden = true; });

  /* ---------- Karte erst nach Klick ---------- */
  var karteKnopf = document.getElementById('karte-laden');
  if (karteKnopf) {
    karteKnopf.addEventListener('click', function () {
      var karte = document.getElementById('karte');
      var f = document.createElement('iframe');
      f.src = karte.getAttribute('data-quelle');
      f.title = karte.getAttribute('data-titel') || 'Karte';
      f.referrerPolicy = 'no-referrer';
      while (karte.firstChild) karte.removeChild(karte.firstChild);
      karte.appendChild(f);
    });
  }

  /* ---------- Formular: Rezept, Überweisung, Terminwunsch ---------- */
  var form = document.getElementById('anliegen');
  if (!form) return;
  var meldung = document.getElementById('meldung');
  var frage = document.getElementById('frage');
  var schein = form.elements.pruefschein;
  var absenden = document.getElementById('absenden');
  var tel = form.getAttribute('data-telefon') || '';

  var teile = { rezept: 'teil-rezept', ueberweisung: 'teil-ueberweisung', termin: 'teil-termin' };
  function zeigeTeil() {
    var art = (form.querySelector('input[name="art"]:checked') || {}).value;
    Object.keys(teile).forEach(function (k) { document.getElementById(teile[k]).hidden = k !== art; });
  }
  form.querySelectorAll('input[name="art"]').forEach(function (r) { r.addEventListener('change', zeigeTeil); });
  var vorwahl = new URLSearchParams(location.search).get('anliegen');
  if (vorwahl && teile[vorwahl]) { var r = form.querySelector('input[name="art"][value="' + vorwahl + '"]'); if (r) r.checked = true; }
  zeigeTeil();

  var texte = {
    ok: 'Vorführung: So sieht die Bestätigung aus. Auf einer echten Praxisseite käme das Anliegen jetzt verschlüsselt in der Praxis an. Hier wurde nichts gesendet und nichts gespeichert.',
    fehlt: 'Bitte prüfen Sie die markierten Felder.',
    frage: 'Die Antwort auf die Rechenfrage stimmt nicht. Bitte rechnen Sie die neue Aufgabe.',
    schein: 'Die Seite war zu lange offen. Wir haben eine neue Rechenfrage geladen, bitte noch einmal senden.',
    schnell: 'Das ging sehr schnell. Bitte warten Sie einen Moment und senden Sie dann noch einmal.',
    grenze: 'Von Ihrem Anschluss kamen gerade viele Anfragen. Bitte rufen Sie stattdessen an: ' + tel + '.',
    fehler: 'Das hat gerade nicht geklappt. Bitte rufen Sie an: ' + tel + '.',
    laden: 'Die Rechenfrage konnte nicht geladen werden. Bitte laden Sie die Seite neu oder rufen Sie an: ' + tel + '.'
  };
  var feldtexte = {
    vorname: 'Bitte geben Sie Ihren Vornamen an.',
    nachname: 'Bitte geben Sie Ihren Nachnamen an.',
    geburtsdatum: 'Bitte als Tag.Monat.Jahr eingeben, zum Beispiel 04.09.1958.',
    telefon: 'Bitte eine Telefonnummer angeben, unter der wir Sie erreichen.',
    art: 'Bitte wählen Sie, worum es geht.',
    medikamente: 'Bitte tragen Sie die Medikamente ein, ohne Links.',
    ueberweisung: 'Bitte schreiben Sie, wohin die Überweisung gehen soll, ohne Links.',
    terminwunsch: 'Bitte schreiben Sie kurz, worum es geht und wann es Ihnen passt.',
    einwilligung: 'Ohne Ihre Einwilligung können wir das Anliegen nicht bearbeiten.',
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
    form.querySelectorAll('.fehler-text').forEach(function (p) { p.parentNode.removeChild(p); });
    form.querySelectorAll('[aria-invalid]').forEach(function (f) { f.removeAttribute('aria-invalid'); f.setAttribute('aria-describedby', f.getAttribute('data-hilfe') || ''); });
    namen.forEach(function (name) {
      var feld = form.elements[name];
      var erstes = feld && !feld.tagName && feld.length ? feld[0] : feld;
      if (!erstes) return;
      var huelle = erstes.closest('.feld, fieldset, .einwilligung');
      var p = document.createElement('p');
      p.className = 'fehler-text';
      p.id = 'fehler-' + name;
      p.textContent = feldtexte[name] || feldtexte.art;
      (huelle || erstes.parentNode).appendChild(p);
      if (erstes.tagName && erstes.type !== 'radio') {
        erstes.setAttribute('aria-invalid', 'true');
        erstes.setAttribute('aria-describedby', ((erstes.getAttribute('data-hilfe') || '') + ' fehler-' + name).trim());
      }
    });
    if (namen.length) {
      var f = form.elements[namen[0]];
      var ziel = f && !f.tagName && f.length ? f[0] : f;
      if (ziel && ziel.focus) ziel.focus();
    }
  }
  function pruefe() {
    var e = form.elements, fehlt = [];
    var art = (form.querySelector('input[name="art"]:checked') || {}).value;
    if (!e.vorname.value.trim()) fehlt.push('vorname');
    if (!e.nachname.value.trim()) fehlt.push('nachname');
    if (!/^\d{2}\.\d{2}\.\d{4}$/.test(e.geburtsdatum.value.trim())) fehlt.push('geburtsdatum');
    if (!/^\+?[0-9][0-9 \/()-]{5,28}$/.test(e.telefon.value.trim())) fehlt.push('telefon');
    if (!art) fehlt.push('art');
    if (art === 'rezept' && !e.medikamente.value.trim()) fehlt.push('medikamente');
    if (art === 'ueberweisung' && !e.ueberweisung.value.trim()) fehlt.push('ueberweisung');
    if (art === 'termin' && !e.terminwunsch.value.trim()) fehlt.push('terminwunsch');
    if (!e.einwilligung.checked) fehlt.push('einwilligung');
    if (!/^-?\d{1,2}$/.test(e.antwort.value.trim())) fehlt.push('antwort');
    return fehlt;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    meldung.hidden = true;
    var fehlt = pruefe();
    if (fehlt.length) { zeige('fehlt'); markiere(fehlt); return; }
    markiere([]);
    if (!schein.value) { zeige('laden'); return; }
    absenden.disabled = true;
    absenden.textContent = 'Wird gesendet …';
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var s = d && d.status ? d.status : 'fehler';
        if (s === 'ok') { form.reset(); zeigeTeil(); }
        zeige(s);
        if (s === 'fehlt' && d.felder) markiere(d.felder);
        if (s !== 'fehlt' && s !== 'schnell') { form.elements.antwort.value = ''; neueFrage(); }
      })
      .catch(function () { zeige('fehler'); })
      .then(function () { absenden.disabled = false; absenden.textContent = 'Anliegen senden'; });
  });
})();
