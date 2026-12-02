// Tonfall-Framework: Stimme fest, Form beweglich.
//
// Ein Tone of Voice, der Hook, Zwischenfrage, drei Gruende und Lehre als
// Abfolge beschreibt, liest ein Modell als Bauplan und liefert jedes Mal
// denselben Post. Das Framework trennt deshalb drei Stufen:
//   FEST     gilt immer (steht im Tone of Voice)
//   TENDENZ  der Server zieht je Entwurf eine Auspraegung (Variationskarte)
//   FREI     Satzbau und Wortwahl, mit Spuren aus den eigenen Posts
// Danach prueft eine Musterliste die Caption auf typische KI-Bauarten, und
// nur die betroffenen Stellen werden neu geschrieben.
//
// Aktiv nur fuer Personen mit signal_layer.user_asset_settings.tonfall_framework.

export type TonfallFramework = {
  /** Je Merkmal die moeglichen Auspraegungen; Wiederholungen gewichten. */
  karte: Record<string, string[]>;
  /** Wie viele TENDENZ-Vorgaben das Modell begruendet verlassen darf. */
  spielraum: number;
  /** Eigenheiten aus echten Posts der Person, als Bauart, nicht als Zitat. */
  spuren: string[];
  /** Caption nach dem Schreiben auf KI-Bauarten pruefen und reparieren. */
  pruefung: boolean;
};

export type TonfallKarte = Record<string, string>;

/** Was das Modell zu jeder Auspraegung liest. */
export const KARTEN_TEXTE: Record<string, Record<string, string>> = {
  hook: {
    behauptung: "Einstieg: eine zugespitzte Behauptung, gern mit kurzem Nachsatz.",
    frage: "Einstieg: eine Frage, die zwei Dinge zusammenbringt, die nicht zusammengehören.",
    kennzahl: "Einstieg: die stärkste belegte Zahl als ganzer Satz. Gibt der Artikel keine her, nimm eine Behauptung.",
    szene: "Einstieg: eine konkrete Situation aus dem Artikel, in der man sich wiederfindet.",
  },
  gliederung: {
    nummeriert: "Gründe: als fett nummerierte Zwischenzeilen. Die Zwischenzeilen haben verschiedene Satzbauten und verschiedene Längen.",
    aufzaehlung: "Gründe: als kurze Aufzählung mit •, eingeleitet von einem eigenen Satz.",
    fliesstext: "Gründe: im Fließtext, ohne Nummern und ohne Aufzählung. Zwei bis drei Absätze, die aufeinander aufbauen.",
  },
  zwischenfrage: {
    ja: "Eine fette Zwischenfrage leitet zu den Gründen über.",
    nein: "Keine Zwischenfrage. Der Übergang zu den Gründen ist ein normaler Satz.",
  },
  schluss: {
    setzung: "Schluss: eine Setzung als Folgerung für die Markenführung, ohne Etikett wie „Die Lehre:“.",
    ausblick: "Schluss: ein Ausblick, wie es weitergeht, nüchtern und offen.",
    frage: "Schluss: eine offene Frage an die Leser, die sich aus dem Fall ergibt.",
  },
  kontrast: {
    ja: "Ein Kontrast mit konkretem Inhalt ist in diesem Post erlaubt, höchstens einer.",
    nein: "Kein Kontrast nach dem Muster „nicht X, sondern Y“ in diesem Post.",
  },
};

const MERKMALE = Object.keys(KARTEN_TEXTE);

export function normalizeTonfallFramework(roh: unknown): TonfallFramework | null {
  if (!roh || typeof roh !== "object" || Array.isArray(roh)) return null;
  const q = roh as Record<string, unknown>;
  const kartenRoh = (q.karte && typeof q.karte === "object" ? q.karte : {}) as Record<string, unknown>;
  const karte: Record<string, string[]> = {};
  for (const merkmal of MERKMALE) {
    const werte = Array.isArray(kartenRoh[merkmal]) ? kartenRoh[merkmal] as unknown[] : [];
    const gueltig = werte.map(String).filter((w) => w in KARTEN_TEXTE[merkmal]);
    if (gueltig.length) karte[merkmal] = gueltig.slice(0, 12);
  }
  if (!Object.keys(karte).length) return null;
  return {
    karte,
    spielraum: Math.max(0, Math.min(3, Math.round(Number(q.spielraum ?? 2)) || 0)),
    spuren: (Array.isArray(q.spuren) ? q.spuren : []).map((s) => String(s ?? "").trim().slice(0, 300)).filter(Boolean).slice(0, 12),
    pruefung: q.pruefung !== false,
  };
}

