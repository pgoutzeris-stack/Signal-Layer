// Fehlertexte fuer die Oberflaeche. Eine Quelle fuer App, Studio und
// manuelles Signal: das Studio rief die Funktion auf, ohne sie zu kennen, und
// jede Fehleransicht brach ab. Stehen blieb der letzte Ladebalken (29.9.2026).

// Deutsche Servertexte sind schon Klartext. Englische kommen aus Postgres,
// Deno oder einem Anbieter und sagen dem Nutzer weder, was los ist, noch was
// er tun soll. Sie werden hier übersetzt, das Original bleibt als Detail.
export function fehlerKlartext(roh) {
  // Nach "---" haengt der Server die Modellantwort an. Sie gehoert ins
  // Protokoll, nicht in die Meldung.
  const text = String(roh || "").split(/\n-{3}\n/)[0].replace(/^Error:\s*/, "").trim();
  if (!text) return "Unbekannter Fehler. Bitte erneut versuchen.";
  const deutsch = /[äöüß]|\b(die|der|das|nicht|kein|keine|und|ist|wurde|bitte)\b/i;
  const [kopf, ...rest] = text.split("\n\n");
  // Server-Saetze wie "Bild konnte nicht generiert werden: HTTP 429 ..." tragen
  // die englische Anbietermeldung hinten dran; die zaehlt.
  if (/monthly spending cap|spend cap/i.test(kopf)) {
    return "Das Monatsbudget für KI-Bilder bei Google ist aufgebraucht. Erst wenn das Limit erhöht ist, geht es weiter.";
  }
  if (deutsch.test(kopf) && !/HTTP \d{3}/.test(kopf)) return text;
  let satz;
  if (/check constraint|violates|duplicate key|foreign key|relation .* does not exist|column .* does not exist/i.test(kopf)) {
    satz = "Interner Fehler in der Datenbank des Signal Layer. Das liegt nicht an deinen Eingaben. Bitte erneut versuchen.";
  } else if (/\b402\b|insufficient[_ ](balance|credits?|funds|quota)|exceeded your current quota|payment required|billing|spending cap|out of credits|no credits remaining|guthaben/i.test(kopf)) {
    // Anbieter konkret nennen: aus der Meldung, sonst allgemein.
    const anbieter = /gemini|google|generativelanguage|nano banana/i.test(text) ? "Google (Gemini, Nano Banana)"
      : /openai|gpt[- ]?image|dall/i.test(text) ? "OpenAI (GPT Image)"
      : /perplexity|sonar/i.test(text) ? "Perplexity (Claude, GPT-5.4, DeepSeek)"
      : /deepseek/i.test(text) ? "DeepSeek" : "";
    return anbieter
      ? `${anbieter} hat kein Guthaben mehr. Sobald es aufgeladen ist, erneut versuchen.`
      : "Beim KI-Anbieter ist kein Guthaben mehr verfügbar. Sobald es aufgeladen ist, erneut versuchen.";
  } else if (/\b(429|rate limit|quota|resource_exhausted)\b/i.test(kopf)) {
    satz = "Der KI-Anbieter drosselt gerade die Anfragen. Eine Minute warten und erneut versuchen.";
  } else if (/\b(5\d\d|unavailable|overloaded|bad gateway|gateway timeout)\b/i.test(kopf)) {
    satz = "Der KI-Anbieter ist gerade nicht erreichbar. Das liegt beim Anbieter. In ein paar Minuten erneut versuchen.";
  } else if (/timeout|timed out|aborted/i.test(kopf)) {
    satz = "Die Anfrage hat zu lange gedauert und wurde abgebrochen. Bitte erneut versuchen.";
  } else if (/jwt|unauthori[sz]ed|not authenticated|permission denied|forbidden/i.test(kopf)) {
    satz = "Die Anmeldung ist abgelaufen oder die Berechtigung fehlt. Seite neu laden und erneut anmelden.";
  } else {
    satz = "Technischer Fehler im Signal Layer. Bitte erneut versuchen.";
  }
  return satz;
}
