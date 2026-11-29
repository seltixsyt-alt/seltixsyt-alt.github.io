/* Tischlerei Streichmaß (Beispiel-Website): Menü und Anfrageformular. Kein Tracking, keine Cookies. */
(function () {
  'use strict';

  /* ---------- Mobiles Menü ---------- */
  var knopf = document.querySelector('.menue-knopf');
  var menue = document.getElementById('menue');
  if (knopf && menue) {
    function setzen(offen) {
      knopf.setAttribute('aria-expanded', offen ? 'true' : 'false');
      knopf.setAttribute('aria-label', offen ? 'Menü schließen' : 'Menü öffnen');
      menue.hidden = !offen;
    }
    knopf.addEventListener('click', function () {
      var offen = knopf.getAttribute('aria-expanded') !== 'true';
      setzen(offen);
      if (offen) { var erster = menue.querySelector('a'); if (erster) erster.focus(); }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && knopf.getAttribute('aria-expanded') === 'true') { setzen(false); knopf.focus(); }
    });
    window.matchMedia('(min-width: 1061px)').addEventListener('change', function (m) { if (m.matches) setzen(false); });
  }

  /* ---------- Anfrageformular ---------- */
  var form = document.getElementById('formular');
  if (!form) return;

  var meldung = document.getElementById('meldung');
  var frageText = document.getElementById('frage-text');
  var tokenFeld = document.getElementById('formular_token');
  var absenden = document.getElementById('absenden');
  var telefonFrei = document.getElementById('telefon-frei');
  var TEL = form.getAttribute('data-telefon') || '';

  var texte = {
    ok: 'Vorführung: So sieht die Bestätigung aus. Auf der echten Seite käme die Anfrage jetzt per E-Mail in der Werkstatt an. Hier wurde nichts gesendet.',
    fehler: 'Die Anfrage konnte nicht gesendet werden. Bitte prüfen Sie die markierten Felder oder rufen Sie uns an: ' + TEL + '.',
    zuviel: 'Von Ihrem Anschluss kamen gerade sehr viele Anfragen. Bitte versuchen Sie es später noch einmal oder rufen Sie an: ' + TEL + '.',
    frage: 'Die Antwort auf die Sicherheitsfrage stimmt nicht. Bitte rechnen Sie die neue Aufgabe.',
    token: 'Die Seite war zu lange geöffnet. Wir haben eine neue Sicherheitsfrage geladen, bitte noch einmal senden.',
    laden: 'Die Sicherheitsfrage konnte nicht geladen werden. Bitte laden Sie die Seite neu oder rufen Sie uns an: ' + TEL + '.'
  };

  function zeige(art, fehler) {
    if (!Object.prototype.hasOwnProperty.call(texte, art)) art = 'fehler';
    meldung.textContent = texte[art];
    meldung.classList.toggle('fehler', !!fehler);
    meldung.hidden = false;
    meldung.focus();
  }

  function neueFrage() {
    tokenFeld.value = '';
    frageText.textContent = 'Sicherheitsfrage wird geladen …';
    return fetch('/form-token.php', { headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('token'); return r.json(); })
      .then(function (d) {
        tokenFeld.value = d.token;
        frageText.textContent = 'Sicherheitsfrage: ' + d.frage;
      })
      .catch(function () { frageText.textContent = 'Sicherheitsfrage nicht verfügbar'; });
  }
  neueFrage();

  /* Projektart aus dem Link übernehmen, zum Beispiel anfrage.html?art=kueche */
  var params = new URLSearchParams(location.search);
  var art = params.get('art');
  if (art && form.elements.projektart.querySelector('option[value="' + art.replace(/[^a-z]/g, '') + '"]')) {
    form.elements.projektart.value = art;
  }
  if (params.get('status')) zeige(params.get('status'), params.get('status') !== 'ok');

  /* Rückruf gewünscht: Telefon wird Pflicht */
  function rueckrufPruefen() {
    var ja = form.querySelector('input[name="rueckruf"][value="ja"]').checked;
    form.elements.telefon.required = ja;
    telefonFrei.hidden = ja;
  }
  Array.prototype.forEach.call(form.querySelectorAll('input[name="rueckruf"]'), function (r) {
    r.addEventListener('change', rueckrufPruefen);
  });

  function setzeFehler(feld, text) {
    var ziel = feld.length && !feld.tagName ? feld[0] : feld;
    var block = ziel.closest('.feld');
    var id = (ziel.id || ziel.name) + '-fehler';
    var alt = document.getElementById(id);
    if (alt) alt.remove();
    var hilfe = (ziel.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== id; });
    if (text) {
      var p = document.createElement('p');
      p.className = 'feld-fehler'; p.id = id; p.textContent = text;
      block.appendChild(p);
      ziel.setAttribute('aria-invalid', 'true');
      hilfe.push(id);
    } else {
      ziel.removeAttribute('aria-invalid');
    }
    if (hilfe.length) ziel.setAttribute('aria-describedby', hilfe.join(' '));
    else ziel.removeAttribute('aria-describedby');
  }

  function pruefen() {
    var f = form.elements, erster = null;
    var rueckruf = form.querySelector('input[name="rueckruf"]:checked');
    var regeln = [
      [f.projektart, f.projektart.value ? '' : 'Bitte wählen Sie aus, was entstehen soll.'],
      [f.raum, f.raum.value ? '' : 'Bitte wählen Sie den Raum.'],
      [f.budget, f.budget.value ? '' : 'Bitte wählen Sie einen Budgetrahmen oder „Weiß ich noch nicht“.'],
      [f.termin, f.termin.value ? '' : 'Bitte wählen Sie einen Wunschtermin oder „Noch offen“.'],
      [f.beschreibung, f.beschreibung.value.trim().length >= 10 ? '' : 'Bitte beschreiben Sie Ihr Vorhaben in ein paar Worten.'],
      [f.name, f.name.value.trim() ? '' : 'Bitte geben Sie Ihren Namen ein.'],
      [f.email, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim()) ? '' : 'Bitte geben Sie eine E-Mail-Adresse ein, zum Beispiel name@beispiel.de.'],
      [form.querySelector('input[name="rueckruf"]'), rueckruf ? '' : 'Bitte wählen Sie, ob wir zurückrufen sollen.'],
      [f.telefon, (rueckruf && rueckruf.value === 'ja')
        ? (/^[0-9+()\/\s-]{6,40}$/.test(f.telefon.value.trim()) ? '' : 'Für den Rückruf brauchen wir eine Telefonnummer, nur Ziffern, Leerzeichen und + oder /.')
        : (f.telefon.value.trim() === '' || /^[0-9+()\/\s-]{6,40}$/.test(f.telefon.value.trim()) ? '' : 'Bitte nur Ziffern, Leerzeichen und + oder / verwenden.')],
      [f.plz, f.plz.value.trim() === '' || /^\d{5}$/.test(f.plz.value.trim()) ? '' : 'Bitte fünf Ziffern eingeben, zum Beispiel 81539.'],
      [f.antwort, /^\s*\d{1,3}\s*$/.test(f.antwort.value) ? '' : 'Bitte beantworten Sie die Sicherheitsfrage mit einer Zahl.'],
      [f.datenschutz, f.datenschutz.checked ? '' : 'Ohne Ihre Einwilligung können wir die Anfrage nicht bearbeiten.']
    ];
    regeln.forEach(function (r) {
      setzeFehler(r[0], r[1]);
      if (r[1] && !erster) erster = r[0];
    });
    if (erster) erster.focus();
    return !erster;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    meldung.hidden = true;
    if (!pruefen()) return;
    if (!tokenFeld.value) { zeige('laden', true); neueFrage(); return; }
    absenden.disabled = true;
    absenden.textContent = 'Wird gesendet …';
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var s = d && d.status ? d.status : 'fehler';
        if (s === 'ok') { form.reset(); rueckrufPruefen(); }
        zeige(s, s !== 'ok');
        if (s === 'frage' || s === 'token' || s === 'ok') { form.elements.antwort.value = ''; neueFrage(); }
      })
      .catch(function () { zeige('fehler', true); })
      .then(function () { absenden.disabled = false; absenden.textContent = 'Anfrage senden'; });
  });
})();