/** Zieht je Merkmal eine Auspraegung. Der Zufall kommt von aussen, damit Tests ihn festlegen. */
export function ziehTonfallKarte(fw: TonfallFramework, zufall: () => number = Math.random): TonfallKarte {
  const karte: TonfallKarte = {};
  for (const [merkmal, werte] of Object.entries(fw.karte)) {
    karte[merkmal] = werte[Math.min(werte.length - 1, Math.floor(zufall() * werte.length))];
  }
  return karte;
}

/** Zwei Spuren je Post, nie dieselben in fester Reihenfolge. */
export function ziehSpuren(spuren: string[], zufall: () => number = Math.random, n = 2): string[] {
  const pool = [...spuren];
  const out: string[] = [];
  while (pool.length && out.length < n) out.push(pool.splice(Math.floor(zufall() * pool.length), 1)[0]);
  return out;
}

export function tonfallKartenBlock(karte: TonfallKarte, spuren: string[], spielraum: number): string {
  const vorgaben = Object.entries(karte).map(([m, w]) => `- ${KARTEN_TEXTE[m]?.[w] || ""}`).filter((z) => z.length > 2);
  return `<variationskarte>
Für DIESEN Post gezogen. Sie hat Vorrang vor Aufbau-Mustern im Tonfall, nicht vor festen Regeln (Fakten, Form, Wortverbote).
${vorgaben.join("\n")}
Spielraum: Du darfst höchstens ${spielraum} dieser Vorgaben verlassen, wenn das Signal es klar nahelegt, etwa eine Personalie ohne drei Gründe.
</variationskarte>
<menschlich>
Schreib wie die Person selbst, nicht wie ein Bericht über den Artikel.
- Satzlängen mischen: mindestens ein Satz unter sechs Wörtern, mindestens einer über 25 Wörtern. Keine zwei Absätze mit derselben Bauart.
- Eine eigene Einordnung der Person gehört hinein, ein Satz, der sagt, was sie davon hält.
- Handelnde vorn: Menschen und Firmen tun etwas. Plattformen, Daten und Momente „liefern“ oder „prägen“ nichts.
- Die Quelle läuft im Satz mit („laut …“, „wie … berichtet“), kein eigener Quellensatz.
- Höchstens ein Merksatz nach dem Muster „Wer X, Y“. Kein Doppelpunkt vor einer Pointe, kein Etikett wie „Die Lehre für …:“.
- Kein Satz, der den Hook wiederholt.
${spuren.length ? `- Eigenheiten der Person, in diesem Post ein oder zwei davon, als Bauart, nicht wörtlich:\n${spuren.map((s) => `  • ${s}`).join("\n")}` : ""}
</menschlich>`;
}

// ---------------------------------------------------------------------------
// Pruefung nach dem Schreiben
// ---------------------------------------------------------------------------

/** Unicode-Fett (mathematisch) zurueck in normale Buchstaben, damit Muster greifen. */
export function ohneUnicodeFett(text: string): string {
  return Array.from(String(text || "")).map((z) => {
    const c = z.codePointAt(0) || 0;
    if (c >= 0x1D5D4 && c <= 0x1D5ED) return String.fromCharCode(65 + c - 0x1D5D4);
    if (c >= 0x1D5EE && c <= 0x1D607) return String.fromCharCode(97 + c - 0x1D5EE);
    if (c >= 0x1D7EC && c <= 0x1D7F5) return String.fromCharCode(48 + c - 0x1D7EC);
    return z;
  }).join("").normalize("NFC");
}

