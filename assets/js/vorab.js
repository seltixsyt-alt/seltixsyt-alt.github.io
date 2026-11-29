/* Vorspann der Startseite: läuft nur, wenn man von außen kommt (nicht beim Wechsel innerhalb der Seite),
   nicht bei Direktlinks (#… oder ?referenz=) und nicht bei "weniger Bewegung". Speichert nichts im Browser. */
(function () {
  try {
    var r = document.referrer;
    var vonHier = r && new URL(r).host === location.host;
    var ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!vonHier && !ruhig && !location.hash && !location.search) {
      document.documentElement.classList.add("mit-vorspann");
    }
  } catch (e) { /* ohne Vorspann weiter */ }
})();
