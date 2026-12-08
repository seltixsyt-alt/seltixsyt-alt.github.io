/* Helle oder dunkle Ansicht, bevor die Seite gezeichnet wird (kein Aufblitzen).
   Ohne eigene Wahl gilt die Einstellung des Geräts. Gespeichert wird nur, wenn jemand den Knopf nutzt (main.js). */
(function () {
  var wahl = null;
  try { wahl = window.localStorage.getItem("dms-thema"); } catch (e) { /* Speicher gesperrt: Geräte-Einstellung gilt */ }
  var dunkel = wahl === "dunkel" || (wahl !== "hell" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-thema", dunkel ? "dunkel" : "hell");
})();