const FLOSKELN = [
  /dort,? wo (?:die )?(?:entscheidung|reise|kaufentscheidung)\w* beginnt/i,
  /\bspielt eine (?:zentrale|entscheidende|wichtige) rolle/i,
  /\bmarkiert einen wendepunkt/i,
  /\b(?:unterstreicht|verdeutlicht|zeigt eindrucksvoll)\b/i,
  /\bin zeiten von\b/i,
  /\bmehr denn je\b/i,
  /\bganzheitlich|synergie|game.?changer|disruptiv|quantensprung|mehrwert schaff/i,
];

/** Liefert Befunde in Klartext. Leere Liste heisst: nichts gefunden. */
export function captionSlopBefunde(caption: string, karte: TonfallKarte = {}, artikel = ""): string[] {
  const text = ohneUnicodeFett(caption);
  const befunde: string[] = [];
  const saetze = text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);

  const wer = text.match(/(?:^|[.:!?]\s+|\n)Wer\s[^,.\n]{3,80},\s/g) || [];
  if (wer.length > 1) befunde.push(`Mehr als ein Merksatz nach dem Muster „Wer X, Y“ (${wer.length}). Einen davon als normalen Satz mit Handelnden schreiben.`);

  if (/(?:^|\n)\s*(?:Die|Der|Das)\s(?:Lehre|Fazit|Erkenntnis|Botschaft|Takeaway)[^:\n]{0,40}:/i.test(text)) {
    befunde.push("Etikett mit Doppelpunkt vor der Pointe („Die Lehre …:“). Die Folgerung als ganzen Satz schreiben.");
  }
  const listenEtikett = text.split("\n").map((z) => z.trim())
    .find((z) => /^(?:Zwei|Drei|Vier|Fünf|Two|Three|Four|Five)\s[^:\n]{0,15}(?:Lehren|Learnings|Gründe|Punkte|Erkenntnisse|Takeaways|Lessons|Reasons|Things)\b[^:\n]{0,50}:$/i.test(z));
  if (listenEtikett) befunde.push(`Etikett vor der Liste („${listenEtikett.slice(0, 60)}“). Die Liste mit einem eigenen Satz oder einer echten Leitfrage einleiten.`);
  const doppelpunktPointe = saetze.filter((s) => /^[A-ZÄÖÜ][^:]{2,40}:\s+[a-zäöü]/.test(s) && !/^(?:Laut|Quelle)/.test(s));
  if (doppelpunktPointe.length) befunde.push(`Doppelpunkt-Enthüllung: „${doppelpunktPointe[0].slice(0, 70)}“. Als normalen Satz schreiben.`);

  const kontraste = (text.match(/\b(?:nicht|kein(?:e|en|er|es)?)\b[^.!?\n]{1,80}\bsondern\b|\bund nicht\b[^.!?\n]{1,60}[.!?]|\bnicht nur\b[^.!?\n]{1,80},\s*(?:sie|er|es|wir|man|auch)\b|\bnot (?:just|only)\b[^.!?\n]{1,80}\bbut\b/gi) || []).length;
  const erlaubt = karte.kontrast === "nein" ? 0 : 1;
  if (kontraste > erlaubt) {
    befunde.push(erlaubt
      ? `Mehr als ein Kontrast „nicht X, sondern Y“ (${kontraste}). Höchstens einen stehen lassen.`
      : `Kontrast „nicht X, sondern Y“ in einem Post ohne Kontrast (${kontraste}). Die Aussage direkt formulieren.`);
  }

  if (/[—–]/.test(text)) befunde.push("Gedankenstrich im Text. Durch Punkt, Komma oder Doppelpunkt ersetzen.");

  // Nummerierte Zwischenzeilen mit gleichem Satzbau: Artikel + Nomen + Verb.
  const zwischen = text.split("\n").map((z) => z.trim()).filter((z) => /^\d\.\s/.test(z)).map((z) => z.replace(/^\d\.\s*/, ""));
  if (zwischen.length >= 3) {
    // Alles Aussagesaetze mit Punkt und fast gleich lang: das ist der Maschinentakt.
    const laengen = zwischen.map((z) => z.split(/\s+/).length);
    if (zwischen.every((z) => /\.$/.test(z)) && Math.max(...laengen) - Math.min(...laengen) <= 1) {
      befunde.push("Die nummerierten Zwischenzeilen haben denselben Satzbau und dieselbe Länge. Mindestens eine anders bauen (Frage, Fragment, Zahl, Name vorn).");
    }
  }

  const quellenSatz = saetze.find((s) => /^Das (?:berichtet|meldet|schreibt)\s/.test(s));
  if (quellenSatz) befunde.push(`Quelle als eigener Satz („${quellenSatz}“). In den vorigen Satz einbauen.`);

  for (const re of FLOSKELN) {
    const treffer = text.match(re);
    if (treffer) befunde.push(`Floskel „${treffer[0]}“. Durch den konkreten Vorgang ersetzen.`);
  }

  // Satzrhythmus steht nur im Prompt: im Test hat die Reparatur ihn nicht
  // verlaesslich verbessert und dafuer gute Saetze umgeschrieben.

  // Hook wiederholt: das Kernnomen der ersten Zeile taucht als Satzanfang wieder auf.
  const ersteZeile = text.split("\n").find((z) => z.trim()) || "";
  const hookWorte = ersteZeile.toLowerCase().match(/[a-zäöüß]{7,}/g) || [];
  const rest = text.slice(text.indexOf(ersteZeile) + ersteZeile.length).toLowerCase();
  const wiederholt = hookWorte.filter((w) => rest.includes(w));
  if (hookWorte.length >= 2 && wiederholt.length >= 2 && wiederholt.length / hookWorte.length >= 0.6) {
    befunde.push("Der Hook wird später fast wörtlich wiederholt. Die Wiederholung streichen oder neu fassen.");
  }
  if (artikel) befunde.push(...zahlenZusammenhangBefunde(caption, artikel));
  return befunde;
}

