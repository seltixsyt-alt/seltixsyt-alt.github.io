/* Blumenbinderei Nachtviole (Beispiel-Website)
   Zeigt an, ob der Laden gerade geöffnet ist, markiert den heutigen Tag und die Jahreszeit
   und nennt den nächsten Abholtag. Speichert nichts und überträgt nichts.
   Ohne Skript stehen überall die festen Angaben. */
(function () {
  'use strict';

  var TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var KURZ = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  // Uhrzeit am Ort des Ladens, egal wo das Gerät steht
  function jetzt() {
    try {
      var teile = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Berlin', weekday: 'short', month: 'numeric',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date());
      var o = {};
      teile.forEach(function (t) { o[t.type] = t.value; });
      if (KURZ[o.weekday] === undefined) throw new Error('Wochentag');
      return { tag: KURZ[o.weekday], std: Number(o.hour) + Number(o.minute) / 60, monat: Number(o.month) };
    } catch (fehler) {
      var d = new Date();
      return { tag: d.getDay(), std: d.getHours() + d.getMinutes() / 60, monat: d.getMonth() + 1 };
    }
  }

  var status = document.querySelector('[data-zeiten]');
  if (!status) return;
  var zeiten;
  try { zeiten = JSON.parse(status.getAttribute('data-zeiten')); } catch (fehler) { return; }
  var n = jetzt();

  // Nächster Öffnungstag nach heute: [Abstand in Tagen, Wochentag]
  function naechster(ab) {
    for (var i = ab; i <= 7; i++) {
      var t = (n.tag + i) % 7;
      if (zeiten[t]) return [i, t];
    }
    return null;
  }

  // 1. Jetzt geöffnet?
  var heute = zeiten[n.tag];
  if (heute && n.std >= heute[0] && n.std < heute[1]) {
    status.textContent = 'Jetzt geöffnet, heute bis ' + heute[1] + ' Uhr';
    status.classList.add('offen');
  } else if (heute && n.std < heute[0]) {
    status.textContent = 'Öffnet heute um ' + heute[0] + ' Uhr';
  } else {
    var nt = naechster(1);
    if (nt) {
      status.textContent = 'Geschlossen, wieder ' + (nt[0] === 1 ? 'morgen' : 'am ' + TAGE[nt[1]]) + ' ab ' + zeiten[nt[1]][0] + ' Uhr';
    }
  }

  // 2. Heutigen Tag in der Wochenliste markieren
  var zeile = document.querySelector('.woche li[data-tag="' + n.tag + '"]');
  if (zeile) {
    zeile.classList.add('heute');
    zeile.setAttribute('aria-current', 'date');
    var marke = document.createElement('span');
    marke.className = 'w-heute';
    marke.textContent = 'heute';
    var tag = zeile.querySelector('.w-tag');
    if (tag) tag.appendChild(marke);
  }

  // 3. Jahreszeit markieren
  var zeit = n.monat >= 3 && n.monat <= 5 ? 'fruehling' : n.monat >= 6 && n.monat <= 8 ? 'sommer' : n.monat >= 9 && n.monat <= 11 ? 'herbst' : 'winter';
  var karte = document.querySelector('[data-zeit="' + zeit + '"]');
  if (karte) karte.classList.add('aktuell');

  // 4. Klappt ein Strauß für heute noch? Dienstag bis Freitag bei Bestellung bis 11 Uhr
  var frist = document.querySelector('[data-frist]');
  if (frist) {
    if (heute && n.tag !== 6 && n.std < 11) {
      frist.textContent = 'Heute klappt es noch: bis 11 Uhr bestellen, ab 14 Uhr abholen.';
    } else {
      // Freitag nach Ladenschluss ist der Samstag nicht mehr zu schaffen
      var ab = naechster(n.tag === 5 && n.std >= 18 ? 2 : 1);
      if (ab) frist.textContent = 'Nächster Abholtag: ' + TAGE[ab[1]] + '.';
    }
  }
})();
