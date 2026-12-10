/* Helle oder dunkle Ansicht, bevor die Seite gezeichnet wird (kein Aufblitzen).
   Standard ist immer hell, auch wenn das Gerät dunkel eingestellt ist. Nur wer den Knopf nutzt, bekommt beim
   nächsten Öffnen und beim Neuladen seine gemerkte Wahl (main.js speichert sie). */
(function () {
  var wahl = null;
  try { wahl = window.localStorage.getItem("dms-thema"); } catch (e) { /* Speicher gesperrt: dann hell */ }
  var dunkel = wahl === "dunkel";
  document.documentElement.setAttribute("data-thema", dunkel ? "dunkel" : "hell");
})();