export const CAPTION_REPARATUR_SCHEMA = {
  type: "OBJECT",
  required: ["post_text"],
  properties: { post_text: { type: "STRING", description: "Die vollständige überarbeitete Caption." } },
};

export function buildCaptionReparaturPrompt(caption: string, befunde: string[], tonfall: string, form = ""): string {
  return `Überarbeite diese LinkedIn-Caption. Ändere nur die Stellen, die die Befunde betreffen. Alles andere bleibt Wort für Wort, auch Fettungen (Unicode-Fettschrift), Absätze, Zahlen, Namen und Quellen. Keine neuen Fakten.

<befunde>
${befunde.map((b) => `- ${b}`).join("\n")}
</befunde>

<tonfall>
${tonfall.slice(0, 8000)}
</tonfall>
Den Satzfluss erhalten: Übergänge und Nebensätze bleiben, keine Sätze in Fragmente zerlegen. Ersetzte Stellen fügen sich in den Rhythmus der Nachbarsätze ein.
${form ? `<form>\n${form}\nBetrifft ein Befund die Länge, darf so viel umgeschrieben werden, wie die Länge verlangt.\n</form>\n` : ""}

<caption>
${caption}
</caption>

Antworte nur mit JSON: {"post_text": "..."}`;
}

// ---------------------------------------------------------------------------
// Caption-Regeln und LinkedIn-Regeln je Person
// ---------------------------------------------------------------------------
//
// Der Tone of Voice beschreibt die Stimme. Wie lang ein Post ist, in welcher
// Sprache er steht und ob er Fettungen traegt, ist dagegen Handwerk, und das
// unterscheidet sich von Person zu Person (Rod: 1.300 bis 1.900 Zeichen,
// Englisch, reiner Text). Ohne Eintrag gilt der bisherige Standard.

export type CaptionSprache = "de" | "en" | "en_dach";

export type CaptionRegeln = {
  zeichen_min: number;
  zeichen_max: number;
  sprache: CaptionSprache;
  /** false: reiner Text, keine Unicode-Fettschrift. */
  fett: boolean;
  /** Hashtags am Ende: null = keine Vorgabe, 0 = keine, sonst Spanne. */
  hashtags_min: number | null;
  hashtags_max: number | null;
};

export const CAPTION_STANDARD: CaptionRegeln = { zeichen_min: 0, zeichen_max: 1300, sprache: "de", fett: true, hashtags_min: null, hashtags_max: null };
/** LinkedIn kappt bei 3.000 Zeichen. */
export const CAPTION_HOECHSTENS = 3000;
/** Handwerksregeln einer Person: lang genug fuer einen ganzen Leitfaden. */
export const LINKEDIN_REGELN_LIMIT = 30_000;

export const SPRACHE_TEXTE: Record<CaptionSprache, string> = {
  de: "Deutsch",
  en: "Englisch",
  en_dach: "Englisch, Deutsch bei DACH-Themen",
};

/** null heisst: keine eigenen Regeln, der Standard gilt. */
export function normalizeCaptionRegeln(roh: unknown): CaptionRegeln | null {
  if (!roh || typeof roh !== "object" || Array.isArray(roh)) return null;
  const q = roh as Record<string, unknown>;
  const zahl = (wert: unknown, standard: number) => {
    const n = Math.round(Number(wert));
    return Number.isFinite(n) && n > 0 ? n : standard;
  };
  const max = Math.max(300, Math.min(CAPTION_HOECHSTENS, zahl(q.zeichen_max, CAPTION_STANDARD.zeichen_max)));
  const min = Math.max(0, Math.min(max - 100, zahl(q.zeichen_min, 0)));
  const sprache = String(q.sprache || "") in SPRACHE_TEXTE ? String(q.sprache) as CaptionSprache : "de";
  const fett = q.fett !== false;
  // Aeltere Eintraege ohne Hashtag-Feld: reiner Text hiess immer auch keine Hashtags.
  const tagMaxRoh = q.hashtags_max === undefined || q.hashtags_max === null || q.hashtags_max === ""
    ? (fett ? null : 0) : Math.round(Number(q.hashtags_max));
  const tagMax = tagMaxRoh === null || !Number.isFinite(tagMaxRoh) ? null : Math.max(0, Math.min(10, tagMaxRoh));
  const tagMin = tagMax === null ? null : Math.max(0, Math.min(tagMax, Math.round(Number(q.hashtags_min)) || 0));
  return { zeichen_min: min, zeichen_max: max, sprache, fett, hashtags_min: tagMin, hashtags_max: tagMax };
}

/** Laengen-, Sprach- und Formatvorgabe fuer post_text. */
export function captionRegelnSatz(r: CaptionRegeln | null | undefined): string {
  const regeln = r || CAPTION_STANDARD;
  const laenge = regeln.zeichen_min > 0
    ? `${regeln.zeichen_min} bis ${regeln.zeichen_max} Zeichen, Leerzeichen und Zeilenumbrüche mitgezählt. Vor der Ausgabe zählen`
    : `höchstens ${regeln.zeichen_max} Zeichen`;
  const sprache = regeln.sprache === "en"
    ? " post_text auf Englisch, die Slides bleiben deutsch."
    : regeln.sprache === "en_dach"
      ? " post_text auf Englisch. Auf Deutsch nur, wenn das Thema national im DACH-Raum spielt (deutsche Marken, deutsche Ereignisse, deutschsprachige Debatte). Die Slides bleiben deutsch."
      : "";
  const form = regeln.fett ? "" : " Reiner Text: keine Fettung, keine Unicode-Schrift, keine Links, keine Emojis.";
  const tags = regeln.hashtags_max === null || regeln.hashtags_max === undefined
    ? ""
    : regeln.hashtags_max === 0
      ? " Keine Hashtags."
      : ` Am Ende eine eigene Zeile mit ${regeln.hashtags_min && regeln.hashtags_min !== regeln.hashtags_max ? `${regeln.hashtags_min} bis ${regeln.hashtags_max}` : regeln.hashtags_max} Hashtags, thematisch zum Post, keine anderswo im Text.`;
  return `${laenge}.${sprache}${form}${tags}`;
}

/** Reiner Text: Sterne und Unicode-Fett zurueck in normale Buchstaben. */
export function ohneFettung(text: string): string {
  return ohneUnicodeFett(String(text || "").replace(/\*\*([^*\n]+)\*\*/g, "$1"));
}

export function linkedinRegelnBlock(regeln: string): string {
  const text = String(regeln || "").trim();
  if (!text) return "";
  return `<linkedin_regeln>
Handwerksregeln der Person für ihre Posts: Aufbau, Hook, Archetypen, harte Grenzen, Qualitätsprüfung. Sie gehen den allgemeinen Vorgaben zu post_text vor (Aufbau, Einstieg, Schluss, Formatierung). Was darin an einen Chat, an Rückfragen, an Dateien oder an Kommentare unter fremden Posts gerichtet ist, entfällt: hier entsteht nur post_text. Fehlt ein Beleg, wird nichts erfunden, sondern weggelassen. Die Qualitätsprüfung still durchgehen, bevor post_text ausgegeben wird.
${text.slice(0, LINKEDIN_REGELN_LIMIT)}
</linkedin_regeln>`;
}

/** Lesbare Fassung des Frameworks fuer die Einstellungen der Person. */
export function tonfallFrameworkAnsicht(fw: TonfallFramework | null) {
  if (!fw) return null;
  const MERKMAL_TITEL: Record<string, string> = {
    hook: "Einstieg", gliederung: "Gründe", zwischenfrage: "Zwischenfrage", schluss: "Schluss", kontrast: "Kontrast",
  };
  return {
    merkmale: Object.entries(fw.karte).map(([merkmal, werte]) => {
      const zaehler = new Map<string, number>();
      for (const w of werte) zaehler.set(w, (zaehler.get(w) || 0) + 1);
      return {
        merkmal, titel: MERKMAL_TITEL[merkmal] || merkmal,
        auspraegungen: [...zaehler].map(([wert, n]) => ({
          wert, anteil: Math.round((n / werte.length) * 100), text: KARTEN_TEXTE[merkmal]?.[wert] || wert,
        })),
      };
    }),
    spielraum: fw.spielraum,
    spuren: fw.spuren,
    pruefung: fw.pruefung,
  };
}

// ---------------------------------------------------------------------------
// Zahlen im Zusammenhang
// ---------------------------------------------------------------------------
//
// Die Belegpruefung fragt nur, ob eine Zahl im Artikel vorkommt. Opus schrieb
// „mehr Bindung als zehn einmalige Kampagnen“, weil im Artikel „zehn mehr“
// (Staedte) stand. Hier zaehlt, ob das Wort nach der Zahl auch im Artikel
// neben derselben Zahl steht.

const ZAHLWOERTER: Record<string, string> = {
  zwei: "2", drei: "3", vier: "4", "fünf": "5", sechs: "6", sieben: "7", acht: "8", neun: "9", zehn: "10",
  elf: "11", "zwölf": "12", zwanzig: "20", dreißig: "30", hundert: "100", tausend: "1000",
  two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
  eleven: "11", twelve: "12", twenty: "20", thirty: "30", hundred: "100", thousand: "1000",
};
/** Zaehlen die eigene Liste, nicht die Welt: „Drei Dinge, die …“. */
const ZAEHL_NOMEN = /^(?:dinge|punkte|gründe|lehren|fragen|thesen|beispiele|wege|schritte|ebenen|hebel|things|points|reasons|lessons|questions|ways|steps)$/i;
const FUELL = /^(?:mehr|weniger|als|der|die|das|den|dem|des|ein|eine|einen|und|oder|von|bis|mal|the|of|and|or|more|than|a|an|to|in|im|in|auf|für)$/i;

function zahlSchluessel(token: string): string {
  const t = token.toLowerCase().replace(/[.,](?=\d{3}\b)/g, "");
  return /^\d+$/.test(t) ? t : (ZAHLWOERTER[t] || "");
}

/** Anfang des Worts, bei langen Komposita auch das Ende („Vorjahr“ zu „Jahr“). */
function staemme(wort: string): string[] {
  const w = wort.toLowerCase();
  const out = [w.slice(0, Math.max(4, Math.min(6, w.length - 1)))];
  if (w.length >= 7) out.push(w.slice(-4));
  return out;
}

export function zahlenZusammenhangBefunde(caption: string, artikel: string): string[] {
  const text = ohneUnicodeFett(caption);
  const quelle = String(artikel || "").replace(/ /g, " ");
  if (!quelle.trim()) return [];
  const zahlRe = new RegExp(`\\b(\\d{1,3}(?:[.,]\\d{3})*|\\d+|${Object.keys(ZAHLWOERTER).join("|")})\\b`, "gi");
  // Wo steht welche Zahl im Artikel?
  const stellen = new Map<string, number[]>();
  for (const m of quelle.matchAll(zahlRe)) {
    const k = zahlSchluessel(m[1]);
    if (k) stellen.set(k, [...(stellen.get(k) || []), m.index || 0]);
  }
  const befunde: string[] = [];
  for (const m of text.matchAll(zahlRe)) {
    const k = zahlSchluessel(m[1]);
    const orte = stellen.get(k);
    if (!k || !orte) continue; // nicht im Artikel: das prueft die Belegpruefung
    const davor = text.slice(Math.max(0, (m.index || 0) - 1), m.index || 0);
    if (/^\d$/.test(m[1]) && /\n|^$/.test(davor) && /^\s*\./.test(text.slice((m.index || 0) + m[1].length))) continue; // „1.“ als Gliederung
    const danach = text.slice((m.index || 0) + m[1].length).split(/[.!?:;\n]/)[0];
    const inhalt = (s: string) => (s.match(/[A-Za-zÄÖÜäöüß-]{3,}/g) || []).filter((w) => !FUELL.test(w));
    const worte = inhalt(danach).slice(0, 2);
    if (!worte.length || ZAEHL_NOMEN.test(worte[0])) continue;
    // Bezug davor zaehlt auch: „25 Städte, zehn mehr als im Vorjahr“.
    const satzDavor = text.slice(0, m.index || 0).split(/[.!?:;\n]/).pop() || "";
    const bezug = [...worte, ...inhalt(satzDavor).slice(-2)];
    const passt = orte.some((ort) => {
      const fenster = quelle.slice(Math.max(0, ort - 120), ort + 120).toLowerCase();
      return bezug.some((w) => staemme(w).some((st) => fenster.includes(st)));
    });
    if (!passt) {
      const stelle = text.slice(m.index || 0, (m.index || 0) + m[1].length + danach.length).trim().slice(0, 70);
      befunde.push(`Die Zahl „${m[1]}“ steht im Artikel nur in anderem Zusammenhang („${stelle}“). Den Satz ohne diese Zahl formulieren.`);
    }
  }
  return [...new Set(befunde)];
}

// ---------------------------------------------------------------------------
// Gegenpruefung mit einem zweiten Modell
// ---------------------------------------------------------------------------
//
// Opus schreibt, GPT-5.4 prueft gegen die Einstellungen der Person. Nur
// deutliche Abweichungen zaehlen; sie werden noch waehrend der Erstellung
// repariert. Was danach bleibt, zeigt der Entwurf als rote Pill.

export const PRUEF_MODELL = "openai/gpt-5.4";
export const SCHREIB_MODELL_NAME = "Claude Opus 5.5";
export const PRUEF_MODELL_NAME = "GPT-5.4";

export const GEGENPRUEFUNG_SCHEMA = {
  type: "OBJECT",
  required: ["abweichungen"],
  properties: {
    abweichungen: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        required: ["schwere", "regel", "stelle", "korrektur"],
        properties: {
          schwere: { type: "STRING", enum: ["hoch", "mittel", "gering"] },
          regel: { type: "STRING", description: "Welche Einstellung verletzt ist, kurz." },
          stelle: { type: "STRING", description: "Die betroffene Stelle, wörtlich aus der Caption, höchstens 15 Wörter." },
          korrektur: { type: "STRING", description: "Was geändert werden muss, ein Satz." },
        },
      },
    },
  },
};

export type CaptionPruefung = {
  status: "ok" | "auffaellig";
  schreibmodell: string;
  pruefmodell: string;
  befunde: string[];
  repariert: boolean;
  fingerabdruck: string;
};

/** Kurzer Fingerabdruck der Caption; der Browser rechnet identisch. */
export function captionFingerabdruck(text: string): string {
  let h = 5381;
  for (const z of String(text || "")) h = ((h * 33) ^ (z.codePointAt(0) || 0)) >>> 0;
  return h.toString(16);
}

export function buildGegenpruefungPrompt(k: {
  caption: string; tonfall: string; linkedinRegeln?: string; captionRegeln?: string; karte?: string; artikel: string;
  /** Titel, Medium und Datum des Artikels: die Quelle darf genannt werden. */
  quelle?: string;
}): string {
  return `Du prüfst eine LinkedIn-Caption gegen die Schreib-Einstellungen einer Person. Ein anderes Modell hat sie geschrieben. Melde nur, was deutlich von den Einstellungen abweicht oder sachlich nicht gedeckt ist. Geschmacksfragen und Formulierungen, die man auch anders machen könnte, sind keine Abweichung.

Schwere:
- hoch: klarer Verstoß gegen eine ausdrückliche Regel (verbotenes Wort oder Muster, falsche Sprache, Länge mehr als 10 Prozent außerhalb der Vorgabe (die Zeichenzahl steht am caption-Tag), verbotene Formatierung, Hashtags/Emojis/Links wo verboten) oder eine Aussage, Zahl, ein Name oder Zitat, das nicht im Artikel steht oder dort etwas anderes bedeutet.
- mittel: deutlich hörbare Abweichung von der Stimme oder vom vorgegebenen Aufbau, die eine Leserin, die die Person kennt, sofort bemerken würde. Dazu zählt ein abgehackter Satzrhythmus: mehrere kurze Hauptsätze oder Fragmente hintereinander ohne Übergang, wo der Tonfall verbundene Sätze vorsieht.
Das Medium in <quelle> ist die belegte Quelle des Artikels. Es zu nennen („laut Bild“, „wie Bild berichtet“) ist richtig und keine Abweichung.
- gering: alles andere. Gering nur melden, wenn es wirklich auffällt.
Leere Liste, wenn die Caption passt.

<tonfall>
${k.tonfall.slice(0, 8000)}
</tonfall>
${k.captionRegeln ? `<caption_regeln>\n${k.captionRegeln}\n</caption_regeln>\n` : ""}${k.linkedinRegeln ? `<linkedin_regeln>\n${k.linkedinRegeln.slice(0, LINKEDIN_REGELN_LIMIT)}\n</linkedin_regeln>\n` : ""}${k.karte ? `<vorgaben_fuer_diesen_post>\n${k.karte}\n</vorgaben_fuer_diesen_post>\n` : ""}
${k.quelle ? `<quelle>\n${k.quelle}\n</quelle>\n` : ""}<artikel>
${k.artikel.slice(0, 14000)}
</artikel>

<caption zeichen="${Array.from(k.caption).length}">
${k.caption}
</caption>

Antworte nur mit JSON nach dem Schema: {"abweichungen": [{"schwere": "...", "regel": "...", "stelle": "...", "korrektur": "..."}]}`;
}

/** Nur die schweren Befunde (hoch): sie allein machen die Pill rot. */
export function gegenpruefungSchwer(roh: unknown): string[] {
  const liste = roh && typeof roh === "object" && Array.isArray((roh as Record<string, unknown>).abweichungen)
    ? (roh as { abweichungen: Record<string, unknown>[] }).abweichungen : [];
  return gegenpruefungBefunde({ abweichungen: liste.filter((a) => a && a.schwere === "hoch") });
}

/** Hoch und mittel werden repariert; gering bleibt still. */
export function gegenpruefungBefunde(roh: unknown): string[] {
  const liste = roh && typeof roh === "object" && Array.isArray((roh as Record<string, unknown>).abweichungen)
    ? (roh as { abweichungen: Record<string, unknown>[] }).abweichungen : [];
  return liste
    .filter((a) => a && (a.schwere === "hoch" || a.schwere === "mittel"))
    .map((a) => {
      const regel = String(a.regel || "Einstellung").trim().replace(/[.:;,\s]+$/, "").slice(0, 120);
      const stelle = String(a.stelle || "").trim().replace(/^[„"“]+|[“"”]+$/g, "").slice(0, 120);
      return `${regel}: „${stelle}“. ${String(a.korrektur || "").trim().slice(0, 240)}`.trim();
    })
    .slice(0, 8);
}

/** Vorgaben der Variationskarte als Klartext fuer die Pruefung. */
export function karteKlartext(karte: TonfallKarte | undefined): string {
  return Object.entries(karte || {}).map(([m, w]) => KARTEN_TEXTE[m]?.[w] || "").filter(Boolean).join("\n");
}
