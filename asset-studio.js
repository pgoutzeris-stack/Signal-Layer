import { removeDuplicateMemoPhotos } from "./memo-image-identity.mjs?v=20261008-8";
import { draftMetadataHtml, bindDraftUsagePopovers } from "./draft-usage.mjs?v=20261008-3";
// Asset Studio: Fragebogen, Entwurf und Werkbank für LinkedIn-Assets und
// Ansprachen. Das Modul baut sein Overlay selbst und bringt die Stile
// der Bühne mit, weil die heruntergeladene HTML-Datei ohne die App auskommen
// muss und das App-Thema die Markenfarben sonst umfärben würde.

/* ─────────────────────────  Konstanten und Vorgaben  ───────────────────────── */

const LOGO_PATH = "assets/roots-logo.png";

/** Lesbarer Modellname, wie ihn das Backend in Meldungen nennt. */
const MODELL_NAMEN = {
  "anthropic/claude-opus-5-5": "Claude Opus 5.5",
  "anthropic/claude-fable-5-1": "Claude Fable 5.1",
  "anthropic/claude-sonnet-5-5": "Claude Sonnet 5.5",
  "openai/gpt-5.4": "GPT-5.4",
  "deepseek-v4-pro": "DeepSeek V4 Pro",
  "deepseek-v4-flash": "DeepSeek V4 Flash",
  "gemini-2.5-flash": "Gemini 2.5 Flash",
  "gemini-2.5-flash-lite": "Gemini 2.5 Flash-Lite",
};
/**
 * Eine Benchmark-Kachel traegt meist eine Wortmarke. Fehlte die Einpassung in
 * der gespeicherten Nutzlast, wurde das Logo wie ein Foto randlos gefuellt und
 * an den Seiten abgeschnitten. SVG, PNG und WebP gelten deshalb als Logo.
 */
function benchmarkFit(image) {
  if (image?.fit === "contain") return "contain";
  if (image?.fit === "cover") return "cover";
  return /^data:image\/(svg\+xml|png|webp)/i.test(String(image?.src || "")) ? "contain" : "cover";
}

function modellName(id) {
  const wert = String(id || "").trim();
  if (!wert) return "";
  return MODELL_NAMEN[wert] || wert.split("/").pop();
}
// Dauerhaftes, lokales Motiv fuer alle Bildvorlagen im Fragebogen. Dropdown,
// grosse Vorschau und Carousel-Vorschau rendern dieselbe Demo-Folie und zeigen
// dadurch immer genau dieses Bild statt einer unter dem Overlay leeren Flaeche.
const TEMPLATE_PREVIEW_IMAGE = "assets/template-preview-strategic-clarity.webp";
/** Ein Pixel ohne Farbe. Haelt den Platz des Logos, zeigt aber nichts. */
const LEER_BILD = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const SAVE_LIMIT = 900000;
// Platzhalter-Geometrie des Executive Memo. Uploads werden auf dieses
// Seitenverhältnis gezwungen, bevor sie in den Slot kommen.
const MEMO_SHOT_ASPECT = { benchmark: { w: 72, h: 44 }, potential: { w: 57, h: 46 } };
const MEMO_SHOT_PIXELS = { benchmark: { w: 864, h: 480 }, potential: { w: 936, h: 648 } };
const LINKEDIN_SHOT_PIXELS = { w: 1080, h: 1350 };
const BENCH_EXAMPLE = [
  { name: "Decathlon", text: "Hat die Eigenmarken unter eine Führung gestellt und den Auftritt vereinheitlicht.", tag: "Marke vor Fläche" },
  { name: "IKEA", text: "Führt Store und Online mit derselben Handschrift statt getrennter Auftritte.", tag: "Eine Linie, zwei Kanäle" },
  { name: "Zara", text: "Hat Saisonkampagnen durch eine haltbare Linie ersetzt, die über die Kollektion trägt.", tag: "Linie vor Saison" },
];
const TOPIC_KICKERS = {
  customer_insights: "CUSTOMER INSIGHTS",
  marketing_insights: "MARKETING INSIGHTS",
  fmcg_retail_signale: "FMCG / RETAIL",
  sub_branchen_insight: "SUB-BRANCHE",
  ki_performance: "KI & PERFORMANCE",
  kunde: "KUNDE",
  buying_center: "BUYING CENTER",
  wachstumstreiber: "WACHSTUMSTREIBER",
  markenaktivierung: "MARKENAKTIVIERUNG",
  marke_im_wandel: "MARKE IM WANDEL",
  operational_excellence: "OPERATIONAL EXCELLENCE",
  empowered_marketers: "EMPOWERED MARKETERS",
};
// Vier A4-Seiten, in der Vorschau einzeln. 210 mm × 297 mm bei 96 dpi.
const MEMO_SEITEN = MEMO_PAGE_COUNT;
const MEMO_SEITE_PX = { w: 794, h: 1123 };

// Nur diese Varianten sind vertraglich zugesagt.
const VARIANTS = [
  ["B", "Titel mit Einordnung"],
  ["A", "Zitat"],
  ["E", "Große Kennzahl"],
  ["F", "Aufzählung"],
  ["G", "Mythos und Fakt"],
  ["H", "Mehrere Kennzahlen"],
  ["I", "Prozess in Schritten"],
  ["L", "Kennzahl mit Anmerkung"],
  ["K", "Durchgestrichenes Wort"],
  ["M", "Titel dunkel"],
  ["C", "Titel mit Bild"],
  ["D", "Vollbild mit Overlay"],
  ["J", "Zitat über Bild"],
];
// Ein Carousel braucht einen klaren Einstieg und einen klaren Abschluss. Die
// beiden Rollen haben je eine helle und dunkle Vorlage; sie werden in der
// manuellen Auswahl zwingend an erster beziehungsweise letzter Stelle geführt.
const CAROUSEL_FRAMES = [
  ["U1", "Titelfolie mit Linie"],
  ["U2", "Titelfolie mit Linie"],
  ["U5", "Titelfolie zentriert"],
  ["U6", "Titelfolie zentriert"],
  ["U3", "Endfolie mit CTA-Pille"],
  ["U4", "Endfolie mit CTA-Pille"],
  ["U7", "Endfolie mit CTA-Karte"],
  ["U8", "Endfolie mit CTA-Karte"],
];
// Infografiken kommen aus denselben gebauten Assets. Sie sind Layouts, keine
// eigenen Signalarten: das Modell liefert weiter Titel und Einordnung, die
// Zeichnung traegt die Aussage und wird in der Werkbank mit eigenen Zahlen
// versehen.
const LAYOUT_KEYS = Object.keys(ASSET_LAYOUTS);
// Beschreibende Namen statt Kuerzel: "S2" sagt niemandem etwas.
const LAYOUT_NAMEN = {
  S1: "Schnittmengen-Modell", S2: "Reifepyramide", S3: "Strategie-Haus", S4: "Funnel-Modell",
  T1: "Marktwachstum als Säulen", T2: "Wasserfall", T3: "Anteile als Donut",
  T4: "Anwendungsfälle als Balken", T5: "Funnel mit Zahlen", T6: "Roadmap",
};
const CONTENT_VARIANTS = [...VARIANTS, ...LAYOUT_KEYS.map((k) => [k, LAYOUT_NAMEN[k] || ASSET_LAYOUT_LABELS[k] || k])];
const VARIANTS_ALL = [...CAROUSEL_FRAMES, ...CONTENT_VARIANTS];
// "KI": Folie, deren Gestaltung die KI im Stil der eigenen Posts gebaut hat.
const VARIANT_KEYS = [...VARIANTS_ALL.map(([key]) => key), "KI"];

// Anmutung je Layout, abgelesen am Markup der gebauten Assets: dunkel heisst
// li-dark oder ein dunkles Overlay ueber dem Bild. Die Wahl filtert die Liste,
// sie faerbt nichts um - Umfaerben hatte weisse Schrift auf Weiss erzeugt.
const LOOK = {
  U1: "hell", U2: "dunkel", U3: "hell", U4: "dunkel",
  U5: "hell", U6: "dunkel", U7: "hell", U8: "dunkel",
  A: "dunkel", B: "hell", C: "hell", D: "dunkel", E: "hell", F: "hell",
  G: "hell", H: "dunkel", I: "hell", J: "dunkel", K: "hell", L: "hell", M: "dunkel",
  S1: "hell", S2: "dunkel", S3: "hell", S4: "dunkel",
  T1: "hell", T2: "hell", T3: "hell", T4: "hell", T5: "hell", T6: "hell",
};
const SLIDE_ROLE = {
  U1: "cover", U2: "cover", U5: "cover", U6: "cover",
  U3: "end", U4: "end", U7: "end", U8: "end",
};
const MIT_BILD = new Set(["C", "D", "J"]);
const CAROUSEL_RECOMMENDED_MIN = 8;
const CAROUSEL_RECOMMENDED_MAX = 12;
const LINKEDIN_DOCUMENT_PAGE_MAX = 300;

/** Sonderschluessel fuer die Abschlusskarte hinter der letzten Frage. */
const ENDE = "__ende";

/** Die beiden ROOTS-Vorlagen sind fest: Logo, Fusszeile und Domain gehoeren der
 *  Marke und werden nicht je Nutzer eingestellt. */
const ROOTS_DESIGNS = [
  { id: "roots-hell", name: "ROOTS Hell", theme: "hell", footer: "ROOTS Consultants", domain: "roots-consultants.com", logo: "" },
  { id: "roots-dunkel", name: "ROOTS Dunkel", theme: "dunkel", footer: "ROOTS Consultants", domain: "roots-consultants.com", logo: "" },
];

/** Ohne eigene Vorlage bleibt genau eine neutrale uebrig. Sie traegt kein
 *  ROOTS-Zeichen und keine ROOTS-Domain. */
const STANDARD_DESIGN = {
  id: "standard", name: "Standard", theme: "hell", footer: "", domain: "", logo: "",
};

/** Fragen, die im Privatprofil entfallen: Layout und Caption legt "Mein Stil" fest. */
const PRIVAT_OHNE = new Set(["design", "variant_mode", "variant", "slide_mix", "slide_cover", "slide_content", "slide_end", "asset_type", "slide_count", "storyline", "cta"]);

const BILDSTIL_START = "master-li-privat";
/** Vorschau der Caption ohne Tone of Voice: neutral, sachlich, ohne eigene Handschrift. */
const BEISPIEL_OHNE_TON = "Der Markt verändert sich schneller als viele Marken reagieren.\n\nDie neue Entwicklung zeigt, wie sich Kaufentscheidungen verschieben und welche Rolle Marken dabei spielen.\n\nDrei Punkte sind dabei entscheidend:\n1. Sichtbarkeit am richtigen Ort\n2. Klare Positionierung\n3. Konsequente Umsetzung\n\nWie seht ihr das?";

/** Privatprofil: neutraler Ausgangspunkt, das Visual baut die KI im eigenen Stil. */
const MEIN_STIL_DESIGN = { id: "mein-stil", name: "Mein Stil", theme: "hell", footer: "", domain: "", logo: "" };

/** Gleiche Aussage wie serverseitig, damit der teure Aufruf gar nicht startet. */
const TONE_FEHLT = "Für „KI + Tone of Voice“ ist noch kein Tonfall hinterlegt. Bitte in den Einstellungen unter Tone of Voice konfigurieren.";
const DESIGN_FEHLT = "Für das Privatprofil ist noch keine Design-Vorlage hinterlegt.";

/** Voraussetzungen, die nicht in der sichtbaren Antwort selbst stecken. Die
 *  Auswahl darf erst als abgeschlossen gelten, wenn die persoenliche
 *  Einstellung wirklich geladen und vorhanden ist. */
export function assetQuestionCanAdvance(questionKey, answers = {}, prerequisites = {}) {
  const key = String(questionKey || "");
  if ((key === "profile" || key === "design") && answers.profile === "private") {
    return Boolean(prerequisites.designsLoaded);
  }
  if (key === "caption" && answers.caption === "ai_tone") {
    return Boolean(prerequisites.toneLoaded && String(prerequisites.toneOfVoice || "").trim());
  }
  return true;
}

/** Gewuenschte Laenge: bei eigener Abfolge entscheidet deren wirkliche
 *  Laenge, bei KI die Zahl aus Auswahl oder Freitext. Null bedeutet ungueltig. */
export function carouselRequestedSlides(answers = {}) {
  if (answers.slide_mix === "custom") {
    return String(answers.slide_pick || "").split(",").map((v) => v.trim()).filter(Boolean).length;
  }
  const raw = answers.slide_count === "custom" ? answers.slide_count_text : answers.slide_count;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 2 && n <= LINKEDIN_DOCUMENT_PAGE_MAX ? n : 0;
}

/** Die eigene Abfolge darf Inhaltsfolien wiederholen, braucht aber genau einen
 *  Einstieg vorne und einen Abschluss hinten. */
export function manualCarouselSelectionIssues(value, look = "hell") {
  const liste = Array.isArray(value)
    ? value.map(String).filter(Boolean)
    : String(value || "").split(",").map((v) => v.trim()).filter(Boolean);
  const probleme = [];
  if (!liste.length || SLIDE_ROLE[liste[0]] !== "cover") probleme.push("Die Titelfolie fehlt oder steht nicht am Anfang.");
  if (!liste.length || SLIDE_ROLE[liste[liste.length - 1]] !== "end") probleme.push("Die Endfolie fehlt oder steht nicht am Ende.");
  if (liste.slice(1).some((key) => SLIDE_ROLE[key] === "cover")) probleme.push("Die Titelfolie muss genau einmal und an erster Stelle stehen.");
  if (liste.slice(0, -1).some((key) => SLIDE_ROLE[key] === "end")) probleme.push("Die Endfolie muss genau einmal und an letzter Stelle stehen.");
  if (liste.some((key) => LOOK[key] && LOOK[key] !== look)) probleme.push("Alle Folien müssen zum gewählten Hell- oder Dunkel-Design passen.");
  if (liste.length > LINKEDIN_DOCUMENT_PAGE_MAX) probleme.push(`LinkedIn erlaubt höchstens ${LINKEDIN_DOCUMENT_PAGE_MAX} Dokumentseiten.`);
  return [...new Set(probleme)];
}

const FORM_LINKEDIN = [
  {
    key: "profile", label: "Absender",
    options: [["roots", "ROOTS"], ["private", "Privatprofil"]],
  },
  // Die Auswahl haengt am Profil: ROOTS hat zwei feste Vorlagen, privat die in
  // den Einstellungen hinterlegten. Traegt zugleich hell/dunkel.
  // Hell/Dunkel gibt es nur fuer ROOTS. Privat baut die KI das Visual im Stil
  // der eigenen Posts, eine Vorlage entfaellt.
  { key: "design", label: "Design", art: "design", options: [["roots-hell", "ROOTS Hell"]], when: (answers) => answers.profile !== "private" },
  // Privat: Bildstil des Visuals. LinkedIn Beitrag Privat ist gesetzt, andere
  // LinkedIn-Stile nur nach ausdruecklicher Bestaetigung.
  // Bildstil: nur LinkedIn Beitrag Privat ist sinnvoll, daher keine eigene Frage;
  // die Vorschau rechts zeigt den Stil.
  { key: "bild_stil", label: "Bildstil", art: "bildstil", options: [["master-li-privat", "LinkedIn Beitrag Privat"]], when: () => false },
  { key: "asset_type", label: "Format", options: [["single", "Einzelbild"], ["carousel", "Carousel"]] },
  // Einzelbild: genau ein Layout. Carousel: entweder das Modell mischt die
  // Slide-Arten, oder der Nutzer waehlt sie selbst.
  {
    key: "variant_mode", label: "Layout",
    options: [["auto", "KI Vorschlag"], ["custom", "Selbst auswählen"]],
    when: (answers) => answers.asset_type !== "carousel",
  },
  {
    key: "variant", label: "Vorlage", art: "dropdown",
    options: [["auto", "Modell wählt"], ...VARIANTS_ALL],
    when: (answers) => answers.asset_type !== "carousel" && answers.variant_mode === "custom",
  },
  {
    key: "slide_mix", label: "Inhalt",
    options: [["auto", "KI Vorschlag"], ["custom", "Selbst auswählen"]],
    when: (answers) => answers.asset_type === "carousel",
  },
  {
    key: "slide_cover", label: "Titelfolie", art: "frame", role: "cover",
    options: CAROUSEL_FRAMES,
    when: (answers) => answers.asset_type === "carousel" && answers.slide_mix === "custom",
  },
  {
    key: "slide_content", label: "Inhaltsfolien", art: "multi-content",
    options: CONTENT_VARIANTS,
    when: (answers) => answers.asset_type === "carousel" && answers.slide_mix === "custom",
  },
  {
    key: "slide_end", label: "Endfolie", art: "frame", role: "end",
    options: CAROUSEL_FRAMES,
    when: (answers) => answers.asset_type === "carousel" && answers.slide_mix === "custom",
  },
  {
    key: "slide_count",
    label: "Anzahl der Slides",
    options: [["8", "8"], ["10", "10"], ["12", "12"], ["custom", "Andere Anzahl"]],
    free: { key: "slide_count_text", on: "custom", rows: 1, platzhalter: "2 bis 300" },
    when: (answers) => answers.asset_type === "carousel" && answers.slide_mix !== "custom",
  },
  {
    key: "storyline",
    label: "Kernaussage",
    options: [["auto", "KI Vorschlag"], ["custom", "Ich gebe den Text vor"]],
    free: { key: "storyline_text", on: "custom", rows: 5, platzhalter: "Kernaussage, Stichpunkte oder fertiger Text" },
  },
  {
    key: "cta",
    label: "Call to Action",
    options: [["auto", "KI Vorschlag"], ["custom", "CTA schreiben"]],
    free: { key: "cta_text", on: "custom", rows: 2, platzhalter: "z. B. Termin vereinbaren" },
  },
  // Die Caption ist der Beitragstext unter dem Bild. Der Tonfall fuer die
  // zweite Wahl liegt je Nutzer in den Einstellungen.
  {
    key: "caption",
    label: "Caption",
    options: [
      ["ai", "KI Vorschlag"],
      ["ai_tone", "KI + Tone of Voice"],
      ["custom", "Selbst schreiben"],
    ],
    free: { key: "caption_text", on: "custom", rows: 6, platzhalter: "Caption des Beitrags" },
  },
];

function memoQuestions(firma, cmoHundredDays = false) {
  const erkannt = String(firma || "").trim();
  const nurThema = (answers) => answers.memo_track !== "cmo100";
  return [
    {
      key: "memo_track",
      label: "Welche Unterlage",
      hint: "Ein CMO- oder Marketingleitungswechsel ist erkannt. Das Executive Memo behandelt die thematische Herausforderung. 100 Tage CMO ist ein eigener Sonderfall und noch in Ausarbeitung.",
      options: [
        ["theme", "Thematisches Executive Memo"],
        ["cmo100", "100 Tage CMO"],
      ],
      when: () => cmoHundredDays,
    },
    {
      key: "company_named",
      label: "Unternehmen",
      when: nurThema,
      options: [
        ["yes", "Ja, das Unternehmen nennen"],
        ["no", "Nein"],
      ],
    },
    {
      key: "company_mode",
      label: "Welches Unternehmen",
      when: (answers) => answers.company_named === "yes" && nurThema(answers),
      options: [
        ["auto", erkannt ? `Erkannt: ${erkannt}` : "Aus dem Signal übernehmen"],
        ["custom", "Anderes Unternehmen"],
      ],
      free: { key: "company_text", on: "custom", rows: 1, platzhalter: "Firmenname" },
    },
    {
      key: "storyline",
      label: "Inhalt",
      when: nurThema,
      options: [["auto", "KI schreibt aus dem Signal"], ["custom", "Ich gebe den Inhalt vor"]],
    },
    {
      // Fuenf Schritte fuer fuenf Abschnitte hiessen: viermal Weiter, bevor man
      // das Dokument ueberhaupt gesehen hat. Wer den Inhalt selbst vorgibt,
      // will die vier Seiten vor sich haben, nicht eine nach der anderen.
      key: "memo_seiten",
      art: "memo-pages",
      sections: MEMO_SECTIONS,
      label: "Seiten",
      when: (answers) => answers.storyline === "custom" && nurThema(answers),
      options: [],
    },
    {
      key: "benchmarks",
      label: "Benchmarking",
      // Beim Selbstschreiben stehen die Benchmarks in Abschnitt 02.
      when: (answers) => nurThema(answers) && answers.storyline !== "custom",
      options: [
        ["auto", "KI recherchiert"],
        ["custom", "Eigene Benchmarks"],
      ],
    },
    {
      key: "images",
      label: "Bilder",
      // Beim Selbstschreiben stehen die Motive in ihren Abschnitten.
      when: (answers) => nurThema(answers) && answers.storyline !== "custom",
      options: [
        ["auto", "KI sucht Bilder & Logos"],
        ["upload", "Eigene Bilder & Logos"],
      ],
    },
    {
      key: "cta",
      label: "CTA",
      // Beim Selbstschreiben steht die Frage in Abschnitt 03.
      when: (answers) => nurThema(answers) && answers.storyline !== "custom",
      options: [["auto", "KI schreibt CTA"], ["custom", "Eigenen CTA verwenden"]],
      free: { key: "cta_text", on: "custom", rows: 2, platzhalter: "z. B. Sollen wir den Check gemeinsam durchgehen?" },
    },
  ];
}

const FORM_MEMO = memoQuestions("");

/* ─────────────────────────  Stile der Bühne  ───────────────────────── */

// Diese Regeln reisen mit in den Download, deshalb ausschließlich feste
// Markenwerte und keine Variablen der App.
/**
 * Eigener Stil einer Privatvorlage: Verlauf, Akzent, Rahmen, Anfuehrungs-
 * zeichen, Pinselstrich und Portraet. Steht im selben Stilblock wie die
 * Vorlagen, damit Vorschau und exportierte Datei gleich aussehen.
 */
const STIL_PINSEL_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 24' preserveAspectRatio='none'%3E%3Cpath d='M6 15C70 7 170 4 292 6c6 1 7 6 1 8C210 17 120 20 10 21c-7 0-9-5-4-6z'/%3E%3C/svg%3E";
const STIL_CSS = `
#as-overlay .as-stage--tpl .li.as-stil.stil-verlauf{background:linear-gradient(135deg,var(--stil-von) 0%,var(--stil-bis) 100%) !important;}
#as-overlay .as-stage--tpl .li.as-stil.mit-akzent .kick,
#as-overlay .as-stage--tpl .li.as-stil.mit-akzent .foot .dom{color:var(--stil-akzent) !important;}
#as-overlay .as-stage--tpl .li.as-stil.mit-akzent .rule{background:var(--stil-akzent) !important;}
#as-overlay .as-stage--tpl .li.as-stil.ohne-linie .rule{display:none !important;}
#as-overlay .as-stage--tpl .li.as-stil .stil-rahmen{position:absolute;inset:40px;border:2px solid var(--stil-rahmen,rgba(255,255,255,.85));z-index:1;pointer-events:none;}
#as-overlay .as-stage--tpl .li.as-stil .stil-portraet{position:absolute;right:-24px;bottom:0;height:58%;width:auto;max-width:none;z-index:1;pointer-events:none;}
#as-overlay .as-stage--tpl .li.as-stil.mit-portraet .mid{max-width:50%;align-items:flex-start !important;text-align:left !important;}
/* Neben dem Portraet keine Silbentrennung: lieber schrumpft die Schrift. */
#as-overlay .as-stage--tpl .li.as-stil.mit-portraet [data-field="title"],
#as-overlay .as-stage--tpl .li.as-stil.mit-portraet [data-field="quote"]{hyphens:manual !important;}
#as-overlay .as-stage--tpl .li.as-stil.mit-portraet .mid > *{max-width:100% !important;}
#as-overlay .as-stage--tpl .li.as-stil .stil-zitat{font-size:150px;line-height:.6;height:72px;font-weight:700;color:var(--stil-akzent,#fff);margin-bottom:26px;}
#as-overlay .as-stage--tpl .li.as-stil .stil-pinsel{width:300px;height:22px;margin-top:34px;background:var(--stil-akzent,#fff);-webkit-mask:url("${STIL_PINSEL_SVG}") no-repeat center / 100% 100%;mask:url("${STIL_PINSEL_SVG}") no-repeat center / 100% 100%;}
`;

const TIPP_CSS = `
#as-overlay .as-design{position:relative;}
#as-overlay .as-design-tipp{display:block;margin-top:4px;font-size:11px;font-weight:600;color:var(--brand,#206efb);}
`;

const STAGE_CSS = `
.as-stage{
  --b:#206efb; --bd:#165fd9; --bl:#eff6ff;
  --ink:#0f172a; --mut:#475569; --xmut:#8899a6;
  --paper:#ffffff; --line:#e2e8f0; --soft:#f8fafc;
  --navy:#0b1f45; --navy-acc:#5a9bff; --navy-kick:#6ea3ff; --navy-txt:#c3d3f0;
  --band:#cfe0fd; --c0:#dbe7ff; --c1:#b4d0ff; --c2:#6b9ffb;
  --acc:var(--b); --acc-soft:var(--bl); --acc-line:var(--band);
  --round:28px;
  position:relative; overflow:hidden; box-sizing:border-box;
  background:var(--paper); color:var(--ink);
  font-family:'Circular Std', system-ui, -apple-system, sans-serif;
  font-feature-settings:"kern" 1; text-rendering:optimizeLegibility;
  -webkit-font-smoothing:antialiased;
}
.as-stage *{box-sizing:border-box;}
.as-stage[data-theme="dark"]{
  --paper:var(--navy); --ink:#ffffff; --mut:var(--navy-txt); --xmut:#8aa3cf;
  --line:rgba(255,255,255,.16); --soft:rgba(255,255,255,.06);
  --acc:var(--navy-kick); --acc-soft:rgba(90,155,255,.14); --acc-line:rgba(110,163,255,.4);
}
.as-stage[data-accent="navy"]{--acc:var(--navy); --acc-soft:#eef3fc; --acc-line:#d3ddf0;}
.as-stage[data-accent="ink"]{--acc:var(--ink); --acc-soft:var(--soft); --acc-line:var(--line);}
.as-stage[data-theme="dark"][data-accent="navy"]{--acc:var(--navy-acc); --acc-soft:rgba(90,155,255,.14); --acc-line:rgba(90,155,255,.38);}
.as-stage[data-theme="dark"][data-accent="ink"]{--acc:#ffffff; --acc-soft:rgba(255,255,255,.08); --acc-line:rgba(255,255,255,.28);}
.as-stage[data-corners="sharp"]{--round:0px;}

/* Lockup: der Untertitel ist exakt auf Logobreite gesperrt. */
.as-lockup{display:block; flex:0 0 auto;}
.as-lockup img{display:block; width:100%; height:auto;}
.as-lockup span{
  display:block; white-space:nowrap; text-transform:uppercase;
  font-weight:500; color:var(--ink);
}
.as-stage[data-theme="dark"] .as-lockup img{filter:brightness(0) invert(1);}

.as-edit:focus{outline:none; box-shadow:0 0 0 1.5px rgba(100,116,139,.4); border-radius:6px;}
.as-edit:empty::before{content:attr(data-ph); color:var(--xmut); opacity:.7;}
.as-edit ul{margin:0; padding-left:1.1em;}

/* ── LinkedIn-Slide, feste Bühne 1080x1350 ── */
.as-stage--li{
  width:1080px; height:1350px; padding:84px;
  display:flex; flex-direction:column; gap:44px;
}
.as-stage--li .as-head{display:flex; align-items:flex-start; justify-content:space-between; gap:32px; position:relative; z-index:2;}
.as-stage--li .as-lockup{width:260px;}
.as-stage--li .as-lockup span{font-size:13px; letter-spacing:2.132px; text-indent:-1.733px;}
.as-stage--li .as-kicker{
  font-size:22px; font-weight:700; letter-spacing:2.2px; text-transform:uppercase;
  color:var(--acc); text-align:right; max-width:430px; padding-top:6px;
}
.as-stage--li .as-mid{flex:1 1 auto; min-height:0; display:flex; flex-direction:column; justify-content:center; gap:28px; position:relative; z-index:2;}
.as-stage--li .as-title{font-size:68px; font-weight:800; line-height:1.08; letter-spacing:-1.4px;}
.as-stage--li .as-sub{font-size:30px; line-height:1.42; color:var(--mut); max-width:912px;}
.as-stage--li .as-quote{font-size:58px; font-weight:600; line-height:1.24;}
.as-stage--li .as-quote::before{content:"„"; color:var(--acc);}
.as-stage--li .as-quote::after{content:"“"; color:var(--acc);}
.as-stage--li .as-attr{font-size:24px; letter-spacing:1.4px; text-transform:uppercase; color:var(--mut);}
.as-stage--li .as-statbig{font-size:196px; font-weight:800; line-height:.92; letter-spacing:-6px; color:var(--acc);}
.as-stage--li .as-statlabel{font-size:28px; color:var(--mut); max-width:760px; line-height:1.4;}
.as-stage--li .as-bullets{display:flex; flex-direction:column; gap:20px;}
.as-stage--li .as-bullets li{font-size:34px; line-height:1.4; margin-bottom:16px;}
.as-stage--li .as-bullets li::marker{color:var(--acc);}
.as-stage--li .as-grid2{display:grid; grid-template-columns:1fr 1fr; gap:24px;}
.as-stage--li .as-grid3{display:grid; grid-template-columns:repeat(3,1fr); gap:20px;}
.as-stage--li .as-card{
  background:var(--soft); border:2px solid var(--line); border-radius:var(--round);
  padding:36px; display:flex; flex-direction:column; gap:14px;
}
.as-stage--li .as-card--acc{background:var(--acc-soft); border-color:var(--acc-line);}
.as-stage--li .as-cardhead{font-size:20px; font-weight:700; letter-spacing:2px; text-transform:uppercase; color:var(--acc);}
.as-stage--li .as-cardtext{font-size:28px; line-height:1.36;}
.as-stage--li .as-statval{font-size:64px; font-weight:800; line-height:1; letter-spacing:-1.6px; color:var(--acc);}
.as-stage--li .as-statcap{font-size:20px; line-height:1.35; color:var(--mut);}
.as-stage--li .as-steps{display:flex; flex-direction:column; gap:22px;}
.as-stage--li .as-step{display:grid; grid-template-columns:96px 1fr; gap:26px; align-items:start;}
.as-stage--li .as-stepn{
  font-size:30px; font-weight:800; color:var(--acc); background:var(--acc-soft);
  border-radius:var(--round); padding:14px 0; text-align:center;
}
.as-stage--li .as-steptitle{font-size:32px; font-weight:700; line-height:1.2;}
.as-stage--li .as-steptext{font-size:24px; line-height:1.4; color:var(--mut); margin-top:8px;}
.as-stage--li .as-band{
  background:var(--acc-soft); border:2px solid var(--acc-line); border-radius:var(--round);
  padding:34px 40px; font-size:30px; line-height:1.38; font-weight:600; position:relative; z-index:2;
}
.as-stage--li .as-foot{
  display:flex; align-items:center; justify-content:space-between; gap:24px;
  border-top:2px solid var(--line); padding-top:26px;
  font-size:22px; color:var(--mut); position:relative; z-index:2;
}
.as-stage--li .as-foot b{color:var(--acc); font-weight:700;}

/* Bildplätze */
.as-img{position:relative; overflow:hidden; border-radius:var(--round); background:var(--soft); border:2px solid var(--line);}
.as-img img{display:block; width:100%; height:100%; object-fit:cover;}
.as-img--panel{flex:1 1 auto; min-height:0;}
/* Variante C: Text links, Bild rechts. Der Verlauf traegt den Uebergang, damit
   die Bildkante nicht als harte Linie in der Kachel steht. */
.as-stage--li .as-mid--split{display:grid; grid-template-columns:minmax(0,1fr) 400px; align-items:center; gap:44px;}
.as-mid--split .as-splittext{display:flex; flex-direction:column; gap:24px; min-width:0;}
.as-mid--split .as-title{font-size:78px;}
.as-mid--split .as-img--panel{align-self:stretch; min-height:520px; position:relative;}
.as-mid--split .as-img--panel::after{content:""; position:absolute; inset:0 auto 0 0; width:64px; pointer-events:none;
  background:linear-gradient(90deg, var(--paper) 0%, rgba(255,255,255,0) 100%);}
.as-stage--li[data-theme="dark"] .as-mid--split .as-img--panel::after{background:linear-gradient(90deg, var(--navy) 0%, rgba(11,31,69,0) 100%);}
.as-img--full{position:absolute; inset:0; border-radius:0; border:0; z-index:0;}
.as-stage--li.as-stage--full{padding:84px;}
.as-stage--li.as-stage--full .as-scrim{
  position:absolute; inset:0; z-index:1;
  background:linear-gradient(180deg, rgba(11,31,69,.72) 0%, rgba(11,31,69,.34) 42%, rgba(11,31,69,.86) 100%);
}
.as-stage--li.as-stage--full .as-title,
.as-stage--li.as-stage--full .as-sub,
.as-stage--li.as-stage--full .as-foot,
.as-stage--li.as-stage--full .as-lockup span{color:#ffffff;}
.as-stage--li.as-stage--full .as-lockup img{filter:brightness(0) invert(1);}
.as-stage--li.as-stage--full .as-foot{border-top-color:rgba(255,255,255,.32);}
.as-stage--li.as-stage--full .as-kicker{color:var(--navy-kick);}
.as-stage--li.as-stage--full .as-band{background:rgba(11,31,69,.62); border-color:rgba(255,255,255,.34); color:#ffffff;}

/* ── Ansprache, A4 ── */
.as-stage--a4{
  width:210mm; min-height:297mm; padding:16mm 15mm 14mm;
  display:flex; flex-direction:column; gap:18px;
}
.as-stage--a4 .as-head{display:flex; align-items:flex-start; justify-content:space-between; gap:24px; border-bottom:2px solid var(--acc); padding-bottom:14px;}
.as-stage--a4 .as-lockup{width:150px;}
.as-stage--a4 .as-lockup span{font-size:7.5px; letter-spacing:1.23px; text-indent:-1px;}
.as-stage--a4 .as-kicker{font-size:10px; font-weight:700; letter-spacing:1.6px; text-transform:uppercase; color:var(--acc); text-align:right; max-width:74mm;}
.as-stage--a4 .as-conf{display:block; font-size:8.5px; letter-spacing:1.2px; color:var(--mut); margin-top:4px;}
.as-stage--a4 .as-title{font-size:26px; font-weight:800; line-height:1.16; letter-spacing:-.5px;}
.as-stage--a4 .as-standfirst{font-size:13px; line-height:1.5; color:var(--mut); max-width:150mm;}
.as-stage--a4 .as-kpis{display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:10px;}
.as-stage--a4 .as-kpi{background:var(--acc-soft); border:1.5px solid var(--acc-line); border-radius:calc(var(--round) / 2.5); padding:12px 14px;}
.as-stage--a4 .as-kpival{font-size:26px; font-weight:800; line-height:1; letter-spacing:-.6px; color:var(--acc);}
.as-stage--a4 .as-kpilabel{font-size:9.5px; line-height:1.35; color:var(--mut); margin-top:6px;}
.as-stage--a4 .as-cols{display:grid; grid-template-columns:1fr 1fr; gap:16px; flex:1 1 auto;}
.as-stage--a4 .as-colhead{font-size:10px; font-weight:700; letter-spacing:1.6px; text-transform:uppercase; color:var(--acc); border-bottom:1.5px solid var(--line); padding-bottom:6px; margin-bottom:10px;}
.as-stage--a4 .as-point{margin-bottom:10px;}
.as-stage--a4 .as-pointlead{font-size:11.5px; font-weight:700; line-height:1.3;}
.as-stage--a4 .as-pointtext{font-size:11px; line-height:1.45; color:var(--mut); margin-top:3px;}
.as-stage--a4 .as-option{border:1.5px solid var(--line); border-radius:calc(var(--round) / 2.8); padding:10px 12px; margin-bottom:10px;}
.as-stage--a4 .as-optname{font-size:11.5px; font-weight:700; color:var(--ink);}
.as-stage--a4 .as-optline{font-size:10.5px; line-height:1.4; color:var(--mut); margin-top:5px; display:flex; gap:6px;}
.as-stage--a4 .as-optline i{font-style:normal; font-weight:700; color:var(--acc); flex:0 0 auto;}
.as-stage--a4 .as-band{background:var(--acc-soft); border:1.5px solid var(--acc-line); border-radius:calc(var(--round) / 2.5); padding:14px 16px; display:grid; grid-template-columns:1fr auto; gap:16px; align-items:center;}
.as-stage--a4 .as-bandhead{font-size:9.5px; font-weight:700; letter-spacing:1.6px; text-transform:uppercase; color:var(--acc);}
.as-stage--a4 .as-bandtext{font-size:12.5px; line-height:1.45; font-weight:600; margin-top:4px;}
.as-stage--a4 .as-bandnext{font-size:11px; line-height:1.4; color:var(--mut); margin-top:6px;}
.as-stage--a4 .as-cta{background:var(--acc); color:#ffffff; border-radius:999px; padding:10px 20px; font-size:11px; font-weight:700; letter-spacing:.4px; white-space:nowrap;}
.as-stage--a4 .as-sources{font-size:9.5px; line-height:1.5; color:var(--xmut);}
.as-stage--a4 .as-sources b{display:block; font-size:9px; letter-spacing:1.4px; text-transform:uppercase; color:var(--mut); margin-bottom:4px;}
.as-stage--a4 .as-foot{display:flex; align-items:center; justify-content:space-between; gap:16px; border-top:1.5px solid var(--line); padding-top:10px; font-size:9.5px; color:var(--xmut);}
`;

/* ─────────────────────────  Stile der Werkbank  ───────────────────────── */

// Alles unter #as-overlay, damit die Regeln nicht in die App streuen. Die
// Farben kommen aus den App-Variablen, damit der dunkle Modus mitgeht.
const FREI_CSS = `
/* Bildfenster */
#as-overlay .as-crop:not([hidden]) .as-crop-card{animation:as-dialog-rein .24s cubic-bezier(.2,.8,.2,1);}
@keyframes as-dialog-rein{from{opacity:0; transform:translateY(10px) scale(.98);} to{opacity:1; transform:none;}}
#as-overlay .as-bild-card{width:min(720px,100%); gap:16px;}
#as-overlay .as-bild-kopf{display:flex; align-items:flex-start; justify-content:space-between; gap:12px;}
#as-overlay .as-bild-meta{margin:3px 0 0; font-size:12px; color:#94a3b8; font-variant-numeric:tabular-nums;}
#as-overlay .as-bild-x{
  width:34px; height:34px; flex:0 0 auto; border:0; border-radius:10px; background:#f1f5f9; color:#475569;
  display:grid; place-items:center; transition:background .15s ease, color .15s ease, transform .2s cubic-bezier(.2,.8,.2,1);
}
#as-overlay .as-bild-x:hover{background:#e2e8f0; color:#0f172a; transform:rotate(90deg);}
#as-overlay .as-crop-drop-ico{
  width:52px; height:52px; border-radius:999px; display:grid; place-items:center; background:#fff; color:#206efb;
  box-shadow:0 0 0 1px rgba(32,110,251,.16), 0 8px 20px rgba(32,110,251,.16);
  transition:transform .25s cubic-bezier(.2,.8,.2,1);
}
#as-overlay .as-crop-drop .as-crop-drop-ico i{font-size:18px; color:#206efb;}
#as-overlay .as-crop-drop.is-over .as-crop-drop-ico{transform:translateY(-3px) scale(1.06);}
#as-overlay .as-crop-frame{margin:0 auto;}
#as-overlay .as-crop-frame.is-contain{background:#f7f9fc; cursor:default;}
#as-overlay .as-crop-raster{
  position:absolute; inset:0; pointer-events:none; opacity:0; transition:opacity .2s ease;
  background:
    linear-gradient(90deg, transparent calc(33.33% - .5px), rgba(255,255,255,.55) calc(33.33% - .5px), rgba(255,255,255,.55) calc(33.33% + .5px), transparent calc(33.33% + .5px), transparent calc(66.66% - .5px), rgba(255,255,255,.55) calc(66.66% - .5px), rgba(255,255,255,.55) calc(66.66% + .5px), transparent calc(66.66% + .5px)),
    linear-gradient(180deg, transparent calc(33.33% - .5px), rgba(255,255,255,.55) calc(33.33% - .5px), rgba(255,255,255,.55) calc(33.33% + .5px), transparent calc(33.33% + .5px), transparent calc(66.66% - .5px), rgba(255,255,255,.55) calc(66.66% - .5px), rgba(255,255,255,.55) calc(66.66% + .5px), transparent calc(66.66% + .5px));
}
#as-overlay .as-crop-frame:not(.is-contain):active .as-crop-raster{opacity:1;}
#as-overlay .as-crop-modes button{display:inline-flex; align-items:center; gap:6px; transition:border-color .15s ease, background .15s ease, color .15s ease;}
#as-overlay .as-crop-modes button i{font-size:11px; opacity:.8;}
#as-overlay .as-crop-modes button:hover{border-color:#206efb; color:#165fd9;}
#as-overlay .as-crop-modes button[hidden]{display:none;}
#as-overlay .as-crop-regler{display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:10px 18px;}
#as-overlay .as-crop-zoom i{width:16px; color:#64748b; font-size:13px; text-align:center;}
#as-overlay .as-crop-zoom output{min-width:44px; text-align:right; font-size:12px; font-weight:600; color:#475569; font-variant-numeric:tabular-nums;}
#as-overlay .as-crop-zoom input[disabled]{opacity:.35;}
#as-overlay .as-crop-zoom[hidden]{display:none;}
#as-overlay .as-crop-actions{align-items:center; flex-wrap:wrap;}
#as-overlay .as-crop-actions [hidden]{display:none;}
#as-overlay .as-crop-luft{flex:1 1 auto;}
#as-overlay .as-btn--weg:hover{border-color:#dc2626; color:#dc2626;}

/* CI-Freigabe und Download-Bestaetigung */
#as-overlay .as-ci-card{width:min(470px,100%);}
#as-overlay .as-ci-zeichen{width:44px; height:44px; border-radius:14px; display:grid; place-items:center; background:#fff7ed; color:#c2410c; font-size:18px;}
#as-overlay .as-ci-card p{margin:0; font-size:13.5px; line-height:1.55; color:#475569;}
#as-overlay .as-ci-check{display:flex; align-items:center; gap:10px; padding:11px 12px; border-radius:12px; background:#f8fafc; font-size:13px; font-weight:600; color:#0f172a; cursor:pointer;}
#as-overlay .as-ci-check input{width:16px; height:16px; margin:0; accent-color:#c2410c; cursor:pointer;}
#as-overlay .as-btn--warn{background:#c2410c; border-color:#c2410c; color:#fff;}
#as-overlay .as-btn--warn:hover{background:#9a3412; border-color:#9a3412; color:#fff;}
#as-overlay .as-ci-badge{
  position:absolute; left:14px; top:14px; z-index:9; display:inline-flex; align-items:center; gap:6px;
  padding:5px 11px; border-radius:999px; background:#fff7ed; color:#9a3412;
  font-size:11.5px; font-weight:700; letter-spacing:.01em; white-space:nowrap;
  box-shadow:0 0 0 1px rgba(154,52,18,.18), 0 6px 16px rgba(15,23,42,.12);
  animation:as-badge-rein .3s cubic-bezier(.2,.8,.2,1);
}
#as-overlay .as-ci-badge i{font-size:11px;}
#as-overlay .as-pruef{
  position:absolute; right:14px; top:14px; z-index:9; width:min(300px, calc(100% - 28px));
  padding:10px 12px 12px; border-radius:14px; background:#fffbeb; color:#78350f;
  box-shadow:0 0 0 1px rgba(180,83,9,.16), 0 10px 26px rgba(15,23,42,.12);
  font-size:12.5px; line-height:1.45; animation:as-badge-rein .3s cubic-bezier(.2,.8,.2,1);
}
#as-overlay .as-pruef-kopf{display:flex; align-items:center; gap:7px; margin-bottom:4px;}
#as-overlay .as-pruef-kopf i{color:#b45309;}
#as-overlay .as-pruef-kopf b{flex:1; font-size:12.5px; color:#78350f;}
#as-overlay .as-pruef-zu{width:24px; height:24px; border:0; border-radius:8px; background:transparent; color:#92400e; display:grid; place-items:center; cursor:pointer;}
#as-overlay .as-pruef-zu:hover{background:rgba(180,83,9,.1);}
#as-overlay .as-pruef ul{margin:0; padding-left:18px;}
#as-overlay .as-pruef li + li{margin-top:4px;}
#as-overlay .as-pruef-geh{all:unset; cursor:pointer; text-decoration:underline; text-decoration-color:rgba(180,83,9,.4); text-underline-offset:2px;}
#as-overlay .as-pruef-geh:hover{color:#92400e; text-decoration-color:currentColor;}
#as-overlay .as-pruef-geh:focus-visible{outline:2px solid #b45309; outline-offset:2px; border-radius:3px;}
#as-overlay [data-stage] .as-pruef-feld{background:rgba(254,243,199,.7); box-shadow:0 0 0 1px #f59e0b; border-radius:3px; min-height:1em; min-width:3em;}
#as-overlay [data-stage] .as-pruef-feld.is-angesprungen{animation:as-pruef-puls .6s ease 2;}
@keyframes as-pruef-puls{50%{background:rgba(253,230,138,1);}}
@keyframes as-badge-rein{from{opacity:0; transform:translateY(-4px) scale(.96);} to{opacity:1; transform:none;}}

/* Freie Bearbeitung: Auswahl, Griffe, Hilfslinien */
#as-overlay .as-frei-lage{position:absolute; inset:0; z-index:7; pointer-events:none;}
#as-overlay .as-frei-hover{position:absolute; box-shadow:0 0 0 1px rgba(32,110,251,.5); border-radius:2px; pointer-events:none;}
#as-overlay .as-frei-rahmen{position:absolute; box-shadow:0 0 0 1px #206efb; pointer-events:none;}
#as-overlay .as-frei-rahmen.is-mehrere{box-shadow:0 0 0 1px rgba(32,110,251,.75);}
#as-overlay .as-frei-einzel{position:absolute; box-shadow:0 0 0 1px rgba(32,110,251,.45); pointer-events:none;}
#as-overlay .as-frei-griff{
  position:absolute; width:9px; height:9px; margin:-4.5px 0 0 -4.5px; border-radius:2px; background:#fff;
  box-shadow:0 0 0 1px #206efb, 0 1px 3px rgba(15,23,42,.25); pointer-events:auto;
  transition:transform .12s ease;
}
#as-overlay .as-frei-griff:hover{transform:scale(1.35);}
#as-overlay .as-frei-griff[data-griff="nw"]{left:0; top:0; cursor:nwse-resize;}
#as-overlay .as-frei-griff[data-griff="n"]{left:50%; top:0; cursor:ns-resize;}
#as-overlay .as-frei-griff[data-griff="ne"]{left:100%; top:0; cursor:nesw-resize;}
#as-overlay .as-frei-griff[data-griff="e"]{left:100%; top:50%; cursor:ew-resize;}
#as-overlay .as-frei-griff[data-griff="se"]{left:100%; top:100%; cursor:nwse-resize;}
#as-overlay .as-frei-griff[data-griff="s"]{left:50%; top:100%; cursor:ns-resize;}
#as-overlay .as-frei-griff[data-griff="sw"]{left:0; top:100%; cursor:nesw-resize;}
#as-overlay .as-frei-griff[data-griff="w"]{left:0; top:50%; cursor:ew-resize;}
#as-overlay .as-frei-rahmen.is-mehrere .as-frei-griff{display:none;}
#as-overlay .as-frei-zug{
  position:absolute; left:50%; top:-36px; width:28px; height:28px; margin-left:-14px; border:0; border-radius:999px;
  background:#206efb; color:#fff; font-size:11px; display:grid; place-items:center; pointer-events:auto; cursor:move;
  box-shadow:0 6px 16px rgba(32,110,251,.35); transition:transform .15s cubic-bezier(.2,.8,.2,1);
}
#as-overlay .as-frei-rahmen.is-unten .as-frei-zug{top:auto; bottom:-36px;}
#as-overlay .as-frei-zug:hover{transform:scale(1.1);}
#as-overlay .as-frei-linie{position:absolute; background:#f43f5e; pointer-events:none;}
#as-overlay .as-frei-linie.is-v{width:1px;}
#as-overlay .as-frei-linie.is-h{height:1px;}
#as-overlay .as-frei-mass{
  position:absolute; transform:translateX(-50%); padding:3px 8px; border-radius:999px; background:#0f172a; color:#fff;
  font-size:11px; font-weight:600; white-space:nowrap; font-variant-numeric:tabular-nums; pointer-events:none;
}
#as-overlay .as-frei-mass[hidden], #as-overlay .as-frei-rahmen[hidden], #as-overlay .as-frei-hover[hidden]{display:none;}
#as-overlay .as-stagearea.is-frei [data-stage] *{cursor:move;}
#as-overlay .as-stagearea.is-frei [data-stage] [data-field],
#as-overlay .as-stagearea.is-frei [data-stage] [data-field] *,
#as-overlay .as-stagearea.is-frei [data-stage] .as-frei-tippt,
#as-overlay .as-stagearea.is-frei [data-stage] .as-frei-tippt *{cursor:text;}
#as-overlay .as-stagearea.is-frei [data-stage] [data-as-chrome] button{cursor:pointer;}
#as-overlay .as-frei-tippt{outline:1px solid #206efb; outline-offset:2px;}

/* Kontextmenue */
#as-overlay .as-km{
  position:absolute; z-index:120; min-width:236px; max-width:300px; padding:6px; border-radius:14px;
  background:rgba(255,255,255,.96); color:#0f172a; font-size:13px;
  -webkit-backdrop-filter:blur(18px) saturate(1.6); backdrop-filter:blur(18px) saturate(1.6);
  box-shadow:0 0 0 1px rgba(15,23,42,.08), 0 18px 48px rgba(15,23,42,.22), 0 2px 6px rgba(15,23,42,.08);
  opacity:0; transform:scale(.96); transition:opacity .14s ease, transform .2s cubic-bezier(.2,.9,.25,1.15);
}
#as-overlay .as-km.is-in{opacity:1; transform:none;}
#as-overlay .as-km-item{
  display:flex; align-items:center; gap:10px; width:100%; border:0; margin:0; background:transparent;
  padding:7px 10px; border-radius:9px; text-align:left; font:inherit; color:inherit; cursor:pointer;
  transition:background .12s ease, color .12s ease, transform .12s ease;
}
#as-overlay .as-km-item:hover, #as-overlay .as-km-item:focus-visible, #as-overlay .as-km-item.is-offen{background:#eef4ff; color:#165fd9; outline:none;}
#as-overlay .as-km-item:active{transform:scale(.985);}
#as-overlay .as-km-item[disabled]{opacity:.42; cursor:default; background:transparent; color:inherit; transform:none;}
#as-overlay .as-km-ico{width:18px; flex:0 0 18px; display:grid; place-items:center; color:#64748b; font-size:13px; transition:color .12s ease, transform .18s cubic-bezier(.2,.8,.2,1);}
#as-overlay .as-km-item:hover .as-km-ico, #as-overlay .as-km-item.is-offen .as-km-ico{color:#206efb; transform:scale(1.1);}
#as-overlay .as-km-ico svg{width:15px; height:15px; display:block;}
#as-overlay .as-km-label{flex:1 1 auto; white-space:nowrap;}
#as-overlay .as-km-kurz{font:600 11px/1 'Circular Std', system-ui, sans-serif; color:#94a3b8; letter-spacing:.02em;}
#as-overlay .as-km-pfeil{font-size:10px; color:#94a3b8;}
#as-overlay .as-km-item.is-gefahr{color:#b91c1c;}
#as-overlay .as-km-item.is-gefahr .as-km-ico{color:#dc2626;}
#as-overlay .as-km-item.is-gefahr:hover{background:#fef2f2; color:#991b1b;}
#as-overlay .as-km-trenner{height:1px; margin:5px 8px; background:rgba(15,23,42,.08);}
#as-overlay .as-km-titel{padding:8px 10px 4px; font-size:10.5px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#94a3b8;}
#as-overlay .as-km-farben{display:grid; grid-template-columns:repeat(7, 24px); gap:6px; padding:4px 10px 8px;}
#as-overlay .as-km-farbe{
  width:24px; height:24px; padding:0; border:0; border-radius:999px; background:var(--f); cursor:pointer;
  box-shadow:inset 0 0 0 1px rgba(15,23,42,.14); transition:transform .15s cubic-bezier(.2,.8,.2,1);
}
#as-overlay .as-km-farbe:hover{transform:scale(1.15);}
#as-overlay .as-km-farbe.is-on{box-shadow:inset 0 0 0 1px rgba(15,23,42,.14), 0 0 0 2px #fff, 0 0 0 3px #206efb;}
#as-overlay .as-km-eigene{
  position:relative; width:24px; height:24px; border-radius:999px; display:grid; place-items:center; overflow:hidden; cursor:pointer;
  background:conic-gradient(#ef4444, #f59e0b, #22c55e, #06b6d4, #6366f1, #ec4899, #ef4444); color:#fff; font-size:10px;
  transition:transform .15s cubic-bezier(.2,.8,.2,1);
}
#as-overlay .as-km-eigene:hover{transform:scale(1.15);}
#as-overlay .as-km-eigene input{position:absolute; inset:0; width:100%; height:100%; opacity:0; cursor:pointer; border:0; padding:0;}

/* Ribbon: Anordnen und CI */
#as-overlay .as-ribbon-frei{display:inline-flex; align-items:center; gap:2px; flex-wrap:wrap;}
#as-overlay .as-ribbon button svg{width:16px; height:16px; display:block;}
#as-overlay .as-ribbon button[disabled]{opacity:.35; cursor:default; background:transparent; box-shadow:none; color:#0f172a;}
#as-overlay .as-ribbon .as-ribbon-ci{width:auto; padding:0 11px; display:inline-flex; gap:7px; font-size:12px; font-weight:700; color:#475569;}
#as-overlay .as-ribbon .as-ribbon-ci.is-frei{background:#fff7ed; color:#c2410c;}
#as-overlay .as-ribbon .as-ribbon-ci.is-frei:hover{background:#ffedd5; color:#9a3412; box-shadow:none;}
@media (prefers-reduced-motion:reduce){
  #as-overlay .as-km, #as-overlay .as-km-item, #as-overlay .as-km-ico, #as-overlay .as-frei-griff, #as-overlay .as-frei-zug{transition:none;}
  #as-overlay .as-crop:not([hidden]) .as-crop-card, #as-overlay .as-ci-badge{animation:none;}
}
`;

const CHROME_CSS = `
#as-overlay{
  position:fixed; inset:0; z-index:12000;
  background:var(--app-bg,#f4f7fb); color:var(--ink,#0f172a);
  font-family:'Circular Std', system-ui, -apple-system, sans-serif;
  display:grid; grid-template-columns:250px 1fr; overflow:hidden;
}
/* Im Artikel-Popup: absolute Ebene im Rahmen des Popups, eigene Rundung, damit
   die Ecken des Popups nicht ueberdeckt werden. */
#as-overlay.as-in-host{position:absolute; inset:0; z-index:40; border-radius:inherit;}
#as-overlay *{box-sizing:border-box;}
#as-overlay button{font:inherit; color:inherit; cursor:pointer;}
#as-overlay .as-rail{
  background:var(--bg,#fff); border-right:1px solid var(--line,#e2e8f0);
  padding:20px 18px; display:flex; flex-direction:column; gap:22px; overflow:auto;
  min-height:0; height:100%;
}
#as-overlay .as-back{
  display:inline-flex; align-items:center; gap:10px; align-self:flex-start;
  background:transparent; border:1px solid var(--line,#e2e8f0); border-radius:999px;
  padding:8px 16px; font-size:13px; font-weight:600;
}
#as-overlay .as-back:hover{border-color:var(--brand,#206efb); color:var(--brand,#206efb);}
#as-overlay .as-railtitle{font-size:11px; font-weight:700; letter-spacing:1.6px; text-transform:uppercase; color:var(--muted,#475569);}
#as-overlay .as-steps{list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:6px;}
#as-overlay [data-gesperrt]{opacity:.42; cursor:not-allowed !important; filter:grayscale(1);}
#as-overlay .as-steps li.is-gesperrt{opacity:.4; cursor:default;}
#as-overlay .as-steps li{
  display:flex; align-items:center; gap:12px; padding:11px 12px; border-radius:12px;
  font-size:14px; color:var(--muted,#475569); border:1px solid transparent;
}
#as-overlay .as-steps li b{
  width:24px; height:24px; border-radius:999px; flex:0 0 auto;
  display:grid; place-items:center; font-size:12px;
  background:var(--surface,#f8fafc); color:var(--muted,#475569);
}
#as-overlay .as-steps li[data-state="done"]{color:var(--ink,#0f172a);}
#as-overlay .as-steps li[data-state="done"] b{background:var(--brand-light,#eff6ff); color:var(--brand,#206efb);}
#as-overlay .as-steps li[data-state="active"]{
  background:var(--brand-light,#eff6ff); color:var(--brand-dark,#165fd9);
  border-color:var(--brand,#206efb); font-weight:700;
}
#as-overlay .as-steps li[data-state="active"] b{background:var(--brand,#206efb); color:#fff;}
#as-overlay .as-steps li[data-act]{cursor:pointer;}
#as-overlay .as-steps li[data-act]:hover{
  background:var(--brand-light,#eff6ff); color:var(--brand,#206efb);
}
#as-overlay .as-rail-tab{
  display:flex; align-items:center; gap:12px; margin-top:auto; width:100%; flex-shrink:0;
  padding:11px 12px; border-radius:12px; font-size:14px; font-weight:600;
  color:var(--muted,#475569); background:transparent; border:1px solid transparent; text-align:left;
}
#as-overlay .as-rail-tab:hover{
  background:var(--brand-light,#eff6ff); color:var(--brand,#206efb); border-color:var(--brand,#206efb);
}
#as-overlay .as-rail-tab.is-on{
  background:var(--brand-light,#eff6ff); color:var(--brand-dark,#165fd9);
  border-color:var(--brand,#206efb); font-weight:700;
}
#as-overlay .as-rail-tab b{
  width:24px; height:24px; border-radius:999px; flex:0 0 auto;
  display:grid; place-items:center; font-size:11px;
  background:var(--surface,#f8fafc); color:var(--muted,#475569);
}
#as-overlay .as-rail-tab.is-on b{background:var(--brand,#206efb); color:#fff;}
#as-overlay .as-rail-tab:hover b{background:var(--brand-light,#eff6ff); color:var(--brand,#206efb);}

#as-overlay .as-main{display:grid; grid-template-rows:auto minmax(0, 1fr); min-width:0; min-height:0; overflow:hidden;}
#as-overlay .as-main:has(.as-ribbon){grid-template-rows:auto auto minmax(0, 1fr);}
#as-overlay .as-topbar{
  display:flex; align-items:center; justify-content:space-between; gap:16px;
  padding:16px 24px; border-bottom:1px solid var(--line,#e2e8f0); background:var(--bg,#fff);
  position:relative; z-index:12;
}
#as-overlay .as-topbar h2{margin:0; font-size:17px; font-weight:700;}
#as-overlay .as-topactions{display:flex; gap:8px; flex-wrap:wrap;}
#as-overlay .as-content{min-height:0; overflow:auto; padding:24px;}
/* Im Fragebogen scrollt ausschliesslich die Antwortspalte. Ein zweiter
   Scrollbereich in der Mitte war der Grund, dass sich das Studio nicht wie ein
   Fenster, sondern wie eine Webseite im Fenster anfuehlte. */
/* Unten extra Luft: die gerundete Vorschaukarte und ihr Schatten
   duerfen nicht am Signal-Layer-Rahmen anliegen und abgeschnitten werden. */
#as-overlay .as-content:has(.as-split2){overflow:hidden; padding:20px 24px 32px; display:flex; flex-direction:column;}
#as-overlay .as-content{container-type:inline-size;}

#as-overlay .as-btn{
  display:inline-flex; align-items:center; gap:8px; border-radius:10px;
  border:1px solid var(--line,#e2e8f0); background:var(--bg,#fff);
  padding:9px 14px; font-size:13px; font-weight:600;
}
#as-overlay .as-btn:hover{border-color:var(--brand,#206efb); color:var(--brand,#206efb);}
#as-overlay .as-btn[disabled]{opacity:.5; cursor:not-allowed;}
#as-overlay .as-btn--primary{background:var(--brand,#206efb); border-color:var(--brand,#206efb); color:#fff;}
#as-overlay .as-btn--primary:hover{background:var(--brand-dark,#165fd9); border-color:var(--brand-dark,#165fd9); color:#fff;}
#as-overlay .as-btn--ghost{border-style:dashed;}
#as-overlay .as-btn--icon{padding:8px 10px;}
#as-overlay .as-btn--icon.as-close{
  width:36px; height:36px; padding:0; display:grid; place-items:center; border-radius:10px;
}

#as-overlay .as-ribbon{
  display:flex; align-items:center; gap:4px; flex-wrap:wrap;
  padding:8px 16px; border-bottom:1px solid var(--line,#e2e8f0);
  background:#f8fafc;
}
#as-overlay .as-ribbon[data-open="1"]{display:flex;}
#as-overlay .as-ribbon button{
  border:0; background:transparent; border-radius:8px; width:34px; height:34px;
  display:grid; place-items:center; font-size:13px; color:#0f172a;
}
#as-overlay .as-ribbon button:hover{background:#fff; color:var(--brand,#206efb); box-shadow:0 0 0 1px var(--line,#e2e8f0);}
#as-overlay .as-ribbon.is-ki-gesperrt > :not(.as-ribbon-info){opacity:.35; pointer-events:none; filter:grayscale(1);}
#as-overlay .as-ribbon-info{position:relative; margin-left:6px; width:30px; height:30px; display:inline-flex; align-items:center; justify-content:center; color:var(--brand,#206efb); font-size:15px; cursor:help; border-radius:8px;}
#as-overlay .as-ribbon-info:focus-visible{outline:2px solid var(--brand,#206efb); outline-offset:1px;}
#as-overlay .as-ribbon-tip{position:absolute; top:calc(100% + 8px); left:0; width:260px; padding:10px 12px; border-radius:10px; background:#0f172a; color:#fff; font-size:12px; font-weight:500; line-height:1.45; box-shadow:0 10px 30px rgba(15,23,42,.25); opacity:0; visibility:hidden; transition:opacity .15s; z-index:30; pointer-events:none;}
#as-overlay .as-ribbon-info:hover .as-ribbon-tip, #as-overlay .as-ribbon-info:focus .as-ribbon-tip{opacity:1; visibility:visible;}
#as-overlay .as-btn.is-hinweis{animation:as-hinweis 1s ease-in-out infinite; box-shadow:0 0 0 3px rgba(32,110,251,.35), 0 0 18px rgba(32,110,251,.55);}
@keyframes as-hinweis{50%{box-shadow:0 0 0 6px rgba(32,110,251,.18), 0 0 26px rgba(32,110,251,.7);}}
@media (prefers-reduced-motion: reduce){#as-overlay .as-btn.is-hinweis{animation:none;}}
#as-overlay .as-ribbon hr{width:1px; height:22px; border:0; background:var(--line,#e2e8f0); margin:0 4px;}
#as-overlay .as-ribbon .as-swatch{width:16px; height:16px; border-radius:999px; border:1px solid rgba(15,23,42,.18); display:block;}
#as-overlay .as-ribbon select{
  font:inherit; font-size:12px; height:34px; border:1px solid var(--line,#e2e8f0);
  border-radius:8px; background:#fff; padding:0 8px; color:#0f172a;
}

#as-overlay .as-pagehost{position:relative; display:block; width:max-content; max-width:100%; max-height:100%;}
#as-overlay .as-fs-btn{
  position:absolute; right:8px; bottom:8px; z-index:8;
  width:34px; height:34px; border-radius:10px;
  border:1px solid var(--line,#e2e8f0); background:#fff; color:#0f172a;
  box-shadow:0 6px 18px rgba(15,23,42,.12);
  display:grid; place-items:center;
}
#as-overlay .as-pagehost > .as-fs-btn,
#as-overlay .as-prev-big > .as-fs-btn{right:8px; bottom:8px;}
#as-overlay .as-fs-btn:hover{border-color:var(--brand,#206efb); color:var(--brand,#206efb);}
#as-overlay .as-fs-exit{
  display:none; position:absolute; top:12px; right:12px; z-index:60;
  width:36px; height:36px; border-radius:10px;
  border:1px solid var(--line,#e2e8f0); background:#fff; color:#0f172a;
  box-shadow:0 8px 24px rgba(15,23,42,.16);
  place-items:center;
}
#as-overlay.as-fs-open{position:fixed; z-index:100030; inset:0; width:100%; height:100%; border-radius:0; grid-template-columns:1fr;}
body.as-asset-fullscreen #article-detail-modal,
body.as-asset-fullscreen #technical-audit-modal,
body.as-asset-fullscreen .review-track-popover{visibility:hidden!important; pointer-events:none!important;}
#as-overlay.as-fs-open .as-rail,
#as-overlay.as-fs-open .as-split2-form,
#as-overlay.as-fs-open .as-prev-label,
#as-overlay.as-fs-open .as-fs-btn{display:none!important;}
#as-overlay.as-fs-open .as-main{grid-template-rows:auto minmax(0,1fr);}
#as-overlay.as-fs-open .as-main:has(.as-ribbon){grid-template-rows:auto auto minmax(0,1fr);}
#as-overlay.as-fs-open .as-content{padding:8px;}
#as-overlay.as-fs-open .as-split2{grid-template-columns:1fr;}
#as-overlay.as-fs-open .as-split2-prev{height:100%;}
#as-overlay.as-fs-open .as-topbar{padding:8px 16px;}
#as-overlay.as-fs-open.as-fs-tools-hidden .as-topbar,
#as-overlay.as-fs-open.as-fs-tools-hidden .as-ribbon,
#as-overlay.as-fs-open.as-fs-tools-hidden .as-inspector,
#as-overlay.as-fs-open.as-fs-tools-hidden .as-fmt,
#as-overlay.as-fs-open.as-fs-tools-hidden [data-as-chrome],
#as-overlay.as-fs-open.as-fs-tools-hidden .as-prev-nav{display:none!important;}
#as-overlay.as-fs-open.as-fs-tools-hidden .as-main,
#as-overlay.as-fs-open.as-fs-tools-hidden .as-main:has(.as-ribbon){grid-template-rows:minmax(0,1fr);}
#as-overlay.as-fs-open.as-fs-tools-hidden .as-work{grid-template-columns:1fr;}
#as-overlay.as-fs-open.as-fs-tools-hidden .as-content{padding:0;}
#as-overlay .as-fs-controls{display:none; position:absolute; right:12px; bottom:12px; z-index:100; align-items:center; gap:5px; padding:6px; border:1px solid #dce6f5; border-radius:14px; background:#fffffff0; backdrop-filter:blur(12px); box-shadow:0 8px 30px #17386620;}
#as-overlay.as-fs-open .as-fs-controls{display:flex;}
#as-overlay .as-fs-controls button{width:34px; height:34px; border:0; border-radius:9px; background:transparent; color:var(--brand,#206efb); display:grid; place-items:center; cursor:pointer;}
#as-overlay .as-fs-controls button:hover,#as-overlay .as-fs-controls button:focus-visible{background:#e8f0ff; outline:2px solid #a8c5ff;}
#as-overlay .as-fs-controls output{min-width:48px; text-align:center; font-size:12px; font-variant-numeric:tabular-nums; color:#405575;}
#as-overlay .as-fs-controls.is-collapsed > :not([data-act="toggle-fs-controls"]){display:none;}
#as-overlay .as-fs-controls.is-collapsed{padding:4px;}

#as-overlay .em-shot-hint{display:none !important;}
#as-overlay .li-photo-hint{display:none !important;}
#as-overlay .em-shot:not(:has(img[src]:not([src=""]))),
#as-overlay .as-picslot--tpl:not(:has(img[src]:not([src=""]))){
  background:#eff6ff;
}
#as-overlay .em-shot:has(img[src]:not([src=""])){
  background:var(--status-bg,#f8fafc);
}
#as-overlay .em-shot:not(:has(img[src]:not([src=""])))::after,
#as-overlay .as-picslot--tpl:not(:has(img[src]:not([src=""])))::after{
  content:""; position:absolute; inset:0; pointer-events:none; z-index:1;
  background:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none'><rect x='3' y='5' width='18' height='14' rx='2' stroke='%23206efb' stroke-width='1.75'/><circle cx='8.2' cy='10' r='1.4' fill='%23206efb'/><path d='M5 17l4.2-4.2 2.6 2.6 2.4-2.4L19 17' stroke='%23206efb' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'/></svg>") center/28px 28px no-repeat;
}
/* Im Memo steht das Symbol allein fuer das fehlende Motiv, ohne Beschriftung.
   Bei 28 px verschwand es in einer halben A4-Seite. */
#as-overlay .as-stage--memo .as-picslot--tpl:not(:has(img[src]:not([src=""])))::after{
  background-size:64px 64px;
}
#as-overlay .as-stage--memo .em-cover-bg .as-picslot--tpl:not(:has(img[src]:not([src=""])))::after{
  background-size:96px 96px;
}

#as-overlay [data-field][contenteditable="true"]{
  outline:none !important; border-radius:6px; box-shadow:none;
}
#as-overlay p[data-field][contenteditable="true"],
#as-overlay h1[data-field][contenteditable="true"],
#as-overlay h2[data-field][contenteditable="true"],
#as-overlay h3[data-field][contenteditable="true"],
#as-overlay div[data-field][contenteditable="true"]{display:block;}
#as-overlay span[data-field][contenteditable="true"]{display:inline-block; max-width:100%; vertical-align:baseline;}
#as-overlay b[data-field][contenteditable="true"]{display:inline-block; max-width:100%; vertical-align:baseline;}
#as-overlay [data-field][contenteditable="true"]:focus,
#as-overlay [data-field][contenteditable="true"]:focus-visible{
  box-shadow:0 0 0 1.5px rgba(100,116,139,.4);
  background:rgba(248,250,252,.55);
}

#as-overlay .as-prev-host{overflow:visible;}
#as-overlay .as-split2-prev{overflow:visible;}
#as-overlay .as-stagearea.is-zoom{overflow:auto; justify-content:flex-start; align-items:flex-start;}

#as-overlay .as-form{max-width:none; display:flex; flex-direction:column; gap:0;}
/* Jede Frage ist ein Abschnitt mit Trennlinie statt einer freien Lücke: so
   liegen Label, Optionen und Freitext auf einer Kante. */
#as-overlay .as-q{display:flex; flex-direction:column; gap:10px; padding:16px 0; border-top:1px solid var(--line,#e2e8f0);}
#as-overlay .as-q:first-child{border-top:0; padding-top:0;}
#as-overlay .as-q > label{font-size:.72rem; font-weight:700; letter-spacing:.09em; text-transform:uppercase; color:var(--muted,#475569);}
#as-overlay .as-q{display:flex; flex-direction:column; gap:10px;}
#as-overlay .as-q > label{font-size:14px; font-weight:700;}
#as-overlay .as-opts{display:flex; flex-wrap:wrap; gap:8px; align-items:stretch;}
/* Eine Entweder-oder-Frage steht nebeneinander, nicht untereinander: die Wahl
   ist ein Vergleich, kein Durchlesen. */
#as-overlay .as-opts:not(:has(> :nth-child(3))) > .as-opt{flex:1 1 0; justify-content:center; text-align:center;}
#as-overlay .as-opt{
  position:relative; display:inline-flex; align-items:center; gap:8px; padding:9px 15px;
  border:1px solid var(--line,#e2e8f0); border-radius:999px;
  background:var(--bg,#fff); font-size:13px; cursor:pointer; user-select:none;
  /* Eine Zeile, feste Hoehe. Vorher richtete sich die Hoehe nach der laengsten
     Beschriftung, und die Pillen waren von Frage zu Frage unterschiedlich dick:
     "Bilder" 103 px, "Benchmarking" 53 px. Passen zwei nicht nebeneinander,
     rutscht die zweite auf eine eigene Zeile statt umzubrechen. */
  min-height:40px; white-space:nowrap; max-width:100%;
}
#as-overlay .as-opt > span{overflow:hidden; text-overflow:ellipsis;}
#as-overlay .as-opt input{position:absolute; opacity:0; pointer-events:none;}
/* Knopfvariante derselben Pille: gleiche Form, gleiche Farben. Sie traegt
   Zusatzdaten am Element, was ein Radio nicht kann. */
#as-overlay button.as-opt{font:inherit; font-size:13px; color:inherit; text-align:left;}
#as-overlay button.as-opt:hover:not(:disabled){border-color:var(--brand,#206efb); color:var(--brand,#206efb);}
#as-overlay button.as-opt:disabled{opacity:.45; cursor:not-allowed;}
#as-overlay .as-opt.is-active{
  border-color:var(--brand,#206efb); background:var(--brand-light,#eff6ff);
  color:var(--brand-dark,#165fd9); font-weight:700;
}
#as-overlay .as-opt.is-active .as-tag{color:var(--brand,#206efb); border-color:currentColor; background:transparent;}
#as-overlay .as-opt-plus{font-size:.62rem; opacity:.55; margin-left:2px;}

/* ── Schrittweiser Fragebogen ─────────────────────────────────────────────
   Eine Frage offen, die beantworteten darueber als Zeile. Der Fortschritt
   steht oben, damit die Laenge des Wegs sichtbar bleibt. */
#as-overlay .as-progress{display:flex; flex-direction:column; gap:6px; padding-bottom:14px;}
#as-overlay .as-progress-bar{height:4px; border-radius:999px; background:var(--line,#e2e8f0); overflow:hidden;}
#as-overlay .as-progress-bar span{display:block; height:100%; border-radius:999px; background:var(--brand,#206efb);
  transition:width .28s cubic-bezier(.22,1,.36,1);}
#as-overlay .as-progress-text{font-size:.7rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase;
  color:var(--muted,#475569);}

#as-overlay .as-step{display:block; width:100%; text-align:left; border:1px solid var(--line,#e2e8f0);
  border-radius:14px; background:var(--bg,#fff); margin-bottom:10px;}
#as-overlay .as-step--done{display:flex; align-items:center; gap:10px; padding:10px 14px; cursor:pointer;
  font:inherit; color:var(--muted,#475569);}
#as-overlay .as-step--done:hover{border-color:var(--brand,#206efb); color:var(--ink,#0f172a);}
#as-overlay .as-step--done .as-step-label{font-size:12px; font-weight:700; letter-spacing:.06em; text-transform:uppercase;}
#as-overlay .as-step--done .as-step-wert{flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
  font-size:13px; font-weight:600; color:var(--ink,#0f172a);}
#as-overlay .as-step--done .as-step-stift{font-size:11px; opacity:.5;}
#as-overlay .as-step-nr{display:grid; place-items:center; flex:0 0 auto; width:22px; height:22px; border-radius:999px;
  background:var(--brand-light,#eff6ff); color:var(--brand,#206efb); font-size:11px; font-weight:700;}
#as-overlay .as-step--done .as-step-nr{background:var(--brand,#206efb); color:#fff;}
#as-overlay .as-step--open:has(.as-dd.is-open) .as-step-fuss{position:relative; z-index:1; backdrop-filter:none;}
#as-overlay .as-step--open{padding:16px; box-shadow:0 8px 26px rgba(15,23,42,.07); border-color:#cfe0fd;
  animation:as-step-in .22s cubic-bezier(.22,1,.36,1);}
#as-overlay .as-step-kopf{display:flex; align-items:center; gap:10px; margin-bottom:12px;}
#as-overlay .as-step-kopf label{font-size:15px; font-weight:700; color:var(--ink,#0f172a);}
#as-overlay .as-step-fuss{position:sticky; bottom:-1px; z-index:30; display:flex; align-items:center; gap:8px;
  margin:16px -2px -2px; padding:12px 2px 2px; border-top:1px solid var(--line,#e2e8f0);
  background:linear-gradient(180deg,rgba(255,255,255,.94),#fff 34%); backdrop-filter:blur(8px);}
/* Ein geoeffnetes Auswahlmenue ist Teil des Schritts. Der klebende Fuss darf
   sich nicht davorlegen, wenn die Inhaltsliste bis an den unteren Rand reicht. */
#as-overlay .as-step-zurueck{margin-right:auto;}
@keyframes as-step-in{from{opacity:0; transform:translateY(6px);} to{opacity:1; transform:none;}}

/* Vorlagen als Kacheln: der Grundton ist die Aussage, deshalb wird er gezeigt
   und nicht beschrieben. */
#as-overlay .as-designs{display:grid; grid-template-columns:repeat(auto-fill, minmax(120px, 1fr)); gap:10px;}
#as-overlay .as-design{display:flex; flex-direction:column; gap:8px; padding:10px; border:1px solid var(--line,#e2e8f0);
  border-radius:12px; background:var(--bg,#fff); cursor:pointer; font:inherit; text-align:left;}
#as-overlay .as-design:hover{border-color:var(--brand,#206efb);}
#as-overlay .as-design.is-active{border-color:var(--brand,#206efb); box-shadow:0 0 0 2px rgba(32,110,251,.16);}
#as-overlay .as-design-probe{display:flex; flex-direction:column; justify-content:flex-end; gap:5px; height:64px;
  padding:10px; border-radius:8px; background:#fff; border:1px solid var(--line,#e2e8f0);}
#as-overlay .as-design-probe[data-theme="dunkel"]{background:#0b1f45; border-color:#0b1f45;}
#as-overlay .as-design-bar{display:block; width:26px; height:4px; border-radius:999px; background:var(--brand,#206efb);}
#as-overlay .as-design-zeile{display:block; height:6px; border-radius:3px; background:rgba(15,23,42,.16);}
#as-overlay .as-design-zeile--kurz{width:60%;}
#as-overlay .as-design-probe[data-theme="dunkel"] .as-design-zeile{background:rgba(255,255,255,.32);}
#as-overlay .as-design-name{font-size:12px; font-weight:700; color:var(--ink,#0f172a);}
#as-overlay .as-linkbtn{align-self:flex-start; margin-top:10px; display:inline-flex; align-items:center; gap:6px;
  padding:0; border:0; background:none; color:var(--brand,#206efb); font:inherit; font-size:12px; font-weight:700;
  cursor:pointer;}
#as-overlay .as-linkbtn:hover{text-decoration:underline;}

/* Fehlt eine Voraussetzung, zeigt der Kasten den Weg dorthin statt nur den
   Mangel zu melden. */
#as-overlay .as-notice{display:flex; align-items:center; gap:12px; margin-top:10px; padding:12px 14px;
  border:1px solid #cfe0fd; border-radius:12px;
  background:var(--brand-light,#eff6ff);}
#as-overlay .as-notice-icon{display:grid; place-items:center; flex:0 0 auto; width:30px; height:30px;
  border-radius:999px; background:#fff; color:var(--brand,#206efb);}
#as-overlay .as-notice-text{flex:1; min-width:0;}
#as-overlay .as-notice-text b{display:block; font-size:13px; color:var(--ink,#0f172a);}
#as-overlay .as-guidance{display:flex; gap:9px; align-items:flex-start; margin-top:10px; padding:10px 12px;
  border:1px solid #cfe0fd; border-radius:11px; background:var(--brand-light,#eff6ff);
  color:var(--muted,#475569); font-size:12px; line-height:1.45;}
#as-overlay .as-guidance i{margin-top:2px; color:var(--brand,#206efb);}
#as-overlay .as-guidance.is-warning{border-color:#f2c94c; background:#fffbeb; color:#7c5b00;}
#as-overlay .as-guidance.is-warning i{color:#b7791f;}
/* Fragebogen links, Vorschau rechts. Bei schmalem Popup untereinander. */
#as-overlay .as-split2--liste{grid-template-columns:minmax(0, 820px) !important; justify-content:center;}
#as-overlay .as-split2{display:grid; grid-template-columns:minmax(320px, 460px) minmax(0, 1fr); gap:20px; align-items:stretch; flex:1; min-height:0; width:100%; height:auto;}
#as-overlay .as-split2-form{overflow-y:auto; max-height:100%; padding-right:10px; scrollbar-width:thin;}
#as-overlay .as-split2-form::-webkit-scrollbar{width:8px;}
#as-overlay .as-split2-form::-webkit-scrollbar-thumb{background:var(--line,#e2e8f0); border-radius:99px;}
#as-overlay .as-split2-prev{position:sticky; top:0; display:flex; flex-direction:column; gap:8px; min-height:0; align-self:stretch; overflow:visible; padding:0 8px 16px 0; box-sizing:border-box;}
#as-overlay .as-prev-label{font-size:.68rem; font-weight:700; letter-spacing:.09em; text-transform:uppercase; color:var(--muted,#475569);}
/* Die Flaeche nimmt den Rest. Innenabstand haelt Radius und Schatten
   innerhalb des Hosts, damit overflow:hidden am Overlay sie nicht kappt. */
#as-overlay .as-prev-host{flex:1 1 auto; min-height:0; width:100%; display:flex; align-items:center; justify-content:center; position:relative; padding:8px 8px 18px; box-sizing:border-box;}
#as-overlay .as-prev-big{max-width:100%; max-height:100%; min-height:0;
  box-sizing:border-box; display:flex; align-items:flex-start; justify-content:flex-start;
  overflow:hidden; padding:0; border:0; border-radius:14px; background:#fff; position:relative;
  box-shadow:0 12px 40px rgba(15,23,42,.14);}
#as-overlay .as-prev-big[data-kind="linkedin"]{aspect-ratio:1080/1350; flex:0 0 auto;}
#as-overlay .as-prev-big[data-kind="memo"]{aspect-ratio:210/297;}
#as-overlay .as-caption{margin-top:10px; padding:12px 14px; border:1px solid var(--line,#e2e8f0); border-radius:12px;
  background:var(--bg,#fff); max-height:22vh; overflow-y:auto;}
#as-overlay .as-caption-head{display:block; font-size:.68rem; font-weight:700; letter-spacing:.09em;
  text-transform:uppercase; color:var(--muted,#475569); margin-bottom:6px;}
#as-overlay .as-caption p{font-size:13px; line-height:1.5; white-space:pre-wrap; color:var(--ink,#0f172a);}
#as-overlay .as-prev-scale{display:block; transform-origin:top left; flex:0 0 auto; pointer-events:none;}
#as-overlay .as-prev-scale .as-ki-nochmal{pointer-events:auto;}
#as-overlay .as-ki-nochmal:hover{background:#165fd9 !important;}
#as-overlay .as-prev-scale .as-stage,
#as-overlay .as-prev-scale .li{box-shadow:none; border-radius:0;}
@container (max-width: 860px){
  #as-overlay .as-split2{grid-template-columns:1fr; grid-template-rows:auto minmax(220px, 40vh);}
  #as-overlay .as-split2-prev{position:static;}
}
/* Die Buehne aus der Vorlage traegt ihre Masse selbst, damit das Einpassen
   nicht auf einen zusammengefallenen Rahmen rechnet. */
#as-overlay .as-stage--tpl{width:1080px; height:1350px; flex:0 0 auto; overflow:hidden; border-radius:0;}
#as-overlay .as-stage--tpl.as-stage--bild{height:auto;}

/* Bildplatz in der Vorlage: die Bedienung liegt als Auflage darauf. */
/* Eigener Namensraum ohne Basisklasse. Die Slots hiessen frueher .as-img und
   danach .as-slot - beides existiert bereits, einmal im Vorlagen-CSS und
   einmal im Studio, jeweils mit deckendem Grund. Der Slot legte sich dadurch
   ueber die ganze Folie: bei "Titel mit Bild" war weder Motiv noch Text zu
   sehen. */
#as-overlay .as-picslot--tpl{position:relative; display:block;}
#as-overlay .as-picslot--bg{position:absolute; inset:0; z-index:3; display:block; pointer-events:none;}
#as-overlay .as-picslot--bg.is-empty{background:linear-gradient(160deg,#eff6ff 0%,#dbeafe 100%);}
/* Der Hinweis sitzt als Chip ueber dem Einfuegen-Knopf, nicht mittig auf der
   Folie: dort liegt bei jeder Bildvorlage die Ueberschrift. */
#as-overlay .as-img-empty{
  position:absolute; right:24px; bottom:170px; max-width:62%;
  display:grid; justify-items:end; gap:6px; padding:16px 20px;
  border-radius:16px; background:rgba(255,255,255,.9);
  box-shadow:0 8px 26px rgba(15,23,42,.14);
  color:#1d4ed8; text-align:right;
}
#as-overlay .as-img-empty i{font-size:30px; opacity:.6;}
#as-overlay .as-img-empty b{font-size:26px; font-weight:750;}
#as-overlay .as-img-empty > span{font-size:20px; line-height:1.35; color:#3b6fd4;}
#as-overlay .as-picslot--bg .as-img-ui{pointer-events:auto;}

/* Vorschau der Varianten: 150px breite Buehne, also Faktor 150/1080. */
/* Platzhalter, wenn das Modell das Layout waehlt. Kein Rahmen um Leere, sondern
   eine ruhige Aussage. */
#as-overlay .as-prev-empty{display:flex; flex-direction:column; align-items:center; justify-content:center;
  gap:8px; width:100%; height:100%; padding:24px 28px; text-align:center; text-wrap:balance;
  color:var(--muted,#475569);}
#as-overlay .as-prev-empty i{font-size:1.5rem; color:var(--brand,#206efb); opacity:.75;}
#as-overlay .as-prev-empty b{font-size:.92rem; color:var(--ink,#0f172a); max-width:26ch;}
#as-overlay .as-prev-empty span{font-size:.78rem; max-width:30ch; line-height:1.45;}
#as-overlay .as-prev-nav{position:absolute; bottom:10px; left:50%; transform:translateX(-50%);
  z-index:5; display:flex; align-items:center; gap:4px; padding:3px 5px; background:#fff;
  border:1px solid var(--line,#e2e8f0); border-radius:99px; box-shadow:0 6px 18px rgba(15,23,42,.12);}
#as-overlay .as-prev-nav span{font-size:.7rem; font-weight:700; color:var(--muted,#475569); padding:0 4px;}
#as-overlay .as-prev-nav button{width:26px; height:26px; display:flex; align-items:center; justify-content:center;
  border:0; border-radius:50%; background:transparent; color:var(--brand,#206efb); font-size:.72rem;}
#as-overlay .as-prev-nav button:hover{background:var(--brand-light,#eff6ff);}
#as-overlay .as-prev-note{position:absolute; bottom:10px; right:14px; font-size:.7rem; font-weight:600;
  color:var(--muted,#475569); background:#fff; border:1px solid var(--line,#e2e8f0); border-radius:99px; padding:2px 8px;}

/* Weisses Dropdown fuer das Layout. Eine Karte, die sich oeffnet, mit Miniatur
   je Zeile - kein natives select, weil dort kein Bild moeglich ist. */
#as-overlay .as-dd{position:relative;}
#as-overlay .as-ddhead{width:100%; display:flex; align-items:center; justify-content:space-between; gap:10px;
  padding:11px 14px; border:1px solid var(--line,#e2e8f0); border-radius:12px; background:#fff;
  font-size:.86rem; font-weight:600; color:var(--ink,#0f172a); box-shadow:0 1px 2px rgba(15,23,42,.04);}
#as-overlay .as-ddhead:hover{border-color:var(--brand,#206efb);}
#as-overlay .as-ddhead i{font-size:.7rem; color:var(--muted,#475569); transition:transform .15s;}
#as-overlay .as-dd.is-open .as-ddhead{border-color:var(--brand,#206efb); box-shadow:0 0 0 3px rgba(32,110,251,.12);}
#as-overlay .as-dd.is-open .as-ddhead i{transform:rotate(180deg);}
#as-overlay .as-ddlist{display:none; position:absolute; z-index:20; left:0; right:0; top:calc(100% + 6px);
  max-height:340px; overflow-y:auto; padding:6px; background:#fff; border:1px solid var(--line,#e2e8f0);
  border-radius:14px; box-shadow:0 18px 40px rgba(15,23,42,.16);}
#as-overlay .as-dd.is-open .as-ddlist{display:block;}
#as-overlay .as-dd--flow{isolation:isolate;}
#as-overlay .as-dd--flow .as-ddlist{position:static; z-index:2; margin-top:6px; max-height:min(340px,42vh);
  box-shadow:0 8px 24px rgba(15,23,42,.1);}
#as-overlay .as-ddrow{width:100%; display:flex; align-items:center; gap:10px; padding:6px 8px; border:0;
  border-radius:10px; background:transparent; text-align:left; font-size:.82rem; font-weight:600; color:var(--ink,#0f172a);}
#as-overlay .as-ddrow:hover{background:var(--surface,#f8fafc);}
#as-overlay .as-ddrow.is-active{background:var(--brand-light,#eff6ff); color:var(--brand-dark,#165fd9);}
#as-overlay .as-sequence{display:flex; flex-direction:column; gap:7px; margin-bottom:10px;}
#as-overlay .as-sequence-row{display:grid; grid-template-columns:24px 42px minmax(0,1fr) auto; align-items:center; gap:9px;
  padding:7px 8px; border:1px solid var(--line,#e2e8f0); border-radius:11px; background:#fff;}
#as-overlay .as-sequence-nr{display:grid; place-items:center; width:24px; height:24px; border-radius:999px;
  background:var(--brand-light,#eff6ff); color:var(--brand,#206efb); font-size:11px; font-weight:800;}
#as-overlay .as-sequence-copy{min-width:0; display:flex; flex-direction:column; gap:2px;}
#as-overlay .as-sequence-copy b{font-size:12px; color:var(--ink,#0f172a);}
#as-overlay .as-sequence-copy small{font-size:10px; color:var(--muted,#64748b);}
#as-overlay .as-sequence-actions{display:flex; gap:2px;}
#as-overlay .as-sequence-actions button{display:grid; place-items:center; width:26px; height:26px; border:0; border-radius:8px;
  background:transparent; color:var(--muted,#64748b);}
#as-overlay .as-sequence-actions button:hover:not(:disabled){background:var(--brand-light,#eff6ff); color:var(--brand,#206efb);}
#as-overlay .as-sequence-actions button:disabled{opacity:.25; cursor:default;}
#as-overlay .as-ddrow-add{margin-left:auto; display:grid; place-items:center; width:26px; height:26px; border-radius:999px;
  background:var(--brand-light,#eff6ff); color:var(--brand,#206efb);}
#as-overlay .as-ddtext{flex:1; min-width:0;}
#as-overlay .as-ddthumb{flex:0 0 auto; width:42px; height:52px; border-radius:6px; overflow:hidden;
  border:1px solid var(--line,#e2e8f0); background:#fff; display:flex; align-items:center; justify-content:center; color:var(--brand,#206efb);}
#as-overlay .as-mini{display:block; flex:0 0 40px; width:40px; height:50px; overflow:hidden;}
#as-overlay .as-mini-in{display:block; width:1080px; height:1350px; transform:scale(.037); transform-origin:top left; pointer-events:none;}

/* Auszeichnung am Layout: hell, dunkel, Bild oder Diagramm. Keine Miniatur
   mehr in der Antwortspalte - die Vorschau rechts zeigt es in gross. */
#as-overlay .as-tag{font-style:normal; font-size:.62rem; font-weight:700; letter-spacing:.05em;
  text-transform:uppercase; color:var(--muted,#475569); background:var(--surface,#f8fafc);
  border:1px solid var(--line,#e2e8f0); border-radius:99px; padding:1px 6px; margin-left:6px;}
#as-overlay .as-opt:has(input:checked) .as-tag{color:var(--brand,#206efb); border-color:currentColor; background:transparent;}
#as-overlay .as-opt:has(input:checked){
  border-color:var(--brand,#206efb); background:var(--brand-light,#eff6ff);
  color:var(--brand-dark,#165fd9); font-weight:700;
}
#as-overlay .as-free{
  width:100%; border:1px solid var(--line,#e2e8f0); border-radius:12px;
  padding:11px 13px; font:inherit; font-size:14px; resize:vertical;
  background:var(--bg,#fff); color:inherit;
}
#as-overlay .lg-guide{list-style:none; margin:6px 0 0; padding:0; display:flex; flex-direction:column; gap:4px;}
#as-overlay .lg-guide-row{display:flex; align-items:flex-start; gap:7px; font-size:12px; line-height:1.4; color:var(--muted,#475569);}
#as-overlay .lg-guide-row i{flex:0 0 auto; margin-top:2px; font-size:.68rem;}
#as-overlay .lg-guide-row--ok i{color:var(--brand,#206efb);}
#as-overlay .lg-guide-row--warn{color:var(--danger,#dc2626);}
#as-overlay .lg-guide-row--warn i{color:var(--danger,#dc2626);}
#as-overlay .lg-guide-row--info i{color:#94a3b8;}
/* Die Zeile faehrt beim Wechsel kurz ein, damit man sieht, dass sie neu gerechnet wurde. */
#as-overlay .lg-guide-row{animation:lg-guide-in .18s cubic-bezier(.22,1,.36,1);}
@keyframes lg-guide-in{from{opacity:0; transform:translateY(-2px);} to{opacity:1; transform:none;}}
#as-overlay .as-free:focus{outline:none; border-color:var(--brand,#206efb); box-shadow:var(--shadow-focus,0 0 0 3px rgba(32,110,251,.15));}

/* ── Abschnitts-Editor der Ansprache ── */
#as-overlay .as-mf{display:flex; flex-direction:column; gap:14px; margin-top:2px;}
#as-overlay .as-mf-kopf{
  display:flex; align-items:baseline; justify-content:space-between; gap:10px;
  font-size:12px; color:var(--muted,#475569);
}
#as-overlay .as-mf-kopf b{font-size:12px; letter-spacing:.06em; text-transform:uppercase; color:var(--brand,#206efb);}
/* Erklaerung liegt hinter einem Symbol, nicht in einem Kasten ueber dem
   Formular. Bei fuenf Abschnitten und fuenfzig Feldern war der Kasten eine
   Wand, die nach dem ersten Lesen nur noch Platz kostete. */
#as-overlay .as-tip{position:relative; display:inline-flex; vertical-align:middle;}
#as-overlay .as-tip{cursor:help;}
#as-overlay .as-tip:hover, #as-overlay .as-tip:focus-within{color:var(--brand,#206efb);}
#as-overlay .as-tip-box{
  position:absolute; left:0; top:calc(100% + 8px); z-index:40; width:290px; max-width:60vw;
  padding:11px 13px 12px; border-radius:12px;
  background:var(--ink,#0f172a); color:#e8eef8;
  font-size:12px; line-height:1.5; font-weight:500; text-transform:none; letter-spacing:0;
  box-shadow:0 14px 34px rgba(15,23,42,.28);
  opacity:0; transform:translateY(-4px); pointer-events:none;
  transition:opacity .16s ease, transform .16s cubic-bezier(.22,1,.36,1);
}
#as-overlay .as-tip:hover .as-tip-box, #as-overlay .as-tip:focus-within .as-tip-box{
  opacity:1; transform:none; pointer-events:auto;
}
#as-overlay .as-tip-box::before{
  content:""; position:absolute; left:4px; top:-5px; width:10px; height:10px;
  background:inherit; transform:rotate(45deg); border-radius:2px;
}
#as-overlay .as-tip-box p{margin:0;}
#as-overlay .as-tip-zweck{font-weight:700; color:#fff; margin-bottom:7px !important;}
#as-overlay .as-tip-liste{margin:0; padding:0 0 0 15px; display:flex; flex-direction:column; gap:4px;}
#as-overlay .as-tip-liste li{color:#c9d6ee;}
#as-overlay .as-tip-bilder{display:flex; gap:7px; margin-top:8px !important; color:#c9d6ee;}
#as-overlay .as-tip-bilder i{flex:0 0 auto; margin-top:2px; color:var(--navy-kick,#6ea3ff);}
#as-overlay .as-tip-text{color:#dce6f7;}
#as-overlay .as-tip-bsp{margin-top:8px !important; padding-top:8px; border-top:1px solid rgba(255,255,255,.14); color:#c9d6ee;}
#as-overlay .as-tip-bsp b{display:block; margin-bottom:2px; font-size:10px; letter-spacing:.08em; text-transform:uppercase; color:var(--navy-kick,#6ea3ff);}
@media (prefers-reduced-motion:reduce){#as-overlay .as-tip-box{transition:none;}}

/* Der Rahmen zeigt in der Vorschau, an welcher Stelle des Dokuments gerade
   geschrieben wird. Der weite Schatten legt den Rest der Seite leise zurueck. */
#as-overlay .as-zoomring{
  position:absolute; pointer-events:none; z-index:6;
  border-style:solid; border-color:var(--brand,#206efb);
  /* Der weite Schatten legt alles ausser der bearbeiteten Stelle zurueck.
     Die Seite bleibt ganz sichtbar, nur eben leiser. */
  box-shadow:0 0 0 9999px rgba(248,250,252,.62), 0 0 0 1px rgba(32,110,251,.35) inset;
  transition:left .3s cubic-bezier(.22,1,.36,1), top .3s cubic-bezier(.22,1,.36,1),
    width .3s cubic-bezier(.22,1,.36,1), height .3s cubic-bezier(.22,1,.36,1);
  animation:as-ring-in .32s cubic-bezier(.22,1,.36,1);
}
@keyframes as-ring-in{from{opacity:0; box-shadow:0 0 0 9999px rgba(248,250,252,0);} to{opacity:1;}}
/* Der Zoom auf den Abschnitt faehrt weich, damit man den Weg sieht. */
#as-overlay [data-livepreview] .as-prev-scale{transition:transform .34s cubic-bezier(.22,1,.36,1);}
@media (prefers-reduced-motion:reduce){
  #as-overlay [data-livepreview] .as-prev-scale{transition:none;}
  #as-overlay .as-zoomring{animation:none;}
}

/* Kein Kasten um jedes Feld: die Schrittkarte ist der einzige Rahmen. Eine
   Haarlinie trennt die Felder, mehr braucht die Reihe nicht. */
#as-overlay .as-mf-feld{display:flex; flex-direction:column; gap:5px;}
#as-overlay .as-mf-feld + .as-mf-feld{border-top:1px solid var(--line,#e2e8f0); padding-top:12px;}
#as-overlay .as-mf-feld > label{
  font-size:11px; letter-spacing:.08em; text-transform:uppercase; font-weight:700;
  color:var(--muted,#475569); display:flex; align-items:center; gap:7px;
}
#as-overlay .as-mf-kopf .as-tip{margin-right:auto;}
#as-overlay .as-mf-rest{margin-left:auto; font-weight:500; letter-spacing:0; text-transform:none;}
#as-overlay .as-mf-rest-n{color:var(--xmut,#94a3b8); font-size:11px;}
#as-overlay .as-mf-rest-n.is-voll{color:var(--danger,#dc2626);}
#as-overlay .as-mf-schaerfen{
  border:0; background:none; padding:0; cursor:pointer; line-height:1;
  color:var(--muted,#94a3b8); font-size:12px; border-radius:6px; transition:color .15s ease, background .15s ease;
  display:inline-flex; align-items:center; justify-content:center; width:22px; height:22px;
}
#as-overlay .as-mf-schaerfen:hover{color:var(--brand,#206efb); background:var(--tint,#eff4ff);}
#as-overlay .as-mf-abschnitt{width:26px; height:26px; font-size:13px; color:var(--brand,#206efb);}
#as-overlay .as-mf-abschnitt:hover{background:var(--tint,#eff4ff);}
#as-overlay .as-mf-schaerfen[disabled]{opacity:.5; cursor:default;}
#as-overlay .as-mf-vorschlag{
  background:var(--tint,#f1f5fb); border-radius:9px; padding:9px 11px; font-size:13px; line-height:1.55;
  display:flex; flex-direction:column; gap:8px;
}
#as-overlay .as-mf-vorschlag .as-mf-vs-tasten{display:flex; gap:8px;}
#as-overlay .as-mf-vorschlag button{
  border:1px solid var(--line,#e2e8f0); background:#fff; border-radius:7px; padding:4px 10px;
  font:inherit; font-size:12px; cursor:pointer;
}
#as-overlay .as-mf-vorschlag button[data-act="memo-vorschlag-an"]{border-color:var(--brand,#206efb); color:var(--brand,#206efb);}
#as-overlay .as-mf-vorschlag.is-laedt{padding:0; background:none;}
#as-overlay .as-mf-vs-balken{
  display:block; height:3px; border-radius:2px; overflow:hidden;
  background:var(--line,#e2e8f0); position:relative;
}
#as-overlay .as-mf-vs-balken::after{
  content:""; position:absolute; inset:0 auto 0 0; width:40%; border-radius:2px;
  background:var(--brand,#206efb); animation:as-mf-lauf 1.1s cubic-bezier(.45,0,.55,1) infinite;
}
@keyframes as-mf-lauf{0%{left:-40%;}100%{left:100%;}}
#as-overlay .as-mf-schaerfen[disabled] i{animation:as-mf-puls 1.1s ease-in-out infinite;}
@keyframes as-mf-puls{0%,100%{opacity:.35;}50%{opacity:1;}}
#as-overlay .as-mf-feld input, #as-overlay .as-mf-feld textarea{
  width:100%; border:1px solid var(--line,#e2e8f0); border-radius:9px; padding:9px 11px;
  font:inherit; font-size:13px; line-height:1.55; background:#fff; color:inherit; resize:vertical;
  transition:border-color .15s ease, box-shadow .15s ease;
}
/* Nur ein Feld, das gegen seine Grenze laeuft, faellt auf. Alles andere bleibt
   ruhig: der Zielbereich steht im Hinweis, nicht dauerhaft unter dem Feld. */
#as-overlay .as-mf-feld:has(.lg-guide-row--warn) input,
#as-overlay .as-mf-feld:has(.lg-guide-row--warn) textarea{border-color:var(--danger,#dc2626);}
#as-overlay .as-mf-feld input:focus, #as-overlay .as-mf-feld textarea:focus{
  outline:none; border-color:var(--brand,#206efb); box-shadow:var(--shadow-focus,0 0 0 3px rgba(32,110,251,.15));
}
#as-overlay .as-mf-reihe{display:grid; grid-template-columns:1fr 1fr; gap:10px;}
#as-overlay .as-mf-block{display:flex; flex-direction:column; gap:12px;}
#as-overlay .as-mf-block > h5{
  margin:6px 0 0; font-size:11px; letter-spacing:.08em; text-transform:uppercase;
  color:var(--brand,#206efb);
}
/* Das Feld, in dem geschrieben wird, blinkt in der Vorschau kurz auf. Ohne das
   sucht man bei fünfzig Feldern jedes Mal, wohin der Text gelaufen ist. */
#as-overlay [data-livepreview] [data-field].as-mf-ziel{
  animation:as-mf-puls 1.1s cubic-bezier(.22,1,.36,1);
  border-radius:4px;
}
@keyframes as-mf-puls{
  0%{box-shadow:0 0 0 6px rgba(32,110,251,.28); background:rgba(32,110,251,.12);}
  100%{box-shadow:0 0 0 6px rgba(32,110,251,0); background:transparent;}
}
@media (prefers-reduced-motion:reduce){
  #as-overlay [data-livepreview] [data-field].as-mf-ziel{animation:none; background:rgba(32,110,251,.12);}
}

#as-overlay .as-pill{
  align-self:flex-start; display:inline-flex; align-items:center; justify-content:center;
  border:1px solid var(--line,#e2e8f0); background:#fff; color:var(--ink,#0f172a);
  border-radius:999px; padding:6px 12px; font-size:12px; font-weight:700;
}
#as-overlay .as-pill:hover{
  border-color:var(--brand,#206efb); background:var(--brand-light,#eff6ff); color:var(--brand,#206efb);
}
/* Die Pflichtmeldung stand ungestaltet als nackter Absatz in der Karte. Sie
   traegt jetzt die Warnfarbe der Marke und liegt als eigener Kasten unter dem
   Feld, das sie betrifft. */
#as-overlay .as-form-error{
  display:block; margin:2px 0 0; padding:10px 12px; border-radius:12px;
  border:1px solid #fecaca; background:#fef2f2; color:var(--danger,#dc2626);
  font-size:13px; line-height:1.45; font-weight:600;
}
#as-overlay .as-q--muted > label, #as-overlay .as-q--muted .as-hint{color:#94a3b8;}
#as-overlay .as-q--muted .as-hint{font-size:12px; line-height:1.45;}
#as-overlay .as-slots{display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:4px;}
#as-overlay .as-slot{
  border:1px dashed var(--line,#cbd5e1); border-radius:12px; padding:8px;
  background:#fff; text-align:left; cursor:pointer; display:flex; flex-direction:column; gap:6px;
}
#as-overlay .as-slot:hover{border-color:var(--brand,#206efb);}
#as-overlay .as-slot b{font-size:11px; letter-spacing:.06em; text-transform:uppercase; color:var(--muted,#475569);}
#as-overlay .as-slot small{font-size:11px; color:var(--muted,#64748b);}
#as-overlay .as-slot-frame{
  width:100%; aspect-ratio:46/28; border-radius:8px; overflow:hidden;
  background:#f1f5f9; display:grid; place-items:center; color:#94a3b8; font-size:18px;
}

#as-overlay .as-slot-frame img{width:100%; height:100%; object-fit:cover; display:block;}
#as-overlay .as-drafts{display:flex; flex-direction:column; gap:12px; min-height:0;}
#as-overlay .as-drafts-head{
  width:100%; display:flex; align-items:center; justify-content:space-between; gap:8px;
  background:transparent; border:0; padding:0; font-size:13px; font-weight:700; text-align:left;
}
#as-overlay .as-drafts-head i{color:var(--muted,#64748b);}
#as-overlay .as-draft-list{display:flex; flex-direction:column; gap:8px; margin-top:10px;}
#as-overlay .as-draft{
  width:100%; text-align:left; border:1px solid var(--line,#e2e8f0); border-radius:12px;
  background:#fff; padding:10px 12px; display:flex; flex-direction:column; gap:4px;
}
#as-overlay .as-draft:hover{border-color:var(--brand,#206efb);}
#as-overlay .as-draft{flex-direction:row; align-items:center; gap:10px;}
#as-overlay .as-draft-body{min-width:0; display:flex; flex-direction:column; gap:3px; text-align:left;}
#as-overlay .as-person{
  width:30px; height:30px; flex:none; border-radius:50%; object-fit:cover;
  background:var(--brand-light,#e8f0ff);
}
#as-overlay .as-person--initials{
  display:grid; place-items:center; color:var(--brand-dark,#165fd9);
  font-size:11px; font-weight:850;
}
#as-overlay .as-draft strong{font-size:13px;}
#as-overlay .as-draft span{font-size:12px; color:var(--muted,#64748b); line-height:1.4;}
#as-overlay .as-draft em{font-style:normal; font-size:11px; color:#64748b;}
#as-overlay .as-draft-body{flex:1;}
#as-overlay .as-draft-open{display:flex; flex-direction:column; gap:3px; border:0; background:none; padding:0; width:100%; text-align:left; cursor:pointer; color:var(--ink,#17243c); font:inherit;}
#as-overlay .as-draft-open:focus-visible{outline:2px solid var(--brand,#206efb); outline-offset:4px; border-radius:4px;}
#as-overlay .as-draft-meta{display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;}
#as-overlay .as-meta-pill{display:inline-flex; align-items:center; gap:5px; border:1px solid #dce6f5; border-radius:999px; background:#f3f7ff; padding:4px 8px; font:500 10px/1.3 var(--font,Inter,sans-serif); color:#405575; white-space:nowrap; font-variant-numeric:tabular-nums;}
#as-overlay .as-meta-pill i{color:var(--brand,#206efb); font-size:10px;}
#as-overlay .as-meta-pill--detail{cursor:pointer;}
#as-overlay .as-meta-pill--detail:hover,#as-overlay .as-meta-pill--detail:focus-visible{background:#e8f0ff; border-color:var(--brand,#206efb); outline:none;}
#as-overlay .as-meta-chevron{font-size:8px!important; opacity:.6;}
#as-overlay .as-usage-popover{position:fixed; inset:auto; margin:0; width:420px; max-width:calc(100vw - 24px); max-height:min(560px,75vh); overflow:auto; box-sizing:border-box; border:1px solid #dce6f5; border-radius:16px; padding:16px; background:#fff; color:#263954; box-shadow:0 16px 48px #132c5530; font:12px/1.5 Inter,sans-serif; text-align:left;}
#as-overlay .as-usage-heading{display:block; font-weight:750; color:#17243c; margin-bottom:10px;}
#as-overlay .as-usage-table{display:block;}
#as-overlay .as-usage-row{display:grid; grid-template-columns:minmax(0,1fr) auto; gap:14px; padding:9px 0; border-top:1px solid #edf1f7;}
#as-overlay .as-usage-row b{font-weight:650; color:#263954;}
#as-overlay .as-usage-row small{display:block; font-size:10px; color:#64748b; margin-top:2px;}
#as-overlay .as-usage-row > span:last-child{font-variant-numeric:tabular-nums; white-space:nowrap; font-weight:650; color:#206efb;}
#as-overlay .as-usage-total{display:flex; justify-content:space-between; padding-top:10px; border-top:1px solid #dce6f5; margin-top:5px; color:#17243c;}
#as-overlay .as-usage-note{display:block; color:#64748b; font-size:10px; margin-top:10px;}
#as-overlay .as-draft.is-error{border-color:#fecaca;}
#as-overlay .as-draft.is-run{border-color:#bfdbfe;}
#as-overlay .as-load-actions{margin-top:8px; display:flex; gap:10px; justify-content:center; flex-wrap:wrap;}
#as-overlay .as-load-actions .as-pill{
  min-width:148px; padding:10px 22px; font-size:13px; font-weight:700;
}
#as-overlay .as-load-actions .as-pill-danger:hover{
  border-color:#b42318; background:#fef3f2; color:#b42318;
}

/* Ladeanzeige: echte Abschnitte, gerundete Minuten, pulsierender Balken. */
#as-overlay .as-load{display:flex; flex-direction:column; align-items:center; justify-content:center;
  gap:14px; min-height:300px; text-align:center; padding:28px 24px; width:min(420px, 100%); margin:0 auto;}
#as-overlay .as-load-icon{color:var(--brand,#206efb); font-size:1.7rem; line-height:1;
  animation:as-pulse 1.4s ease-in-out infinite;}
@keyframes as-pulse{0%,100%{transform:scale(1); opacity:1;} 50%{transform:scale(1.12); opacity:.72;}}
#as-overlay .as-load-text{margin:0; font-size:1.05rem; font-weight:700; color:var(--ink,#0f172a);}
#as-overlay .as-load-eta{
  margin:2px 0 0; display:inline-flex; align-items:center; gap:7px;
  font-size:.78rem; font-weight:400; letter-spacing:.01em; color:#64748b;
}
#as-overlay .as-load-eta i{font-size:.72rem; color:#94a3b8;}
#as-overlay .as-load-bar{
  width:100%; height:10px; border-radius:99px; background:var(--line,#e2e8f0);
  overflow:hidden; position:relative;
}
#as-overlay .as-load-bar-fill{
  display:block; height:100%; border-radius:inherit; width:8%;
  background:linear-gradient(90deg,#1d4ed8,#206efb,#7dd3fc,#206efb);
  background-size:220% 100%;
  animation:as-bar-flow 1.6s linear infinite, as-bar-pulse 1.4s ease-in-out infinite;
  transition:width .45s cubic-bezier(.22,1,.36,1);
}
#as-overlay .as-load-bar::after{
  content:""; position:absolute; inset:0; pointer-events:none;
  background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);
  animation:as-bar-shimmer 1.5s ease-in-out infinite;
}
@keyframes as-bar-flow{from{background-position:200% 0;} to{background-position:0 0;}}
@keyframes as-bar-pulse{0%,100%{filter:brightness(1);} 50%{filter:brightness(1.35);}}
@keyframes as-bar-shimmer{from{transform:translateX(-100%);} to{transform:translateX(100%);}}
#as-overlay .as-load-log{
  margin:4px 0 0; padding:0; list-style:none; width:100%; text-align:left;
  font-size:.78rem; color:var(--muted,#475569); line-height:1.4;
}
#as-overlay .as-load-log li{display:flex; gap:8px; padding:3px 0; border-top:1px solid var(--line,#e2e8f0);}
#as-overlay .as-load-log li:first-child{border-top:0;}
#as-overlay .as-load-log b{flex:0 0 3.2em; font-weight:600; color:#64748b;}
#as-overlay .as-load-log span{min-width:0;}
#as-overlay .as-load-log li.is-live span{color:var(--ink,#0f172a); font-weight:600;}
#as-overlay .as-dots{display:inline-flex; align-items:center; gap:3px; margin-left:6px; vertical-align:middle;}
#as-overlay .as-dots i{
  display:block; width:4px; height:4px; border-radius:50%; background:#206efb; font-style:normal;
  animation:as-dot 1.2s ease-in-out infinite;
}
#as-overlay .as-dots i:nth-child(2){animation-delay:.15s;}
#as-overlay .as-dots i:nth-child(3){animation-delay:.3s;}
@keyframes as-dot{0%,80%,100%{opacity:.25; transform:translateY(0);} 40%{opacity:1; transform:translateY(-2px);}}
@media (prefers-reduced-motion: reduce){
  #as-overlay .as-dots i{animation:none; opacity:.6;}
  #as-overlay .as-load-icon, #as-overlay .as-load-bar-fill, #as-overlay .as-load-bar::after{animation:none; opacity:1;}
  #as-overlay .as-load-bar-fill{background:#206efb;}
  #as-overlay .as-step--open{animation:none;}
  #as-overlay .as-progress-bar span{transition:none;}
}

#as-overlay .as-skel{display:block; background:#eef2f7; border-radius:6px;}
#as-overlay .as-linkedin-avatar.as-skel{border-radius:50%;}
#as-overlay .as-oeffnet-bild{width:min(100%, 560px); aspect-ratio:1 / 1; background:#fff; border-radius:4px; box-shadow:0 1px 3px rgba(15,23,42,.06); display:flex; align-items:center; justify-content:center;}
#as-overlay .as-oeffnet-seite{width:min(100%, 794px); aspect-ratio:210 / 297; background:#fff; border-radius:8px; box-shadow:0 4px 14px rgba(15,23,42,.05); display:flex; align-items:center; justify-content:center;}
#as-overlay .as-linkedin-post--laedt .roots-loader, #as-overlay .as-oeffnet-seite .roots-loader{min-height:0; padding:0;}
#as-overlay .as-loader{display:flex; align-items:center; justify-content:center; min-height:280px;}
#as-overlay .as-loader::after{
  content:""; width:34px; height:34px; border-radius:50%;
  border:3px solid var(--brand-light,#eff6ff); border-top-color:var(--brand,#206efb);
  animation:as-spin .7s linear infinite;
}
@keyframes as-spin{to{transform:rotate(360deg);}}
#as-overlay .as-error{
  max-width:720px; border:1px solid var(--danger,#dc2626); border-radius:14px;
  padding:18px 20px; background:var(--bg,#fff); display:flex; flex-direction:column; gap:12px;
}
#as-overlay .as-error strong{font-size:14px; color:var(--danger,#dc2626);}
#as-overlay .as-error p{margin:0; font-size:13px; line-height:1.55; white-space:pre-wrap; word-break:break-word;}

#as-overlay .as-content:has(.as-work){overflow:hidden; display:flex; flex-direction:column; padding:24px 24px 32px;}
#as-overlay .as-work{display:grid; grid-template-columns:1fr 296px; gap:20px; align-items:stretch;
  flex:1; min-height:0; height:auto; position:relative;}
#as-overlay .as-work:not(:has(.as-inspector)){grid-template-columns:1fr;}
#as-overlay .as-stagearea{display:flex; flex-direction:column; align-items:center; justify-content:center;
  min-width:0; min-height:0; height:100%; overflow:hidden; position:relative;
  padding:12px 12px 20px; box-sizing:border-box;}
#as-overlay .as-frame{width:auto; max-width:100%; display:flex; flex-direction:column; gap:8px; align-items:center; position:relative;}
#as-overlay .as-frame.is-off{display:none !important;}
#as-overlay .as-scaler{position:relative; margin:0 auto; overflow:hidden; border-radius:14px;
  background:#fff; box-shadow:var(--shadow-lg,0 12px 40px rgba(15,23,42,.14));}
#as-overlay .as-scaler > .as-stage{position:absolute; top:0; left:0; transform-origin:top left; border-radius:14px;}
#as-overlay .as-scaler .li{border-radius:14px;}
#as-overlay .as-stagearea[data-readonly="true"] [data-field]{cursor:default; user-select:text;}

/* Fertiger LinkedIn-Entwurf: vertraute Feed-Hierarchie in der ROOTS-Anmutung.
   Die echte Asset-Buehne bleibt unveraendert und wird nur in den Post gesetzt. */
/* Platz fuer den Kartenschatten: mit 8 px Rand schnitt overflow den Schatten
   eckig ab, auf weissem Grund sah das wie ein grauer Kasten aus. */
#as-overlay .as-work--feed{display:flex; justify-content:center; overflow:auto; padding:4px 32px 40px; box-sizing:border-box;}
/* Kein grauer Kasten hinter dem Entwurf: die Flaeche um die Karte ist weiss. */
#as-overlay .as-main:has(.as-work--feed),#as-overlay .as-content:has(.as-work--feed){background:#fff;}
#as-overlay .as-linkedin-post{width:min(1180px,100%); height:100%; min-height:520px; display:grid;
  grid-template-columns:minmax(0,1fr) minmax(0,1fr); overflow:hidden; background:#fff;
  border:1px solid var(--line,#e2e8f0); border-radius:16px;
  box-shadow:0 4px 14px rgba(15,23,42,.05); color:#0f172a;}
#as-overlay .as-linkedin-head{display:flex; align-items:center; gap:11px; padding:14px 16px 10px;}
#as-overlay .as-linkedin-avatar{display:grid; place-items:center; flex:0 0 auto; width:46px; height:46px;
  padding:7px; overflow:hidden; border:1px solid #dbe7ff; border-radius:9px; background:#fff;}
#as-overlay .as-linkedin-avatar img{display:block; width:100%; height:100%; object-fit:contain;}
#as-overlay .as-linkedin-byline{display:flex; flex-direction:column; min-width:0; line-height:1.25;}
#as-overlay .as-linkedin-byline strong{font-size:14px; color:#0f172a;}
#as-overlay .as-linkedin-byline span,#as-overlay .as-linkedin-byline small{font-size:11px; color:#64748b;}
#as-overlay .as-linkedin-more{margin-left:auto; align-self:flex-start; border:0; background:transparent;
  color:#475569; font-size:18px; padding:5px 7px; pointer-events:none;}
#as-overlay .as-linkedin-caption{padding:2px 16px 12px;}
#as-overlay .as-linkedin-copy{margin:0; font-size:13px; line-height:1.48; white-space:pre-wrap; color:#1e293b;}
#as-overlay .as-linkedin-caption:empty{display:none;}
#as-overlay .as-stagearea--linkedin{min-width:0; min-height:260px; padding:16px; background:#f8fafc;
  display:flex; align-items:center; justify-content:center;}
#as-overlay .as-linkedin-col{min-width:0; min-height:0; display:grid; grid-template-rows:auto minmax(0,1fr) auto;
  border-right:1px solid #edf2f7; overflow:hidden;}
/* Eine Zeile, die so hoch ist wie der Beitrag: sonst waechst die Spalte mit
   langer Caption ueber den Rahmen und der Rest wird abgeschnitten. */
#as-overlay .as-linkedin-post{grid-template-rows:minmax(0,1fr);}
#as-overlay .as-linkedin-col .as-linkedin-caption{min-height:0; overflow-y:auto; overscroll-behavior:contain;}
#as-overlay .as-linkedin-avatar--person{padding:0; border-radius:50%; border:0;}
#as-overlay .as-linkedin-avatar--person img{object-fit:cover;}
#as-overlay .as-ki{position:absolute; inset:0; z-index:90; display:grid; background:#fff; border-radius:inherit; overflow:hidden; animation:asKiRein .22s ease both;}
#as-overlay .as-ki[hidden]{display:none;}
@keyframes asKiRein{from{opacity:0;} to{opacity:1;}}
@keyframes asKiKarte{from{opacity:0; transform:translateX(24px);} to{opacity:1; transform:none;}}
#as-overlay .as-ki-karte{width:100%; height:100%; background:#fff; border-radius:inherit; overflow:hidden; display:grid; grid-template-rows:auto minmax(0,1fr);}
#as-overlay .as-ki-karte.is-auf{animation:asKiKarte .32s cubic-bezier(.2,.8,.2,1) both;}
#as-overlay .as-ki-kopf{display:flex; align-items:center; gap:14px; padding:14px 18px; border-bottom:1px solid #edf2f7;}
#as-overlay .as-ki-kopf h3{margin:0; font-size:17px; display:flex; align-items:center; gap:10px;}
#as-overlay .as-ki-kopf h3 i{color:#206efb;}
#as-overlay .as-ki-zurueckseite{display:inline-flex; align-items:center; gap:8px; height:34px; padding:0 12px; border:0; border-radius:999px; background:#f1f5f9; color:#334155; font-size:13px; font-weight:600; transition:background .16s;}
#as-overlay .as-ki-zurueckseite:hover{background:#e2e8f0;}
#as-overlay .as-ki-seg{display:inline-flex; padding:3px; border-radius:999px; background:#f1f5f9; margin-left:8px;}
#as-overlay .as-ki-seg button{border:0; background:transparent; padding:7px 16px; border-radius:999px; font-weight:600;font-size:13px;line-height:1;font-family:inherit; color:#475569; cursor:pointer; transition:background .18s, color .18s, box-shadow .18s;}
#as-overlay .as-ki-seg button[aria-pressed="true"]{background:#fff; color:#0f172a; box-shadow:0 1px 4px rgba(15,23,42,.12);}
#as-overlay .as-ki-modell{margin-left:auto; position:relative;}
#as-overlay .as-ki-modell-knopf{height:36px; padding:0 12px 0 5px; border:1px solid var(--line,#e2e8f0); border-radius:999px; background:#fff; display:inline-flex; align-items:center; gap:8px;
  font-weight:650; font-size:12.5px; font-family:inherit; color:#0f172a; cursor:pointer; box-shadow:0 2px 7px rgba(15,23,42,.035); transition:border-color .16s, box-shadow .16s;}
#as-overlay .as-ki-modell-knopf:hover, #as-overlay .as-ki-modell.is-offen .as-ki-modell-knopf{border-color:color-mix(in srgb,#206efb 48%,#e2e8f0); box-shadow:0 0 0 3px rgba(32,110,251,.12);}
#as-overlay .as-ki-caret{font-size:10px; color:#64748b; transition:transform .18s;}
#as-overlay .as-ki-modell.is-offen .as-ki-caret{transform:rotate(180deg);}
#as-overlay .as-ki-mico{width:26px; height:26px; border-radius:8px; display:grid; place-items:center; background:#eff6ff; color:#206efb; font-size:12px; flex:0 0 auto;}
#as-overlay .as-ki-modell-menu{position:absolute; right:0; top:calc(100% + 6px); z-index:5; min-width:240px; padding:6px; border:1px solid var(--line,#e2e8f0); border-radius:14px; background:#fff;
  box-shadow:0 18px 46px rgba(15,23,42,.18); display:none; flex-direction:column; gap:2px; animation:asKiMenue .16s ease both;}
#as-overlay .as-ki-modell.is-offen .as-ki-modell-menu{display:flex;}
@keyframes asKiMenue{from{opacity:0; transform:translateY(-4px);} to{opacity:1; transform:none;}}
#as-overlay .as-ki-modell-menu button{display:flex; align-items:center; gap:10px; width:100%; padding:7px 9px; border:0; border-radius:10px; background:transparent; text-align:left;
  font-weight:600; font-size:13px; font-family:inherit; color:#0f172a; cursor:pointer;}
#as-overlay .as-ki-modell-menu button:hover{background:#f1f5f9;}
#as-overlay .as-ki-modell-menu button[aria-selected="true"]{background:#eff6ff; color:#165fd9;}
#as-overlay .as-ki-haken{margin-left:auto; font-size:11px; color:#206efb;}
#as-overlay .as-ki-zu{width:34px; height:34px; border:0; border-radius:50%; background:transparent; color:#64748b; cursor:pointer; font-size:16px;}
#as-overlay .as-ki-zu:hover{background:#f1f5f9; color:#0f172a;}
#as-overlay .as-ki-rumpf{display:grid; grid-template-columns:minmax(0,1.08fr) minmax(360px,.92fr); min-height:0;}
#as-overlay .as-ki-links{display:grid; grid-template-rows:minmax(0,1fr) auto; min-height:0; background:#f8fafc; border-right:1px solid #edf2f7;}
#as-overlay .as-ki-text{width:100%; height:100%; min-height:0; box-sizing:border-box; resize:none; border:0; outline:0; background:transparent; padding:28px 32px; font-weight:400;font-size:15.5px;line-height:1.65;font-family:inherit; color:#0f172a;}
#as-overlay .as-ki-bildbox{display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px; padding:28px; min-height:0; overflow:auto;}
#as-overlay .as-ki-bildbox img{max-width:min(100%,560px); max-height:58vh; border-radius:10px; box-shadow:0 10px 30px rgba(15,23,42,.12); transition:filter .3s, opacity .3s;}

#as-overlay .as-ki-bildbox .as-ki-laeuft{display:flex; align-items:center; gap:10px; font-weight:600;font-size:13px;line-height:1;font-family:inherit; color:#206efb;}
#as-overlay .as-ki-auftrag{max-width:560px; font-size:12.5px; line-height:1.5; color:#475569; white-space:pre-wrap; background:#fff; border-radius:12px; padding:12px 14px;}
#as-overlay .as-ki-leiste{display:flex; align-items:center; gap:10px; padding:12px 20px; border-top:1px solid #edf2f7; background:#fff;}
#as-overlay .as-ki-zaehler{font-size:12px; color:#64748b; font-variant-numeric:tabular-nums;}
#as-overlay .as-ki-zaehler.is-zuviel{color:#dc2626; font-weight:700;}
#as-overlay .as-ki-leiste .as-btn:first-of-type{margin-left:auto;}
#as-overlay .as-ki-chat{display:grid; grid-template-rows:minmax(0,1fr) auto; min-height:0;}
#as-overlay .as-ki-verlauf{overflow-y:auto; padding:22px 20px 8px; display:flex; flex-direction:column; gap:14px; scroll-behavior:smooth;}
#as-overlay .as-ki-msg{max-width:88%; animation:asKiMsg .28s cubic-bezier(.2,.8,.2,1) both;}
@keyframes asKiMsg{from{opacity:0; transform:translateY(8px);} to{opacity:1; transform:none;}}
#as-overlay .as-ki-msg--nutzer{align-self:flex-end; background:#206efb; color:#fff; border-radius:18px 18px 6px 18px; padding:10px 14px; font-size:14px; line-height:1.5; white-space:pre-wrap;}
#as-overlay .as-ki-msg--ki{align-self:flex-start; display:flex; gap:10px;}
#as-overlay .as-ki-ava{width:30px; height:30px; flex:0 0 auto; border-radius:50%; background:linear-gradient(135deg,#206efb,#7aa7ff); color:#fff; display:grid; place-items:center; font-size:13px;}
#as-overlay .as-ki-blase{background:#f1f5f9; border-radius:6px 18px 18px 18px; padding:10px 14px; font-size:14px; line-height:1.5; color:#0f172a; white-space:pre-wrap;}

#as-overlay .as-ki-ziel{display:inline-block; margin-bottom:4px; font-size:10.5px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#64748b;}
#as-overlay .as-ki-msg--nutzer .as-ki-ziel{color:rgba(255,255,255,.75);}
#as-overlay .as-ki-vorschlag{margin-top:10px; background:#fff; border-radius:12px; padding:12px; box-shadow:0 1px 3px rgba(15,23,42,.08);}
#as-overlay .as-ki-vorschlag pre{margin:0 0 10px; font:inherit; font-size:13px; line-height:1.55; white-space:pre-wrap; max-height:220px; overflow:auto; color:#1e293b;}
#as-overlay .as-ki-vorschlag .as-btn{font-size:12.5px;}
#as-overlay .as-ki-tag{display:inline-flex; align-items:center; gap:6px; font-size:11px; font-weight:700; padding:3px 9px; border-radius:999px; background:#eff6ff; color:#1e4fb8; margin-bottom:8px;}
#as-overlay .as-ki-tippt{display:flex; gap:5px; padding:14px 16px;}
#as-overlay .as-ki-tippt span{width:7px; height:7px; border-radius:50%; background:#94a3b8; animation:asKiPunkt 1.2s infinite ease-in-out;}
#as-overlay .as-ki-tippt span:nth-child(2){animation-delay:.15s;} #as-overlay .as-ki-tippt span:nth-child(3){animation-delay:.3s;}
@keyframes asKiPunkt{0%,80%,100%{transform:translateY(0); opacity:.4;} 40%{transform:translateY(-5px); opacity:1;}}
#as-overlay .as-ki-start{margin:auto 0 0; display:flex; flex-wrap:wrap; gap:8px; padding:4px 0 6px;}
#as-overlay .as-ki-chip{border:1px solid #dbe7ff; background:#fff; color:#1e4fb8; border-radius:999px; padding:8px 13px; font-weight:600;font-size:12.5px;line-height:1;font-family:inherit; cursor:pointer; transition:background .15s, transform .15s;}
#as-overlay .as-ki-chip:hover{background:#eff6ff; transform:translateY(-1px);}
#as-overlay .as-ki-eingabe{display:flex; align-items:flex-end; gap:10px; margin:8px 16px 16px; padding:8px 8px 8px 16px; border:1px solid #e2e8f0; border-radius:18px; background:#fff; box-shadow:0 4px 16px rgba(15,23,42,.06); transition:border-color .15s, box-shadow .15s;}
#as-overlay .as-ki-eingabe:focus-within{border-color:#93b8fd; box-shadow:0 0 0 3px rgba(32,110,251,.12);}
#as-overlay .as-ki-eingabe textarea{flex:1; border:0; outline:0; resize:none; font-weight:400;font-size:14.5px;line-height:1.5;font-family:inherit; max-height:160px; padding:6px 0; background:transparent; color:#0f172a;}
#as-overlay .as-ki-anhang{width:32px; height:32px; font-size:14px; flex:0 0 auto; border:0; border-radius:50%; background:transparent; color:#64748b; cursor:pointer; display:grid; place-items:center;}
#as-overlay .as-ki-anhang:hover{background:#f1f5f9; color:#206efb;}
#as-overlay .as-ki-stilref{display:flex; align-items:center; gap:8px; margin:8px 16px 0; padding:6px 8px; border-radius:12px; background:#f1f5f9; font-size:12.5px; color:#334155;}
#as-overlay .as-ki-stilref img{width:36px; height:36px; object-fit:cover; border-radius:6px;}
#as-overlay .as-ki-stilref span{flex:1;}
#as-overlay .as-ki-stilref button{border:0; background:transparent; color:#64748b; cursor:pointer; padding:4px 6px;}
#as-overlay .as-ki-senden{width:32px; height:32px; font-size:13px; flex:0 0 auto; border:0; border-radius:50%; background:#206efb; color:#fff; cursor:pointer; display:grid; place-items:center; transition:background .15s, transform .15s, opacity .15s;}
#as-overlay .as-ki-senden:hover{background:#165fd9; transform:scale(1.05);}
#as-overlay .as-ki-senden:disabled{opacity:.4; cursor:default; transform:none;}
@media (max-width:900px){#as-overlay .as-ki-rumpf{grid-template-columns:1fr; grid-template-rows:minmax(0,1fr) minmax(0,1fr);} #as-overlay .as-ki-links{border-right:0; border-bottom:1px solid #edf2f7;}}
@media (prefers-reduced-motion:reduce){#as-overlay .as-ki, #as-overlay .as-ki-karte, #as-overlay .as-ki-msg{animation:none;}}
#as-overlay .as-ki-perf{position:relative;}
#as-overlay .as-ki-perf + .as-ki-modell{margin-left:0;}
#as-overlay .as-ki-perf-knopf{height:36px; padding:0 12px 0 8px; border:1px solid var(--line,#e2e8f0); border-radius:999px; background:#fff; display:inline-flex; align-items:center; gap:8px;
  font-weight:650; font-size:12.5px; font-family:inherit; color:#475569; cursor:pointer; font-variant-numeric:tabular-nums; transition:border-color .16s, box-shadow .16s;}
#as-overlay .as-ki-perf-knopf:hover, #as-overlay .as-ki-perf.is-offen .as-ki-perf-knopf{border-color:color-mix(in srgb,#206efb 48%,#e2e8f0); box-shadow:0 0 0 3px rgba(32,110,251,.12);}
#as-overlay .as-ki-ring{width:20px; height:20px; border-radius:50%; background:conic-gradient(var(--ton) calc(var(--wert) * 1%), #e2e8f0 0); -webkit-mask:radial-gradient(circle 6px, transparent 98%, #000 100%); mask:radial-gradient(circle 6px, transparent 98%, #000 100%);}
#as-overlay .as-ki-perf-menu{position:absolute; right:0; top:calc(100% + 6px); z-index:6; width:300px; padding:14px; border:1px solid var(--line,#e2e8f0); border-radius:14px; background:#fff;
  box-shadow:0 18px 46px rgba(15,23,42,.18); display:none; flex-direction:column; gap:9px; animation:asKiMenue .16s ease both;}
#as-overlay .as-ki-perf.is-offen .as-ki-perf-menu{display:flex;}
#as-overlay .as-ki-perf-zeile{display:flex; justify-content:space-between; gap:12px; font-size:12.5px; color:#64748b;}
#as-overlay .as-ki-perf-zeile b{color:#0f172a; font-variant-numeric:tabular-nums;}
#as-overlay .as-ki-balken{height:6px; border-radius:99px; background:#eef2f7; overflow:hidden;}
#as-overlay .as-ki-balken span{display:block; height:100%; border-radius:inherit; transition:width .5s ease;}
#as-overlay .as-ki-perf-menu .as-btn{justify-content:center; margin-top:4px;}
#as-overlay .as-ki-einst{margin-top:10px; background:#fff; border-radius:12px; padding:12px; box-shadow:0 1px 3px rgba(15,23,42,.08);}
#as-overlay .as-ki-einst-text{max-height:260px; overflow:auto; font-size:12.5px; line-height:1.55; color:#1e293b;}
#as-overlay .as-ki-einst-text span{display:block; white-space:pre-wrap; animation:asKiZeile .4s ease both;}
@keyframes asKiZeile{from{opacity:0; transform:translateX(-6px); filter:blur(2px);} to{opacity:1; transform:none; filter:none;}}
#as-overlay .as-ki-karte-bilder{display:grid; grid-template-columns:repeat(4,1fr); gap:6px; margin:0 0 10px;}
#as-overlay .as-ki-cwahl{display:flex; flex-direction:column; gap:6px; margin:0 0 10px;}
#as-overlay .as-ki-cwahl-btn{display:flex; flex-direction:column; gap:3px; padding:9px 11px; border:1px solid var(--line, rgba(0,0,0,.12)); border-radius:10px; background:var(--surface-2, rgba(0,0,0,.03)); text-align:left; font:inherit; font-size:12px; color:inherit; cursor:pointer; opacity:0; animation:asKiZeile .45s ease forwards;}
#as-overlay .as-ki-cwahl-btn b{font-size:12.5px; color:#0f172a;}
#as-overlay .as-ki-cwahl-btn span{color:#475569; line-height:1.45;}
#as-overlay .as-ki-cwahl-btn small{color:#94a3b8;}
#as-overlay .as-ki-cwahl-btn:hover:not(:disabled){background:var(--surface-3, rgba(32,110,251,.08));}
#as-overlay .as-ki-cwahl-btn.is-gewaehlt{background:rgba(32,110,251,.12);}
#as-overlay .as-ki-cwahl-btn:disabled:not(.is-gewaehlt){opacity:.55; cursor:default;}
#as-overlay .as-ki-msg.is-alt .as-ki-cwahl-btn{opacity:1;}
#as-overlay .as-ki-wahl{display:grid; grid-template-columns:repeat(2,1fr); gap:8px; margin:0 0 10px;}
#as-overlay .as-ki-wahl-btn{display:flex; flex-direction:column; gap:4px; padding:6px; border:1px solid var(--line, rgba(0,0,0,.12)); border-radius:10px; background:var(--surface-2, rgba(0,0,0,.03)); text-align:left; font:inherit; font-size:12px; color:inherit; cursor:pointer;}
#as-overlay .as-ki-wahl-btn:hover:not(:disabled){background:var(--surface-3, rgba(32,110,251,.08));}
#as-overlay .as-ki-wahl-btn.is-gewaehlt{background:rgba(32,110,251,.12);}
#as-overlay .as-ki-wahl-btn:disabled:not(.is-gewaehlt){opacity:.45; cursor:default;}
#as-overlay .as-ki-wahl-btn img,#as-overlay .as-ki-wahl-leer{width:100%; aspect-ratio:1; object-fit:cover; border-radius:6px; background:rgba(0,0,0,.06);}
#as-overlay .as-ki-wahl-btn small{opacity:.65;}
#as-overlay .as-ki-wahl-btn span{display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;}
#as-overlay .as-ki-karte-bilder img{width:100%; aspect-ratio:1; object-fit:cover; border-radius:8px; animation:asKiBild .5s cubic-bezier(.2,.8,.2,1) both;}
@keyframes asKiBild{from{opacity:0; transform:scale(.9);} to{opacity:1; transform:none;}}
#as-overlay .as-ki-einst.is-alt span, #as-overlay .as-ki-einst.is-alt img{animation:none;}
#as-overlay .as-ki-msg.is-alt, #as-overlay .as-ki-msg.is-alt *:not(.as-ki-gedanke-titel){animation:none !important;}
#as-overlay .as-ki-wort{display:inline-block; animation:asKiWort .42s cubic-bezier(.2,.8,.2,1) both;}
@keyframes asKiWort{from{opacity:0; filter:blur(4px); transform:translateY(3px);} to{opacity:1; filter:none; transform:none;}}
#as-overlay .as-ki-feld{position:relative; min-height:0; display:grid;}
#as-overlay .as-ki-feld::after{content:""; position:absolute; inset:0; pointer-events:none; opacity:0; transition:opacity .3s;
  background:linear-gradient(110deg, transparent 30%, rgba(32,110,251,.07) 45%, rgba(122,167,255,.12) 50%, rgba(32,110,251,.07) 55%, transparent 70%); background-size:250% 100%;}
#as-overlay .as-ki-feld.is-denkt::after{opacity:1; animation:asKiWelle 1.6s linear infinite;}
@keyframes asKiWelle{from{background-position:120% 0;} to{background-position:-120% 0;}}
#as-overlay .as-ki-text--tippt{overflow:auto; white-space:pre-wrap;}
#as-overlay .as-ki-status{font-size:12px; color:#16a34a; margin-left:auto; animation:asKiRein .3s ease both;}
#as-overlay .as-ki-versionen{display:inline-flex; align-items:center; gap:4px; padding:3px; border-radius:999px; background:#f1f5f9; font-size:12px; color:#475569; font-variant-numeric:tabular-nums;}
#as-overlay .as-ki-oben{display:flex; justify-content:flex-start; padding:12px 20px 0;}
#as-overlay .as-ki-oben:empty{padding:0;}
#as-overlay .as-ki-versionen button{width:28px; height:28px; border:0; border-radius:50%; background:#fff; color:#206efb; cursor:pointer; box-shadow:0 1px 3px rgba(15,23,42,.1); transition:transform .15s, opacity .15s;}
#as-overlay .as-ki-versionen button:hover:not(:disabled){transform:scale(1.08);}
#as-overlay .as-ki-versionen button:disabled{opacity:.35; cursor:default; box-shadow:none;}
#as-overlay .as-ki-gedanke{margin-top:8px;}
#as-overlay .as-ki-gedanke summary{list-style:none; display:inline-flex; align-items:center; gap:7px; cursor:pointer; font-size:12px; font-weight:600; color:#64748b; padding:3px 0; user-select:none;}
#as-overlay .as-ki-gedanke summary::-webkit-details-marker{display:none;}
#as-overlay .as-ki-gedanke-ico{font-size:11px; color:#7aa7ff;}
#as-overlay .as-ki-gedanke.is-aktiv .as-ki-gedanke-titel{background:linear-gradient(90deg,#64748b 0%,#64748b 40%,#b6c8ea 50%,#64748b 60%,#64748b 100%); background-size:300% 100%;
  -webkit-background-clip:text; background-clip:text; color:transparent; animation:asKiSchrift 2.8s linear infinite;}
#as-overlay .as-ki-gedanke-titel{color:#64748b;}
@keyframes asKiSchrift{from{background-position:100% 0;} to{background-position:-100% 0;}}
#as-overlay .as-ki-gedanke-pfeil{font-size:9px; transition:transform .25s ease;}
#as-overlay .as-ki-gedanke[open] .as-ki-gedanke-pfeil{transform:rotate(90deg);}
#as-overlay .as-ki-gedanke-text{margin:6px 0 2px 4px; padding:2px 0 2px 12px; border-left:1px solid #dbe3ee; font-size:12.5px; line-height:1.55; color:#475569; white-space:pre-wrap; animation:asKiWort .35s ease both;}
#as-overlay .as-ki-aenderung{display:inline-flex; align-items:center; gap:7px; margin-top:8px; padding:5px 10px; border-radius:999px; background:#ecfdf5; color:#047857; font-size:12px; font-weight:600; animation:asKiWort .5s .3s both;}
#as-overlay .as-ki-seg{position:relative;}
#as-overlay .as-ki-seg-pille{position:absolute; top:3px; bottom:3px; left:3px; width:calc(50% - 3px); border-radius:999px; background:#fff; box-shadow:0 1px 4px rgba(15,23,42,.12);
  transform:translateX(calc(var(--pos) * 100%)); transition:transform .32s cubic-bezier(.2,.8,.2,1);}
#as-overlay .as-ki-seg button{position:relative; z-index:1; min-width:92px; display:inline-flex; align-items:center; justify-content:center; gap:6px;}
#as-overlay .as-ki-seg button[aria-pressed="true"]{background:transparent !important; box-shadow:none !important;}
#as-overlay .as-ki-punkt{width:6px; height:6px; border-radius:50%; background:#206efb; animation:asKiPuls 1.2s ease-in-out infinite;}
@keyframes asKiPuls{50%{opacity:.3; transform:scale(.7);}}
/* Denkt: weich pulsierend mit sich ausbreitendem Ring, ohne Drehen. */
#as-overlay .as-ki-ava--denkt{position:relative; animation:asKiAtmen 2.2s ease-in-out infinite;}
#as-overlay .as-ki-ava--denkt::before, #as-overlay .as-ki-ava--denkt::after{content:""; position:absolute; inset:0; border-radius:50%;
  background:rgba(32,110,251,.25); animation:asKiRing 2.2s cubic-bezier(.2,.6,.3,1) infinite; z-index:-1;}
#as-overlay .as-ki-ava--denkt::after{animation-delay:1.1s;}
@keyframes asKiAtmen{0%,100%{transform:scale(1); opacity:1;} 50%{transform:scale(1.03); opacity:.85;}}
@keyframes asKiRing{from{transform:scale(1); opacity:.28;} to{transform:scale(1.45); opacity:0;}}
@media (prefers-reduced-motion:reduce){#as-overlay .as-ki-ava--denkt, #as-overlay .as-ki-ava--denkt::before, #as-overlay .as-ki-ava--denkt::after{animation:none;}}
#as-overlay .as-ki-bildrahmen{position:relative; display:inline-block; border-radius:10px; overflow:hidden; line-height:0;}
#as-overlay .as-ki-bildrahmen img{max-width:min(100%,560px); max-height:58vh; border-radius:10px;}
#as-overlay .as-ki-kennmarke{position:absolute; left:3%; bottom:3%; height:22px; padding:0 10px; border-radius:11px; background:rgba(0,22,62,.72); color:#fff; font:700 11px 'Circular Std',-apple-system,'Helvetica Neue',Arial,sans-serif; display:flex; align-items:center; gap:4px; letter-spacing:.3px; line-height:1;}
#as-overlay .as-ki-kennmarke span{color:#8FB6FD;}
#as-overlay .as-ki-textfrage{margin-top:10px; padding:10px 12px; border-radius:10px; background:#f1f5f9; font-size:13px; line-height:1.45;}
#as-overlay .as-ki-textfrage ul{margin:6px 0 8px 18px; padding:0;}
#as-overlay .as-ki-textfrage-knoepfe{display:flex; gap:8px; flex-wrap:wrap;}
#as-overlay .as-ki-textfrage-knoepfe button{border:1px solid #cbd5e1; background:#fff; border-radius:8px; padding:6px 12px; font:inherit; font-size:13px; cursor:pointer;}
#as-overlay .as-ki-textfrage-knoepfe button[data-ki-text-ok]{background:#00163e; border-color:#00163e; color:#fff;}
#as-overlay .as-ki-bildrahmen img.is-neu{animation:asKiNeu .7s cubic-bezier(.2,.8,.2,1) both;}
@keyframes asKiNeu{from{opacity:0; transform:scale(.96); filter:blur(8px);} to{opacity:1; transform:none; filter:none;}}
#as-overlay .as-ki-schimmer{position:absolute; inset:0; background:linear-gradient(115deg, transparent 30%, rgba(255,255,255,.28) 45%, rgba(173,200,255,.32) 50%, rgba(255,255,255,.28) 55%, transparent 70%); background-size:300% 100%; animation:asKiWelle 3.6s cubic-bezier(.45,0,.55,1) infinite; mix-blend-mode:screen;}
#as-overlay .as-ki-bildbox.is-laeuft .as-ki-bildrahmen img{animation:asKiAtmenBild 3.6s ease-in-out infinite;}
@keyframes asKiAtmenBild{0%,100%{filter:blur(1px) saturate(.85); opacity:.78;} 50%{filter:blur(3px) saturate(.7); opacity:.62;}}
#as-overlay .as-ki-bildbox .as-ki-laeuft{position:absolute; left:0; right:0; bottom:16px; margin:0 auto; width:max-content; transform:none; white-space:nowrap; justify-content:center; line-height:1; background:#fff; padding:9px 14px; border-radius:999px; box-shadow:0 6px 20px rgba(15,23,42,.15);}
#as-overlay .as-ki-chip{animation:asKiWort .4s cubic-bezier(.2,.8,.2,1) both;}
#as-overlay .as-ki-chip--regel{display:inline-flex; align-items:center; gap:7px; border-color:#e2e8f0; color:#475569;}
#as-overlay .as-ki-regel{margin-top:10px; display:flex; flex-direction:column; gap:8px;}
#as-overlay .as-ki-regel-zeile{display:flex; gap:10px; align-items:flex-start; background:#fff; border-radius:12px; padding:10px 12px; box-shadow:0 1px 3px rgba(15,23,42,.08); animation:asKiWort .45s cubic-bezier(.2,.8,.2,1) both;}
#as-overlay .as-ki-regel-ico{width:26px; height:26px; flex:0 0 auto; border-radius:8px; display:grid; place-items:center; background:#eff6ff; color:#206efb; font-size:12px;}
#as-overlay .as-ki-regel-zeile b{display:block; font-size:12.5px; color:#0f172a;}
#as-overlay .as-ki-regel-zeile p{margin:2px 0 0; font-size:12.5px; line-height:1.5; color:#475569; white-space:normal;}
#as-overlay .as-ki-versionen{position:relative;}
#as-overlay .as-ki-vmenu-knopf{width:24px !important; font-size:10px; color:#64748b !important;}
#as-overlay .as-ki-vliste{position:absolute; left:0; top:calc(100% + 6px); z-index:7; width:340px; max-height:420px; overflow:auto; padding:6px; border:1px solid var(--line,#e2e8f0); border-radius:14px; background:#fff;
  box-shadow:0 18px 46px rgba(15,23,42,.18); display:none; flex-direction:column; gap:2px; animation:asKiMenue .16s ease both;}
#as-overlay .as-ki-versionen.is-offen .as-ki-vliste{display:flex;}
#as-overlay .as-ki-vliste-eintrag > button{display:flex; align-items:center; gap:10px; width:100% !important; height:auto !important; padding:8px 9px; border:0; border-radius:10px !important; background:transparent !important; box-shadow:none !important; text-align:left; cursor:pointer; color:#0f172a !important;}
#as-overlay .as-ki-vliste-eintrag > button:hover:not(:disabled){background:#f1f5f9 !important; transform:none !important;}
#as-overlay .as-ki-vliste-eintrag.is-aktiv > button{background:#eff6ff !important; opacity:1 !important; cursor:default;}
#as-overlay .as-ki-vliste-text{display:flex; flex-direction:column; min-width:0;}
#as-overlay .as-ki-vliste-text b{font-size:12.5px; font-weight:650;}
#as-overlay .as-ki-vliste-text small{font-size:11.5px; color:#64748b; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;}
#as-overlay .as-ki-vfrage{margin:4px 6px 8px; padding:10px; border-radius:10px; background:#f8fafc; font-size:12px; color:#334155; display:flex; flex-direction:column; gap:8px; animation:asKiWort .3s ease both;}
#as-overlay .as-ki-vfrage-knoepfe{display:flex; justify-content:flex-end; gap:6px;}
#as-overlay .as-ki-vfrage-knoepfe .as-btn{width:auto !important; height:auto !important; border-radius:999px !important; font-size:12px; padding:6px 12px;}
#as-overlay .as-ki-ava--fehler{background:#fee2e2; color:#dc2626;}
#as-overlay .as-ki-fehler{display:flex; flex-direction:column; align-items:flex-start; gap:10px;}
#as-overlay .as-ki-nochmal-knopf{display:inline-flex; align-items:center; gap:7px; border:0; border-radius:999px; background:#206efb; color:#fff; padding:7px 14px; font-weight:600; font-size:12.5px; font-family:inherit; cursor:pointer; transition:background .15s;}
#as-overlay .as-ki-nochmal-knopf:hover{background:#165fd9;}
#as-overlay .as-ki-nochmal-knopf:disabled{opacity:.5; cursor:default;}
#as-overlay .as-bstile{display:grid; grid-template-columns:repeat(auto-fill,minmax(130px,1fr)); gap:8px;}
#as-overlay .as-bstil{position:relative; display:flex; flex-direction:column; gap:6px; padding:6px; border:1.5px solid var(--line,#e2e8f0); border-radius:12px; background:#fff; cursor:pointer; font:inherit; font-size:12.5px; font-weight:600; color:var(--ink,#0f172a); text-align:left; transition:border-color .15s, opacity .15s;}
#as-overlay .as-bstil img{width:100%; aspect-ratio:1; object-fit:cover; border-radius:8px;}
#as-overlay .as-bstil span{padding:0 2px 2px;}
#as-overlay .as-bstil.is-aktiv{border-color:#206efb; box-shadow:0 0 0 3px rgba(32,110,251,.12);}
#as-overlay .as-bstil.is-gesperrt{opacity:.45; filter:grayscale(1);}
#as-overlay .as-bstil.is-gesperrt:hover{opacity:.7;}
#as-overlay .as-bstil > i{position:absolute; top:12px; right:12px; width:22px; height:22px; border-radius:50%; display:grid; place-items:center; background:#fff; font-size:11px; color:#64748b; box-shadow:0 1px 3px rgba(15,23,42,.15);}
#as-overlay .as-bstil > i.fa-circle-check{color:#206efb;}
#as-overlay .as-bstil-frage{margin-top:10px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; padding:10px 12px; border-radius:12px; background:#f8fafc; font-size:13px;}
#as-overlay .as-bstil-frage > span:last-child{display:flex; gap:6px;}
#as-overlay .as-opt--aus{cursor:default; color:#94a3b8; display:flex; flex-direction:column; align-items:flex-start; gap:6px;}
#as-overlay .as-opt-link{border:0; background:transparent; padding:0; color:#206efb; font:inherit; font-size:12px; font-weight:600; cursor:pointer; display:inline-flex; gap:6px; align-items:center;}
#as-overlay .as-split2-prev--li{display:flex; flex-direction:column; min-height:0;}
#as-overlay .as-linkedin-post--form{display:flex !important; flex-direction:column; height:auto; max-width:none; width:100%; margin:0; overflow:hidden;}
#as-overlay .as-linkedin-post--form .as-linkedin-col{display:flex; flex-direction:column; border-right:0; order:1;}
#as-overlay .as-linkedin-post--form > *{flex-shrink:0;}
#as-overlay .as-linkedin-post--form .as-linkedin-caption{max-height:none; overflow:visible;}
#as-overlay .as-linkedin-copy.is-kurz{display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden;}
#as-overlay .as-li-mehr{border:0; background:transparent; padding:2px 0 0; font:inherit; font-size:13px; font-weight:600; color:#64748b; cursor:pointer;}
#as-overlay .as-li-mehr:hover{color:#206efb; text-decoration:underline;}
#as-overlay .as-linkedin-post--form .as-linkedin-actions{order:3;}
#as-overlay .as-linkedin-post--form .as-stagearea{order:2; padding:0; background:transparent; min-height:0;}
#as-overlay .as-linkedin-post--form .as-form-stilbild{display:block; width:100%; max-width:none; height:auto; border-radius:0; box-shadow:none;}
#as-overlay .as-linkedin-post--form .as-stagearea{display:block;}
#as-overlay .as-split2-prev--li{overflow-y:auto;}
#as-overlay .as-form-stilbild{width:100%; max-width:560px; aspect-ratio:1; object-fit:cover; border-radius:4px; box-shadow:0 1px 3px rgba(15,23,42,.08);}
#as-overlay .as-free-wrap{margin-top:10px;}
#as-overlay .as-free-wrap .as-post{min-height:220px !important; max-height:none; resize:vertical !important;}
#as-overlay .as-hilfe{margin-top:8px;}
#as-overlay .as-hilfe-knopf{display:inline-flex; align-items:center; gap:8px; border:0; background:#f1f5f9; color:#475569; border-radius:999px; padding:7px 12px; font:inherit; font-size:12px; font-weight:600; cursor:pointer; animation:asKiWort .35s ease both; transition:background .15s;}
#as-overlay .as-hilfe-knopf:hover{background:#e8eef6;}
#as-overlay .as-hilfe-knopf.is-warn{background:#fff7ed; color:#9a3412;}
#as-overlay .as-hilfe-zahl{font-weight:700;}
#as-overlay .as-hilfe-pfeil{font-size:10px; transition:transform .25s ease;}
#as-overlay .as-hilfe-knopf[aria-expanded="true"] .as-hilfe-pfeil{transform:rotate(180deg);}
#as-overlay .as-hilfe-panel{display:grid; grid-template-rows:0fr; transition:grid-template-rows .3s ease, opacity .3s ease; opacity:0;}
#as-overlay .as-hilfe-panel > div{overflow:hidden;}
#as-overlay .as-hilfe-panel.is-offen{grid-template-rows:1fr; opacity:1; margin-top:8px;}
#as-overlay .as-ki-gzeile{display:block; opacity:0; animation:asKiZeile .7s cubic-bezier(.2,.8,.2,1) forwards;}
#as-overlay .as-ki-gedanke--fertig .as-ki-gzeile{opacity:1; animation:none;}
#as-overlay .as-ki-gzeile--jetzt{color:#206efb; font-weight:600;}
#as-overlay .as-ki-gzeile.is-da{opacity:1; animation:none;}
#as-overlay .as-ki-standhinweis{display:flex; align-items:center; gap:7px; margin:10px auto 2px; padding:6px 12px; border-radius:999px; background:#f1f5f9; color:#64748b; font-size:12px; width:fit-content;}
#as-overlay .as-ki-gedanke-kopf{display:inline-flex; align-items:center; gap:7px; font-size:12px; font-weight:600; padding:3px 0;}
#as-overlay .as-ki-gedanke.is-live .as-ki-gedanke-text:empty{display:none;}
#as-overlay .as-ki-gzeile + .as-ki-gzeile{margin-top:4px;}
#as-overlay .as-ki-gzeile--laeuft{opacity:1; animation:none; color:#64748b;}
#as-overlay .as-ki-gzeile--laeuft:empty{display:none;}
#as-overlay .as-ki-gzeile--laeuft::after{content:""; display:inline-block; width:6px; height:6px; margin-left:5px; border-radius:50%; background:#206efb; vertical-align:middle; animation:asKiPunkt 1.2s infinite ease-in-out;}
#as-overlay .as-ki-gedanke.is-aktiv .as-ki-gedanke-text{font-size:13px; line-height:1.6; color:#334155;}
#as-overlay .as-ki-gedanke--fertig{margin:0 0 8px;}
#as-overlay .as-ki-karte--manuell{width:min(860px,100%);}
#as-overlay .as-ki-knopf{color:#206efb;}
#as-overlay [data-ki-bild]{cursor:zoom-in;}
#as-overlay.as-fs-open [data-ki-bild]{cursor:zoom-out;}
#as-overlay .as-stagearea-wrap{position:relative; min-width:0; min-height:0; display:grid;}
#as-overlay .as-info-knopf{margin-left:auto; align-self:flex-start; width:26px; height:26px; border:0; border-radius:999px; background:transparent;
  color:#206efb; display:grid; place-items:center; font-size:16px; cursor:pointer; transition:transform .18s ease, background .18s ease;}
#as-overlay .as-info-knopf:hover, #as-overlay .as-info-knopf:focus-visible{transform:scale(1.15); background:#eff6ff; outline:none;}
#as-overlay .as-knopfgruppe{margin-left:auto; align-self:flex-start; display:inline-flex; gap:4px;}
#as-overlay .as-knopfgruppe .as-info-knopf{margin:0;}
#as-overlay .as-knopfgruppe--bild{position:absolute; top:12px; right:12px; z-index:3;}
#as-overlay .as-knopfgruppe--bild .as-info-knopf, #as-overlay .as-knopfgruppe--bild .as-info-knopf:hover{background:transparent; filter:drop-shadow(0 1px 2px rgba(255,255,255,.9));}
#as-overlay .as-linkedin-avatar--ini{display:grid; place-items:center; background:#206efb; color:#fff; font-weight:700; font-size:15px;}
#as-overlay .as-bildinfo-score{display:flex; align-items:baseline; gap:8px;}
#as-overlay .as-bildinfo-score b{font-size:28px; line-height:1; color:#0f172a;}
#as-overlay .as-bildinfo-score span{font-size:13px; color:#64748b;}
#as-overlay .as-bildinfo{position:absolute; top:0; right:0; bottom:0; z-index:60; width:min(400px,100%); display:flex; flex-direction:column; gap:16px;
  padding:20px; overflow:auto; background:#fff; border-left:1px solid var(--line,#e2e8f0); box-shadow:-12px 0 40px rgba(15,23,42,.16);}
#as-overlay .as-bildinfo[hidden]{display:none;}
#as-overlay .as-bildinfo-kopf{display:flex; align-items:center; justify-content:space-between; gap:12px;}
#as-overlay .as-bildinfo-kopf h3{margin:0; font-size:16px;}
#as-overlay .as-bildinfo-zu{border:0; background:none; font-size:18px; color:#64748b; cursor:pointer; padding:4px 8px;}
#as-overlay .as-bildinfo-bild{width:100%; border-radius:12px; display:block;}
#as-overlay .as-bildinfo-text span,#as-overlay .as-bildinfo-feld span{display:block; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.04em; color:#64748b; margin-bottom:4px;}
#as-overlay .as-bildinfo-text p{margin:0; padding:10px 12px; border-radius:10px; background:#f8fafc; font-size:13px; line-height:1.5; white-space:pre-wrap; color:#0f172a;}
#as-overlay .as-bildinfo-raster{display:grid; grid-template-columns:1fr 1fr; gap:10px;}
#as-overlay .as-bildinfo-feld{padding:10px 12px; border-radius:10px; background:#f8fafc;}
#as-overlay .as-bildinfo-feld b{font-size:13px; color:#0f172a; font-weight:600;}
#as-overlay .as-bildinfo-ki{grid-column:1 / -1; position:relative; padding-right:76px;}
#as-overlay .as-ki-kenn{position:absolute; right:12px; top:50%; transform:translateY(-50%); display:inline-flex; align-items:center; gap:5px; height:28px; padding:0 12px; border:0; border-radius:999px; background:rgba(0,22,62,.72); color:#fff; font:700 12px 'Circular Std',-apple-system,sans-serif; letter-spacing:.03em; cursor:pointer;}
#as-overlay .as-ki-kenn span{color:#8FB6FD;}
#as-overlay .as-ki-kenn.is-aus{background:#e2e8f0; color:#64748b; text-decoration:line-through;}
#as-overlay .as-ki-kenn.is-aus span{color:#94a3b8;}
#as-overlay .as-bildinfo-fuss{display:flex; flex-direction:column; gap:8px; margin-top:auto;}
#as-overlay .as-tone-pill{margin-left:auto; align-self:flex-start; display:inline-flex; align-items:center; gap:5px;
  padding:3px 9px; border-radius:999px; font-size:11px; font-weight:700; white-space:nowrap;}
#as-overlay .as-tone-pill.is-ok{background:#dcfce7; color:#166534;}
#as-overlay .as-tone-pill.is-off{background:#fee2e2; color:#991b1b; border:0; cursor:pointer; font-family:inherit;}
#as-overlay .as-tone-pill + .as-knopfgruppe{margin-left:6px;}
#as-overlay .as-bildinfo-befunde{margin:0; padding-left:1.1rem; font-size:12px; color:#991b1b;}
#as-overlay .as-bildinfo-hinweise{margin:0; padding-left:1.1rem; font-size:12px; color:#475569;}
@media (max-width:900px){
  #as-overlay .as-linkedin-post{grid-template-columns:minmax(0,1fr); grid-template-rows:minmax(0,1fr) auto;}
  #as-overlay .as-linkedin-col{border-right:0; border-bottom:1px solid #edf2f7; max-height:55vh;}
}
#as-overlay .as-linkedin-actions{display:grid; grid-template-columns:repeat(4,1fr); gap:2px; padding:7px 10px; background:#fff;}
#as-overlay .as-linkedin-action{display:flex; align-items:center; justify-content:center; gap:6px; min-height:34px;
  border-radius:7px; color:#475569; font-size:11px; font-weight:600;}
#as-overlay .as-linkedin-action i{font-size:13px; color:#64748b;}
#as-overlay .as-stage--memo{border-radius:14px; background:#fff !important;}
#as-overlay .as-stage--memo .em-page{border-radius:14px; overflow:hidden;}
#as-overlay .as-stage--memo .em-cover{border-radius:14px;}
#as-overlay .as-btn--owned{border-color:#bbf7d0; background:#f0fdf4; color:#15803d;}
#as-overlay .as-slidetools{
  width:100%; display:flex; align-items:center; gap:8px; flex-wrap:wrap;
  background:var(--bg,#fff); border:1px solid var(--line,#e2e8f0); border-radius:12px; padding:8px 10px;
}
#as-overlay .as-slidetools .as-num{font-size:12px; font-weight:700; color:var(--muted,#475569); margin-right:4px;}
#as-overlay .as-slidetools select{
  font:inherit; font-size:13px; padding:6px 10px; border-radius:9px;
  border:1px solid var(--line,#e2e8f0); background:var(--bg,#fff); color:inherit;
}
#as-overlay .as-stage--memo{width:210mm !important; height:297mm !important; background:#fff !important;}
#as-overlay .as-stage--memo .em-page.is-off{display:none !important;}

#as-overlay .as-inspector{
  position:sticky; top:0; display:flex; flex-direction:column; gap:16px;
  background:var(--bg,#fff); border:1px solid var(--line,#e2e8f0); border-radius:16px; padding:16px;
}
#as-overlay .as-group{display:flex; flex-direction:column; gap:9px;}
#as-overlay .as-group > span{font-size:11px; font-weight:700; letter-spacing:1.4px; text-transform:uppercase; color:var(--muted,#475569);}
#as-overlay .as-group .as-row{display:flex; gap:6px; flex-wrap:wrap;}
#as-overlay .as-seg{
  border:1px solid var(--line,#e2e8f0); background:var(--bg,#fff);
  border-radius:9px; padding:7px 12px; font-size:12.5px; font-weight:600;
}
#as-overlay .as-seg[aria-pressed="true"]{background:var(--brand,#206efb); border-color:var(--brand,#206efb); color:#fff;}
#as-overlay .as-inspector .as-btn{justify-content:center; width:100%;}
#as-overlay .as-savehint{font-size:12px; line-height:1.4; color:#b42318; min-height:1em; margin:0;}
#as-overlay .as-post-wrap{position:relative; display:flex; flex-direction:column; border:1px solid var(--line,#e2e8f0); border-radius:12px; background:var(--bg,#fff); overflow:hidden;}
#as-overlay .as-post-wrap:focus-within{border-color:#93b8fd; box-shadow:0 0 0 3px rgba(32,110,251,.1);}
#as-overlay .as-post-wrap .as-post{border:0 !important; border-radius:0 !important; min-height:150px !important; max-height:150px; resize:none !important; transition:max-height .35s ease, min-height .35s ease;}
#as-overlay .as-post-wrap.is-gross .as-post{min-height:56vh !important; max-height:none;}
#as-overlay .as-post-auf{display:flex; align-items:center; justify-content:center; gap:6px; width:100%; border:0; border-top:1px solid #edf2f7; background:#f8fafc; padding:6px; font-size:11.5px; font-weight:600; font-family:inherit; color:#64748b; cursor:pointer;}
#as-overlay .as-post-auf:hover{color:#206efb;}
#as-overlay .as-capfmt{display:flex; align-items:center; gap:2px; padding:5px 6px; border-bottom:1px solid #edf2f7; background:#fff;}
#as-overlay .as-capfmt span{width:1px; height:16px; background:#e2e8f0; margin:0 4px;}
#as-overlay .as-capfmt button{width:28px; height:28px; border:0; border-radius:7px; background:transparent; color:#475569; cursor:pointer; font-size:12px;}
#as-overlay .as-capfmt button:hover{background:#eff6ff; color:#206efb;}
#as-overlay .as-ki-feld .as-capfmt{position:sticky; top:0; z-index:2; padding:8px 24px; background:#f8fafc;}
#as-overlay .as-ki-feld{grid-template-rows:auto minmax(0,1fr);}
#as-overlay .as-post{
  width:100%; min-height:340px; resize:vertical; font:inherit; font-size:13.5px; line-height:1.6; padding-right:40px !important; transition:min-height .3s ease;
  border:1px solid var(--line,#e2e8f0); border-radius:12px; padding:10px 12px;
  background:var(--bg,#fff); color:inherit;
}

#as-overlay .as-fmt{
  position:absolute; z-index:30; display:none; gap:2px; align-items:center; flex-wrap:nowrap;
  background:#fff; border:1px solid var(--line,#e2e8f0); border-radius:12px;
  padding:5px; box-shadow:0 10px 28px rgba(15,23,42,.14);
  pointer-events:auto;
}
#as-overlay .as-fmt[data-open="1"]{display:flex;}
#as-overlay .as-fmt button{
  border:0; background:transparent; border-radius:8px; width:30px; height:30px;
  display:grid; place-items:center; font-size:13px;
}
#as-overlay .as-fmt button:hover{background:var(--surface,#f8fafc); color:var(--brand,#206efb);}
#as-overlay .as-fmt hr{width:1px; height:20px; border:0; background:var(--line,#e2e8f0); margin:0 3px;}
#as-overlay .as-swatch{width:16px; height:16px; border-radius:999px; border:1px solid rgba(15,23,42,.18); display:block;}

/* Bildplaetze: ein kleiner Stift oben rechts, immer sichtbar. Er oeffnet das
   Bildfenster. Die Groesse haelt er in jeder Zoomstufe (--as-inv). */
#as-overlay .as-img-ui{
  position:absolute; top:calc(10px * var(--as-inv, 1)); right:calc(10px * var(--as-inv, 1)); z-index:6;
  display:flex; pointer-events:auto;
}
/* Oben rechts steht auf dem Titelbild das ROOTS-Logo; dort sitzt der Stift unten. */
#as-overlay .as-stage--memo .em-cover-bg .as-img-ui{top:auto; bottom:calc(14px * var(--as-inv, 1)); right:calc(14px * var(--as-inv, 1));}
#as-overlay .as-stage--memo .em-cover-bg .as-img-edit{transform-origin:bottom right;}
#as-overlay .as-img-edit{
  width:30px; height:30px; border:0; border-radius:999px; padding:0; cursor:pointer;
  display:grid; place-items:center; font-size:12px; color:#0f172a;
  background:rgba(255,255,255,.92);
  -webkit-backdrop-filter:blur(12px) saturate(1.4); backdrop-filter:blur(12px) saturate(1.4);
  box-shadow:0 0 0 1px rgba(15,23,42,.08), 0 6px 16px rgba(15,23,42,.16);
  transform:scale(var(--as-inv, 1)); transform-origin:top right;
  transition:transform .22s cubic-bezier(.2,.8,.2,1), background .18s ease, color .18s ease, box-shadow .22s ease;
}
#as-overlay .as-img-edit:hover{transform:scale(calc(var(--as-inv, 1) * 1.12)); background:#206efb; color:#fff; box-shadow:0 10px 24px rgba(32,110,251,.34);}
#as-overlay .as-img-edit:hover i{animation:as-stift .5s cubic-bezier(.2,.8,.2,1);}
#as-overlay .as-img-edit:active{transform:scale(calc(var(--as-inv, 1) * .92));}
#as-overlay .as-img-edit:focus-visible{outline:2px solid #206efb; outline-offset:2px;}
@keyframes as-stift{0%{transform:rotate(0);} 30%{transform:rotate(-18deg) translateY(-1px);} 65%{transform:rotate(9deg);} 100%{transform:rotate(0);}}
#as-overlay .as-stagearea:not(.is-frei) [data-imgslot]:has(.as-img-ui.is-empty){cursor:pointer;}
#as-overlay .as-stagearea:not(.is-frei) .as-picslot--tpl:has(.as-img-ui.is-empty):hover{background:#e3edff;}
@media (prefers-reduced-motion:reduce){
  #as-overlay .as-img-edit{transition:none;}
  #as-overlay .as-img-edit:hover i{animation:none;}
}

#as-overlay .as-hint{font-size:12px; line-height:1.5; color:var(--muted,#475569); margin:0;}
#as-overlay [data-memofeld].is-missing{border-color:#dc2626 !important; box-shadow:0 0 0 3px #fee2e2 !important;}
#as-overlay .as-luecken{margin:10px 0 12px; padding:12px 14px; border-radius:12px; background:#fef2f2; color:#7f1d1d; font-size:12.5px; line-height:1.5;}
#as-overlay .as-luecken p{margin:0 0 6px;}
#as-overlay .as-luecken ul{margin:0 0 6px; padding-left:18px;}
#as-overlay .as-luecken-info{color:#991b1b;}
#as-overlay .as-luecken-aktionen{display:flex; gap:8px; justify-content:flex-end; margin-top:8px;}
#as-overlay .as-luecken .as-pill-primary{background:#206efb; border-color:#206efb; color:#fff;}
#as-overlay .as-q > .as-hint{margin-top:-2px;}
#as-overlay .as-wip{
  margin:4px 0 12px; padding:14px 16px; border-radius:12px;
  background:#fff7ed; border:1px solid #fdba74; color:#9a3412;
  font-size:13px; line-height:1.5;
}
#as-overlay .as-wip strong{display:block; margin-bottom:4px; font-size:13px;}
#as-overlay .as-wip p{margin:0;}
#as-overlay .as-file{display:none;}

#as-overlay .as-crop{
  position:absolute; inset:0; z-index:80;
  background:rgba(15,23,42,.5); display:grid; place-items:center; padding:24px;
}
#as-overlay .as-crop[hidden]{display:none;}
#as-overlay .as-crop-card{
  width:min(640px,100%); background:#fff; border-radius:20px; padding:22px 22px 18px;
  box-shadow:0 28px 70px rgba(15,23,42,.32); display:flex; flex-direction:column; gap:14px;
}
#as-overlay .as-crop-card h3{margin:0; font-size:18px;}
#as-overlay .as-crop-drop{
  display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px;
  min-height:188px; border:1.5px dashed #cbd5e1; border-radius:16px;
  background:#f8fafc; color:#475569; text-align:center; padding:22px 16px;
}
#as-overlay .as-crop-drop.is-over{border-color:#206efb; background:#eff6ff;}
#as-overlay .as-crop-drop i{font-size:28px; color:#64748b;}
#as-overlay .as-crop-drop b{font-size:14px; color:#0f172a;}
#as-overlay .as-crop-drop span{font-size:12px; color:#94a3b8;}
#as-overlay .as-crop-drop[hidden],
#as-overlay .as-crop-editor[hidden]{display:none;}
#as-overlay .as-crop-editor{display:flex; flex-direction:column; gap:12px;}
#as-overlay .as-crop-modes{display:flex; flex-wrap:wrap; gap:6px;}
#as-overlay .as-crop-modes button{
  border:1px solid #e2e8f0; background:#fff; color:#334155;
  border-radius:999px; padding:6px 12px; font-size:12px; font-weight:600;
}
#as-overlay .as-crop-modes button.is-on{border-color:#206efb; background:#eff6ff; color:#165fd9;}
#as-overlay .as-crop-frame{
  width:100%; overflow:hidden; border-radius:12px; border:1px solid #e2e8f0;
  background:#0f172a; position:relative; cursor:grab; touch-action:none;
}
#as-overlay .as-crop-frame:active{cursor:grabbing;}
#as-overlay .as-crop-img{
  position:absolute; left:50%; top:50%; max-width:none;
  transform-origin:center center; pointer-events:none; user-select:none;
}
#as-overlay .as-crop-actions{display:flex; justify-content:flex-end; gap:8px;}
#as-overlay .as-own-card{width:min(460px,100%);}
#as-overlay .as-own-card p{margin:0; font-size:13px; line-height:1.55; color:#64748b;}
#as-overlay .as-own-actions{display:flex; justify-content:flex-end; gap:8px; flex-wrap:wrap;}
#as-overlay .as-send-card{width:min(440px,100%);}
#as-overlay .as-send-form{display:grid; gap:12px;}
#as-overlay .as-send-form label{display:grid; gap:5px; font-size:12px; font-weight:600; color:#334155;}
#as-overlay .as-send-form input,
#as-overlay .as-send-form select{
  font:inherit; font-size:13px; font-weight:400; color:#0f172a; background:#fff;
  border:1px solid #e2e8f0; border-radius:10px; padding:9px 11px; width:100%; box-sizing:border-box;
}
#as-overlay .as-send-form input:focus,
#as-overlay .as-send-form select:focus{outline:none; border-color:#206efb; box-shadow:0 0 0 3px rgba(32,110,251,.12);}
#as-overlay .as-send-form [hidden]{display:none;}
#as-overlay .as-send-feld{display:grid; gap:5px; font-size:12px; font-weight:600; color:#334155;}
#as-overlay .as-send-form .as-ddhead{padding:9px 11px; border-radius:10px; font-size:13px; font-weight:500; text-align:left;}
#as-overlay .as-send-form .as-ddhead > span{display:flex; align-items:center; gap:8px; min-width:0;}
#as-overlay .as-send-form .as-ddlist{max-height:260px;}
#as-overlay .as-send-ava{width:24px; height:24px; flex:none; border-radius:50%; object-fit:cover; background:#eff6ff;
  display:inline-grid; place-items:center; color:#165fd9; font-size:10px; font-weight:700;}
#as-overlay .as-kal{padding:10px; max-height:none;}
#as-overlay .as-kal-kopf{display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; font-size:13px; font-weight:700; color:#0f172a;}
#as-overlay .as-kal-kopf button{width:28px; height:28px; border:0; border-radius:8px; background:transparent; color:#475569;}
#as-overlay .as-kal-kopf button:hover{background:#f1f5f9;}
#as-overlay .as-kal-raster{display:grid; grid-template-columns:repeat(7,1fr); gap:2px; text-align:center;}
#as-overlay .as-kal-raster small{padding:4px 0; font-size:10px; font-weight:700; color:#94a3b8;}
#as-overlay .as-kal-raster button{height:32px; border:0; border-radius:8px; background:transparent; font-size:12px; font-weight:500; color:#0f172a;}
#as-overlay .as-kal-raster button:hover:not(:disabled){background:#f1f5f9;}
#as-overlay .as-kal-raster button.is-heute{color:#206efb; font-weight:700;}
#as-overlay .as-kal-raster button.is-active{background:#206efb; color:#fff;}
#as-overlay .as-kal-raster button:disabled{color:#cbd5e1;}
#as-overlay .as-send-fehler{margin:0; font-size:12px; color:#b91c1c; min-height:1em;}
#as-overlay .as-send-actions{display:flex; align-items:center; gap:8px;}
#as-overlay .as-send-actions .as-send-weg{margin-right:auto;}
#as-overlay .as-crop-zoom{display:flex; align-items:center; gap:12px; font-size:13px; color:#475569;}
#as-overlay .as-crop-zoom input{flex:1; accent-color:#206efb;}

@media (max-width:1180px){
  #as-overlay{grid-template-columns:1fr;}
  #as-overlay .as-rail{flex-direction:row; align-items:center; border-right:0; border-bottom:1px solid var(--line,#e2e8f0); overflow-x:auto; height:auto;}
  #as-overlay .as-rail .as-railtitle{display:none;}
  #as-overlay .as-steps{flex-direction:row;}
  #as-overlay .as-rail-tab{margin-top:0; margin-left:auto; width:auto;}
  #as-overlay .as-work{grid-template-columns:1fr;}
  #as-overlay .as-inspector{position:static;}
}
`;

/* ─────────────────────────  Hilfsmittel  ───────────────────────── */

const DEFAULT_ESCAPE = (value) => String(value ?? "")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

function attr(value) {
  return DEFAULT_ESCAPE(value).replace(/'/g, "&#39;");
}

function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function isCmoHundredDaysSignal(source = {}) {
  const id = String(source.signal_id || "").trim().toLowerCase();
  if (id === "cmo_wechsel") return true;
  const topics = toArray(source.topics).map((teil) => String(teil || "").trim().toLowerCase());
  if (topics.includes("cmo_wechsel")) return true;
  const offering = String(source.matched_offering || source.roots_offering || "");
  return /100[\s-]*tage.{0,80}cmo|cmo.{0,80}100[\s-]*tage|erste[n]?\s+100[\s-]*tage/i.test(offering);
}

function companyFrom(source) {
  return String(
    source?.primary_company
    || source?.company
    || (toArray(source?.tier1_companies)[0] || ""),
  ).trim();
}

/** Platzhalter-Titel der Fragebogen-Vorschau. Kein Modellaufruf. */
export const PREVIEW_MEMO_TITLE = "Vom Sortimentslabel zur eigenständigen Marke";

/** Der Firmenname für die Vorschau, leer wenn keiner genannt werden soll. */
/**
 * Ein Fehler der Leitung, nicht der Anwendung. Safari nennt ihn „Load failed",
 * Chrome „Failed to fetch", Firefox „NetworkError". callApi setzt zusaetzlich
 * die Marke netz, weil der Wortlaut je nach Browser ein anderer ist.
 */
export function istNetzFehler(fehler) {
  if (fehler && fehler.netz === true) return true;
  const text = String(fehler?.message || fehler || "");
  return /load failed|failed to fetch|networkerror|network error|verbindung zum server/i.test(text);
}

export function previewMemoFirma(answers = {}, erkannt = "") {
  if (String(answers.company_named || "") === "no") return "";
  const custom = String(answers.company_mode || "") === "custom";
  return String((custom ? answers.company_text : erkannt) || "").trim();
}

export function previewMemoTitle(answers = {}, erkannt = "") {
  const firma = previewMemoFirma(answers, erkannt);
  if (!firma) return PREVIEW_MEMO_TITLE;
  // Nicht „Wie …“: der Untertitel faengt schon so an, und zwei gleiche
  // Satzanfaenge uebereinander lesen sich wie eine Vorlage. Ein langer Name
  // sprengt die zwei Zeilen, die der Titel in 44 px hat: dann ohne Namen.
  const mitFirma = `${firma}: vom Label zur eigenständigen Marke`;
  return mitFirma.length <= memoFeld("title").zeichen ? mitFirma : PREVIEW_MEMO_TITLE;
}

/**
 * Die Texte der Vorschau. Sie stehen im fertigen Layout, bevor eine Zeile
 * geschrieben ist, und sind deshalb am Referenzmemo gebaut: Aussage im Titel,
 * Absätze, die die Seite tragen, Kennzahlen mit Bezug und Quellenzeile.
 *
 * Kein Feld erklärt sich selbst. „Beispielwert: Marktbewegung aus dem Artikel“
 * stand in vier Kästen nebeneinander und sagte nichts über den Fall. Dass hier
 * nichts belegt ist, steht an der einen Stelle, an der es hingehört: in der
 * Quellenzeile unter der Zahl.
 */
export function previewMemoFelder(answers = {}, erkannt = "") {
  const firma = previewMemoFirma(answers, erkannt);
  const vonFirma = firma ? `von ${firma}` : "des Unternehmens";
  const dieFirma = firma || "das Unternehmen";
  const quelle = "Platzhalter, Quelle 2026";
  // Der Firmenname steht mitten im Satz. Ist er lang, reisst er die
  // Zeichengrenze des Feldes, und die Vorschau zeigte, was keiner tippen kann.
  const kuerzt = (mitNamen, ohneNamen, key) => (mitNamen.length <= memoFeld(key).zeichen ? mitNamen : ohneNamen);
  return {
    title: previewMemoTitle(answers, erkannt),
    standfirst: kuerzt(`Wie die Eigenmarken ${vonFirma} ihr Wachstumspotenzial entfalten.`, `Wie die Eigenmarken des Unternehmens ihr Wachstumspotenzial entfalten.`, "standfirst"),
    summary_0: "Wachsende Eigenmarkenanteile treffen auf steigende Ansprüche der Kundschaft",
    summary_1: "Erfolgreiche Eigenmarken werden wie eigenständige Marken geführt",
    summary_2: "Eigenmarken mit klarem Profil und eigener Markenwelt weiterentwickeln",
    market_title: "Eigenmarken erreichen die nächste Entwicklungsstufe",
    market_p1: `Mit steigenden Kundenerwartungen wachsen die Anforderungen an Qualität, Innovation und Markenführung. Kundinnen und Kunden entscheiden sich heute bewusst für die Eigenmarke und nehmen sie als eigene Marke wahr. Für ${dieFirma} trifft diese Entwicklung auf eine starke Ausgangslage im Sortiment.`,
    market_lead2: "Was bislang fehlt, ist eine Markenarchitektur, in der einzelne Marken ihre Kategorie sichtbar besetzen und über den Preis hinaus ein eigenständiges Profil entwickeln.",
    kpis: [
      { value: "42 %", label: "Anteil der Eigenmarken am Umsatz im deutschen Handel", source: quelle },
      { value: "81 %", label: "halten die Qualität von Eigenmarken für gleichwertig zu Herstellermarken", source: quelle },
      { value: "76 %", label: "greifen zur Eigenmarke, wenn sie dem Händler vertrauen", source: quelle },
      { value: "8,9 Mrd. €", label: `Umsatz ${vonFirma} im vergangenen Geschäftsjahr`, source: quelle },
    ],
    insight_title: `Die Eigenmarken ${vonFirma} laufen heute über Preis und Sortiment.`,
    market_p2: "Ein Blick auf die Fläche zeigt die heutige Logik: Das Sortiment ist nach Zielgruppen und Preislagen sauber strukturiert, der Auftritt der Marken folgt dieser Struktur nicht. Am Regal stehen sie neben etablierten Herstellermarken und unterscheiden sich über Sortiment und Preis. Ein eigenständiges Markenprofil ist bisher nicht angelegt.",
    benchmark_title: "Drei Handelsmarken führen ihre Eigenmarken mit eigenem Design, Botschaftern und eigenen Kanälen",
    benchmarks: [
      {
        name: "Benchmark 1",
        title: "Ankermarke je Themenwelt aufgebaut",
        text: "Hat das Non-Food-Sortiment in Themenwelten geordnet und je Welt eine Ankermarke gesetzt. Die Marke tritt im eigenen Farbcode ohne Händlerlogo auf, führt einen eigenen Claim und seit zwei Jahren ein Gesicht in der Kommunikation.",
        tag: "Ein einheitliches Markenbild und ein Gesicht geben der Eigenmarke Charakter.",
      },
      {
        name: "Benchmark 2",
        title: "Marke über eigene Kanäle aufgebaut",
        text: "Baut die Marke selbst auf: eigener Social-Kanal mit eigener Community, Kooperationen mit Creatorinnen und ein Innovationstempo, wie es sonst Herstellermarken vorlegen. Der Regalplatz ist einer von mehreren Kontaktpunkten.",
        tag: "Eigene Kanäle schaffen eine Bindung, die der Regalplatz nicht leistet.",
      },
      {
        name: "Benchmark 3",
        title: "Siebzig Labels zu neun Marken",
        text: "Hat über siebzig Sortimentslabels zu neun Kategoriemarken zusammengeführt und die stärksten mit eigenen Stores und eigenem Sponsoring ausgestattet. Die Marke ist seitdem auch außerhalb der Verkaufsfläche sichtbar.",
        tag: "Sichtbarkeit außerhalb der Fläche macht aus dem Label eine Marke.",
      },
    ],
    quote_text: "Wer eine Eigenmarke zur eigenständigen Marke ausbaut, gewinnt ein klares Profil, erschließt neue Zielgruppen und bindet bestehende enger an das Sortiment.",
    potentials_title: `Drei strategische Hebel für die Eigenmarken ${vonFirma}`,
    potentials_lead: "Die Analyse zeigt: Die Ausgangslage im Sortiment ist stark, die Marken sind eingeführt und im Markt bekannt. Das zusätzliche Potenzial liegt darin, ausgewählte Eigenmarken über ihre heutige funktionale Rolle hinaus zu eigenständigen Marken zu entwickeln.",
    potentials_lead2: "Drei strategische Hebel setzen hier an: Positionierung, Reichweite und Markenerlebnis.",
    potentials: [
      {
        title: "Positionierung und Markenarchitektur schärfen",
        potential: "Zielgruppen und Preissegmente entlang der Kundenbedürfnisse klar voneinander abgrenzen, um Überschneidungen zwischen den Eigenmarken zu reduzieren. Für die Kernmarken eigenständige Leistungsversprechen definieren, die über den Preis hinaus Orientierung schaffen.",
      },
      {
        title: "Kanäle und Touchpoints gezielt aufbauen",
        potential: "Für die Kernmarken eigene Markenwelten über skalierbare digitale Kanäle, zielgruppenrelevanten Content und strategische Kooperationen aufbauen. So entstehen Kontaktpunkte jenseits der Fläche und eine Bindung, die über den POS hinaus trägt.",
      },
      {
        title: "Marke am POS und im Produkt erlebbar machen",
        potential: "Eigenmarken auf der Ladenfläche visuell klar differenzieren und ihre Markenwerte konsequent bis ins Produkt übersetzen. Vom Karton mit Markenstory bis zum Auspacken machen konsistente Designcodes die Marke an jedem Touchpoint erlebbar.",
      },
    ],
    cta: "Wollen Sie die Potenziale Ihrer Eigenmarken gemeinsam durchgehen?",
    about_fit: "ROOTS entwickelt KI-optimierte Markenstrategien und Marketing Operations für mehr Wirksamkeit, Effizienz und Speed im Marketing, mit Managementerfahrung bis CMO-Ebene im Handel.",
    about_fit2: "Eigenmarkenstrategie als Teil der Markenpositionierung gehört zu unseren Kernkompetenzen: Wir haben zahlreiche führende Handelsmarken im Food und Non-Food mitgeprägt.",
    sources: ["Herausgeber, Presseinformationen (2022 bis 2026); Fachzeitschrift, Interview; Herausgeber, Geschäftsbericht (2025)"],
  };
}

function themeKicker(source = {}) {
  for (const topic of toArray(source.topics)) {
    if (TOPIC_KICKERS[topic]) return TOPIC_KICKERS[topic];
  }
  if (TOPIC_KICKERS[source.signal_id]) return TOPIC_KICKERS[source.signal_id];
  if (TOPIC_KICKERS[source.territory]) return TOPIC_KICKERS[source.territory];
  const label = String(source.signal_label || "").trim();
  if (label) return label.replace(/[_-]+/g, " ").toUpperCase().slice(0, 26);
  return "INSIGHT";
}

function cropSpecFor(key) {
  const name = String(key || "");
  if (name === "cover") return { w: 1100, h: 933, mm: { w: 210, h: 178.2 }, label: "Titelmotiv" };
  if (name === "insight") return { w: 630, h: 982, mm: { w: 105, h: 163.6 }, label: "Marktbild" };
  if (name.endsWith("_portrait")) return { w: 180, h: 180, mm: { w: 14, h: 14 }, label: "Porträt" };
  if (name.startsWith("benchmarks.")) {
    return { ...MEMO_SHOT_PIXELS.benchmark, mm: MEMO_SHOT_ASPECT.benchmark, label: "Benchmark" };
  }
  if (name.startsWith("potentials.")) {
    return { ...MEMO_SHOT_PIXELS.potential, mm: MEMO_SHOT_ASPECT.potential, label: "Potenzial" };
  }
  return { ...LINKEDIN_SHOT_PIXELS, mm: { w: 1080, h: 1350 }, label: "Folie" };
}

/** Sucht den Ausschnitt mit der höchsten Helligkeitsstreuung, also Kanten und Motiv. */
function smartCropPan(img, outW, outH) {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) return { panX: 0.5, panY: 0.5 };
  const tw = 64;
  const th = Math.max(8, Math.round(64 * srcH / srcW));
  const canvas = document.createElement("canvas");
  canvas.width = tw;
  canvas.height = th;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { panX: 0.5, panY: 0.5 };
  ctx.drawImage(img, 0, 0, tw, th);
  let data;
  try { data = ctx.getImageData(0, 0, tw, th).data; } catch (_) {
    return { panX: 0.5, panY: 0.5 };
  }
  const target = outW / outH;
  const imgRatio = srcW / srcH;
  let cw;
  let ch;
  if (imgRatio > target) {
    ch = th;
    cw = Math.max(1, th * target);
  } else {
    cw = tw;
    ch = Math.max(1, tw / target);
  }
  const maxX = Math.max(0, tw - cw);
  const maxY = Math.max(0, th - ch);
  const stepX = Math.max(1, Math.round(Math.max(1, maxX) / 8));
  const stepY = Math.max(1, Math.round(Math.max(1, maxY) / 8));
  let best = { score: -1, panX: 0.5, panY: 0.5 };
  const lumAt = (x, y) => {
    const i = (y * tw + x) * 4;
    return 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  };
  for (let y0 = 0; y0 <= maxY; y0 += stepY) {
    for (let x0 = 0; x0 <= maxX; x0 += stepX) {
      let sum = 0;
      let sum2 = 0;
      let n = 0;
      const yEnd = Math.min(th, y0 + ch);
      const xEnd = Math.min(tw, x0 + cw);
      for (let y = y0; y < yEnd; y += 2) {
        for (let x = x0; x < xEnd; x += 2) {
          const L = lumAt(x, y);
          sum += L;
          sum2 += L * L;
          n += 1;
        }
      }
      const mean = sum / Math.max(1, n);
      const score = sum2 / Math.max(1, n) - mean * mean;
      if (score > best.score) {
        best = {
          score,
          panX: maxX ? x0 / maxX : 0.5,
          panY: maxY ? y0 / maxY : 0.5,
        };
      }
    }
  }
  return { panX: best.panX, panY: best.panY };
}

function uid() {
  return `s${Math.random().toString(36).slice(2, 9)}`;
}

// Eingefügter Fremdtext kann Markup mitbringen. Was danach gespeichert und
// heruntergeladen wird, darf nichts Ausführbares enthalten.
function sanitizeFragment(html) {
  const box = document.createElement("div");
  box.innerHTML = String(html ?? "");
  box.querySelectorAll("script, style, iframe, object, embed, link, meta, form").forEach((node) => node.remove());
  box.querySelectorAll("*").forEach((node) => {
    for (const name of [...node.getAttributeNames()]) {
      const value = node.getAttribute(name) || "";
      if (/^on/i.test(name) || (/^(href|src|xlink:href)$/i.test(name) && /^\s*javascript:/i.test(value))) {
        node.removeAttribute(name);
      }
    }
  });
  return box.innerHTML;
}

import { feldHinweise, guideMarkup, slideEmpfehlung } from "./linkedin-guides.mjs?v=20260824-0305";
import { MEMO_SECTIONS, MEMO_BILDGRUPPEN, memoBildgruppe, memoFeld, memoAbschnitt, memoFeldFehler, memoFeldHinweise, memoAbschnittFehler } from "./memo-guides.mjs?v=20261008-2";
import { ASSET_TEMPLATE_CSS, ASSET_LAYOUT_CSS, ASSET_TEMPLATES, ASSET_LAYOUTS, ASSET_LAYOUT_LABELS } from "./asset-templates.js?v=20260824-0305";
import { MEMO_TEMPLATE, MEMO_TEMPLATE_CSS, MEMO_DEFAULTS, MEMO_PAGE_COUNT } from "./memo-template.js?v=20261008-8";
import {
  createFreiform, createKontextmenue, wendeAenderungenAn, bereinigeAenderungen, serialisiereAenderungen,
  zaehleAenderungen, elementAmPfad, pfadVon, bildAus, istTextElement, FREI_FARBEN,
} from "./asset-freiform.js?v=20261013-5";
// Nur noch für die beiden festen Porträts. Der Referenzinhalt selbst wandert
// nie in ein erzeugtes Memo.
import { MEMO_EXAMPLE } from "./memo-example.js?v=20261013-5";
import { assetEtaLabel, assetEtaProgressPct, assetEtaRemainingMs, assetEtaStagesFromLog } from "./asset-eta.mjs?v=20261211-1";
import { fehlerKlartext } from "./fehler-klartext.mjs?v=20261125-1";

/* ─────────────────────────  Einstieg  ───────────────────────── */

let openInstance = null;

/** Schliesst ein offenes Studio. Von aussen aufrufbar, damit das Artikel-Popup
 *  seine Ebene abraeumen kann, bevor es selbst verschwindet. */
/** Der Fragebogen des manuellen Signals benutzt dieselbe Oberflaeche. Er
 *  ersetzt `#as-overlay` durch seine eigene Kennung, damit beide Ebenen
 *  gleich aussehen und trotzdem unabhaengig voneinander leben. */
export const ASSET_CHROME_CSS = CHROME_CSS;

/** Nach dem Laden der App: laufende eigene Entwuerfe wieder unten rechts anheften. */
export async function laufendeEntwuerfeWiederherstellen(optionen = {}) {
  if (typeof optionen.callApi !== "function") return;
  try {
    const res = await optionen.callApi("laufende_assets", {});
    for (const row of Array.isArray(res?.assets) ? res.assets : []) {
      if (!row?.id || hintergrundLaeufe.has(String(row.id))) continue;
      const start = Date.parse(String(row.created_at || ""));
      hintergrundMerken({
        id: row.id, kind: row.kind === "memo" ? "memo" : "linkedin", answers: row.answers || {},
        optionen: { ...optionen, kind: row.kind === "memo" ? "memo" : "linkedin", articleId: row.article_id, signal: {} },
        start: Number.isFinite(start) ? start : Date.now(), forecastMs: Number(row.forecast_ms) || 0, stage: row.stage || "lesen", log: [],
      });
    }
  } catch { /* ohne Pills weiter */ }
}

export function closeAssetStudio() {
  if (openInstance) openInstance.close();
}

/* ── Laeufe im Hintergrund: angeheftete Meldung unten rechts ── */

const HINTERGRUND_ABSCHNITTE = {
  lesen: "Signal und Artikel werden gelesen",
  recherchieren: "Benchmarks und Marktzahlen werden recherchiert",
  modell: "Das Modell schreibt den Entwurf",
  pruefen: "Der Entwurf wird geprüft",
  bilder: "Bilder werden gesucht und geprüft",
  caption: "Die Caption wird im Tone of Voice geschrieben und geprüft",
  fuellen: "Die Vorlage wird gefüllt",
};
const hintergrundLaeufe = new Map();
/** Was bei einem fremden Entwurf erlaubt bleibt: ansehen, blaettern, kopieren, laden. */
const NUR_LESEN_ERLAUBT = new Set([
  "close", "close-popup", "show-drafts", "open-draft", "to-form", "toggle-fs", "toggle-fs-controls", "toggle-fs-tools",
  "fs-zoom-in", "fs-zoom-out", "fs-zoom-fit", "prev-fwd", "prev-back", "download", "copy-post", "print", "bild-info-zu",
  "step-back", "pruef-zu", "privat-bild-laden", "caption-info", "bild-info", "post-gross",
]);

function hintergrundCss() {
  if (document.getElementById("as-lauf-css")) return;
  const stil = document.createElement("style");
  stil.id = "as-lauf-css";
  // Design der ROOTS-Benachrichtigungen (roots-user-bridge), dazu Fortschritt.
  // Mehrere Laeufe liegen als Stapel und faechern beim Drueberfahren auf.
  stil.textContent = `
.as-lauf-dock{position:fixed; right:24px; bottom:24px; z-index:2147483646; width:min(380px, calc(100vw - 32px)); display:flex; flex-direction:column; font-family:'Circular Std', system-ui, -apple-system, sans-serif;}
.as-lauf{position:relative; display:flex; gap:10px; align-items:flex-start; width:100%; box-sizing:border-box; padding:14px 16px; border-radius:14px; border:1px solid #e2e8f0; background:#fff;
  box-shadow:0 12px 32px rgba(15,23,42,.16); cursor:pointer; text-align:left; color:#0f172a; margin-top:10px;
  transition:transform .32s cubic-bezier(.2,.8,.2,1), opacity .32s ease, margin .32s cubic-bezier(.2,.8,.2,1), max-height .35s cubic-bezier(.2,.8,.2,1), padding .35s ease, box-shadow .2s ease; animation:as-lauf-rein .32s cubic-bezier(.2,.8,.2,1);}
.as-lauf:hover{box-shadow:0 16px 38px rgba(15,23,42,.2);}
@keyframes as-lauf-rein{from{opacity:0; transform:translateX(20px);} to{opacity:1; transform:none;}}
.as-lauf{max-height:220px; overflow:visible;}
.as-lauf-dock.is-stapel:not(:hover) .as-lauf:not(:last-of-type){max-height:16px; padding-top:0; padding-bottom:0; margin-top:0; margin-bottom:-6px; overflow:hidden; border-radius:14px 14px 0 0; border-bottom:0; background:#f8fafc; box-shadow:0 -2px 10px rgba(15,23,42,.08); pointer-events:none;}
.as-lauf-dock.is-stapel:not(:hover) .as-lauf:not(:last-of-type) > *{opacity:0;}
.as-lauf-dock.is-stapel:not(:hover) .as-lauf:nth-last-of-type(2){transform:scaleX(.95); background:#f1f5f9;}
.as-lauf-dock.is-stapel:not(:hover) .as-lauf:nth-last-of-type(3){transform:scaleX(.9); background:#e8eef6;}
.as-lauf-knoepfe{position:absolute; top:8px; right:8px; display:flex; gap:2px;}
.as-lauf-knoepfe .as-lauf-zu{position:static;}
.as-lauf-mini{display:none; align-self:flex-end; align-items:center; gap:8px; height:44px; padding:0 14px 0 12px; border:1px solid #e2e8f0; border-radius:999px; background:#fff; box-shadow:0 12px 32px rgba(15,23,42,.16); cursor:pointer; font:inherit; font-size:.85rem; color:#0f172a; animation:as-lauf-rein .3s cubic-bezier(.2,.8,.2,1);}
.as-lauf-mini b{font-weight:700;}
.as-lauf-mini.is-fertig{color:#15803d;}
.as-lauf-mini:hover{box-shadow:0 16px 38px rgba(15,23,42,.2);}
.as-lauf-dock.is-mini .as-lauf{display:none;}
.as-lauf-dock.is-mini .as-lauf-mini{display:inline-flex;}
.as-lauf-dock.is-mini{width:auto;}
.as-lauf-dock.is-stapel:not(:hover) .as-lauf:nth-last-of-type(n+4){display:none;}
.as-lauf > *{transition:opacity .2s ease;}
.as-lauf-ico{width:34px; height:34px; border-radius:10px; background:#eff6ff; color:#206efb; display:flex; align-items:center; justify-content:center; flex-shrink:0;}
.as-lauf.is-fertig .as-lauf-ico{background:#dcfce7; color:#16a34a;}
.as-lauf.is-fehler .as-lauf-ico{background:#fee2e2; color:#dc2626;}
.as-lauf-body{min-width:0; flex:1; display:flex; flex-direction:column; gap:6px;}
.as-lauf-titel{font-size:.88rem; font-weight:700; color:#0f172a; padding-right:48px;}
.as-lauf-text{font-size:.8rem; color:#475569; line-height:1.45;}
.as-lauf-balken{height:4px; border-radius:99px; background:#eef2f7; overflow:hidden;}
.as-lauf-balken span{display:block; height:100%; border-radius:inherit; background:linear-gradient(90deg,#206efb,#7aa7ff); transition:width .6s ease; position:relative;}
.as-lauf-balken span::after{content:""; position:absolute; inset:0; background:linear-gradient(90deg,transparent,rgba(255,255,255,.6),transparent); animation:as-lauf-glanz 1.6s linear infinite;}
@keyframes as-lauf-glanz{from{transform:translateX(-100%);} to{transform:translateX(100%);}}
.as-lauf-ring{display:block; box-sizing:border-box; width:16px; height:16px; border-radius:50%; border:2px solid rgba(32,110,251,.2); border-top-color:#206efb; animation:as-lauf-dreh .8s linear infinite;}
@keyframes as-lauf-dreh{to{transform:rotate(360deg);}}
.as-lauf-zeit{font-size:.74rem; color:#64748b; font-variant-numeric:tabular-nums;}
.as-lauf-zu{position:absolute; top:10px; right:10px; border:0; background:transparent; color:#94a3b8; width:22px; height:22px; border-radius:6px; cursor:pointer; display:grid; place-items:center;}
.as-lauf-zu:hover{background:#f1f5f9; color:#0f172a;}
.as-lauf-zahl{position:absolute; top:-8px; left:-8px; min-width:22px; height:22px; padding:0 6px; border-radius:99px; background:#206efb; color:#fff; font-size:11px; font-weight:700; display:grid; place-items:center; box-shadow:0 2px 6px rgba(32,110,251,.4); transition:opacity .2s;}
.as-lauf-dock:hover .as-lauf-zahl{opacity:0;}
@media (max-width:900px){.as-lauf-dock{right:12px; left:12px; bottom:12px; width:auto;}}
@media (prefers-reduced-motion:reduce){.as-lauf, .as-lauf-balken span::after{animation:none; transition:none;}}`;
  document.head.appendChild(stil);
}

function hintergrundContainer() {
  let dock = document.querySelector(".as-lauf-dock");
  if (!dock) {
    dock = document.createElement("div");
    dock.className = "as-lauf-dock";
    dock.setAttribute("aria-live", "polite");
    document.body.appendChild(dock);
  }
  return dock;
}

/** Minimiert: alle Laeufe als kleiner runder Knopf mit Ring und Zahl. */
function hintergrundMinimieren(an) {
  const dock = document.querySelector(".as-lauf-dock");
  if (!dock) return;
  dock.classList.toggle("is-mini", an);
  hintergrundStapel();
}

/** Stapel: ab zwei Laeufen uebereinander, Zaehler am obersten. */
function hintergrundStapel() {
  const dock = document.querySelector(".as-lauf-dock");
  if (!dock) return;
  const karten = [...dock.querySelectorAll(".as-lauf")];
  let mini = dock.querySelector(".as-lauf-mini");
  if (!mini) {
    mini = document.createElement("button");
    mini.type = "button";
    mini.className = "as-lauf-mini";
    mini.setAttribute("aria-label", "Laufende Erzeugungen aufklappen");
    mini.addEventListener("click", () => hintergrundMinimieren(false));
    dock.appendChild(mini);
  }
  const laufen = karten.filter((k) => !k.classList.contains("is-fertig") && !k.classList.contains("is-fehler")).length;
  mini.innerHTML = `<span class="${laufen ? "as-lauf-ring" : "fa-solid fa-circle-check"}"></span><b>${karten.length}</b>`;
  mini.classList.toggle("is-fertig", !laufen);
  if (!karten.length) dock.classList.remove("is-mini");
  dock.classList.toggle("is-stapel", karten.length > 1);
  dock.querySelectorAll(".as-lauf-zahl").forEach((z) => z.remove());
  if (karten.length > 1) karten[karten.length - 1].insertAdjacentHTML("beforeend", `<span class="as-lauf-zahl">${karten.length}</span>`);
  // Mini-Knopf immer zuletzt, damit die letzte Karte vorne bleibt.
  dock.appendChild(mini);
}

// Die ROOTS-Benachrichtigung zum selben Entwurf uebernimmt die Pill: kein zweiter Toast.
if (typeof window !== "undefined" && !window.__asLaufToastHook) {
  window.__asLaufToastHook = true;
  window.addEventListener("roots-notification-toast", (ereignis) => {
    const n = ereignis.detail || {};
    const id = String(n.meta?.asset_id || "");
    if (n.type !== "signal_layer_asset" || !id) return;
    const lauf = hintergrundLaeufe.get(id);
    if (!lauf) return;
    ereignis.preventDefault();
    lauf.status = n.meta?.status === "error" ? "error" : "done";
    hintergrundZeichnen(lauf);
  });
}

function hintergrundZeichnen(lauf) {
  const esc = lauf.optionen.escapeHtml || DEFAULT_ESCAPE;
  const art = lauf.kind === "memo" ? "Executive Memo" : "LinkedIn-Asset";
  let titel = `${art} läuft`;
  let text = HINTERGRUND_ABSCHNITTE[lauf.stage] || "Der Entwurf entsteht";
  let icon = "as-lauf-ring";
  let pct = 0;
  let zeit = "";
  if (lauf.status === "done") {
    titel = `${art} fertig`;
    text = "Zum Öffnen klicken.";
    icon = "fa-solid fa-circle-check";
    pct = 100;
  } else if (lauf.status === "error") {
    titel = `${art} nicht fertig`;
    text = "Zum Ansehen klicken.";
    icon = "fa-solid fa-circle-exclamation";
  } else {
    const verstrichen = Math.max(0, Date.now() - lauf.start);
    const rest = assetEtaRemainingMs({
      kind: lauf.kind, answers: lauf.answers || {}, stage: lauf.stage || "lesen", runLog: lauf.log || [],
      elapsedMs: verstrichen, stages: assetEtaStagesFromLog(lauf.log || []), forecastMs: lauf.forecastMs || 0,
    });
    pct = assetEtaProgressPct(verstrichen, rest);
    zeit = assetEtaLabel(rest);
  }
  // Nur Text, Balken und Zeit aktualisieren, solange der Zustand gleich bleibt:
  // ein Neuzeichnen startete den Ladekreis jede Sekunde von vorn.
  if (lauf.el.dataset.zustand === lauf.status && lauf.el.querySelector(".as-lauf-titel")) {
    lauf.el.querySelector(".as-lauf-titel").textContent = titel;
    lauf.el.querySelector(".as-lauf-text").textContent = text;
    const balken = lauf.el.querySelector(".as-lauf-balken");
    if (balken) { balken.setAttribute("aria-valuenow", String(pct)); balken.firstElementChild.style.width = `${Math.max(4, pct)}%`; }
    const uhr = lauf.el.querySelector(".as-lauf-zeit");
    if (uhr) uhr.textContent = zeit;
    return;
  }
  lauf.el.dataset.zustand = lauf.status;
  lauf.el.className = `as-lauf${lauf.status === "done" ? " is-fertig" : lauf.status === "error" ? " is-fehler" : ""}`;
  lauf.el.innerHTML = `<span class="as-lauf-ico"><i class="${icon}"></i></span>
    <span class="as-lauf-body">
      <span class="as-lauf-titel">${esc(titel)}</span>
      <span class="as-lauf-text">${esc(text)}</span>
      ${lauf.status === "running" ? `<span class="as-lauf-balken" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${Math.max(4, pct)}%"></span></span>
      <span class="as-lauf-zeit">${esc(zeit)}</span>` : ""}
    </span>
    <span class="as-lauf-knoepfe"><button type="button" class="as-lauf-zu" data-lauf-min aria-label="Minimieren"><i class="fa-solid fa-minus"></i></button><button type="button" class="as-lauf-zu" data-lauf-zu aria-label="Meldung schließen"><i class="fa-solid fa-xmark"></i></button></span>`;
  hintergrundStapel();
}

async function hintergrundAbfragen(lauf) {
  if (!hintergrundLaeufe.has(lauf.id) || lauf.status !== "running") return;
  try {
    const res = await Promise.race([
      lauf.optionen.callApi("get_asset", { asset_id: lauf.id }),
      new Promise((_ja, nein) => setTimeout(() => nein(new Error("Frist")), 30_000)),
    ]);
    const row = res && typeof res === "object" ? (res.asset || res) : {};
    if (row.stage) lauf.stage = String(row.stage);
    if (Array.isArray(row.run_log)) lauf.log = row.run_log;
    if (Number(row.forecast_ms) > 0) lauf.forecastMs = Number(row.forecast_ms);
    const start = Date.parse(String(row.created_at || ""));
    if (Number.isFinite(start)) lauf.start = start;
    if (row.status && row.status !== "running") lauf.status = row.status === "done" ? "done" : "error";
  } catch (_) { /* naechste Runde */ }
  if (hintergrundLaeufe.has(lauf.id)) hintergrundZeichnen(lauf);
}

function hintergrundLoesen(id) {
  const lauf = hintergrundLaeufe.get(String(id || ""));
  if (!lauf) return;
  clearInterval(lauf.abfrage);
  clearInterval(lauf.takt);
  lauf.el.remove();
  hintergrundLaeufe.delete(lauf.id);
  hintergrundStapel();
}

/**
 * Ein Lauf, den der Nutzer in den Hintergrund geschickt hat. Die Meldung
 * bleibt stehen, solange die App offen ist; ein Klick oeffnet die
 * Live-Ansicht dieses Entwurfs.
 */
function hintergrundMerken({ id, kind, answers, optionen, start, forecastMs, stage, log }) {
  if (!id || typeof optionen?.callApi !== "function") return;
  hintergrundLoesen(id);
  hintergrundCss();
  const el = document.createElement("div");
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  const lauf = {
    id: String(id), kind, answers, optionen, el, status: "running",
    start: start || Date.now(), forecastMs, stage: stage || "lesen", log: log || [],
  };
  el.addEventListener("click", (event) => {
    if (event.target.closest("[data-lauf-min]")) { hintergrundMinimieren(true); return; }
    if (event.target.closest("[data-lauf-zu]")) {
      hintergrundLoesen(lauf.id);
      return;
    }
    hintergrundLoesen(lauf.id);
    closeAssetStudio();
    // Der alte Host ist oft ein inzwischen verstecktes Signal-Popup: dort
    // oeffnete das Studio unsichtbar. Nur einen sichtbaren Host nehmen.
    const h = optionen.host;
    const host = h instanceof HTMLElement && h.isConnected && h.getClientRects().length && getComputedStyle(h).visibility !== "hidden" ? h : undefined;
    openAssetStudio({ ...optionen, host, assetId: lauf.id, showDrafts: false });
  });
  hintergrundContainer().appendChild(el);
  hintergrundLaeufe.set(lauf.id, lauf);
  hintergrundZeichnen(lauf);
  lauf.takt = setInterval(() => { if (lauf.status === "running") hintergrundZeichnen(lauf); }, 1_000);
  lauf.abfrage = setInterval(() => { void hintergrundAbfragen(lauf); }, 4_000);
}

export function openAssetStudio({ kind, articleId, signal, callApi, escapeHtml, host, notify, openSettingsPanel, prefill, assetId, showDrafts } = {}) {
  // Zwei Studios gleichzeitig würden sich Tastatur und Auswahl streitig machen.
  // Eine Instanz, deren Overlay nicht mehr im Dokument haengt, ist aber keine
  // Instanz mehr: sie entsteht, wenn das Popup unter dem Studio geschlossen
  // wird, und blockierte danach jeden weiteren Klick auf den Knopf.
  if (openInstance) {
    if (openInstance.lebt()) return openInstance;
    openInstance = null;
  }

  const esc = typeof escapeHtml === "function" ? escapeHtml : DEFAULT_ESCAPE;
  // Damit die Meldung im Hintergrund dasselbe Studio wieder oeffnen kann.
  const startOptionen = { kind, articleId, signal, callApi, escapeHtml, host, notify, openSettingsPanel, prefill };
  // Wer den Entwurf wieder oeffnet, braucht die angeheftete Meldung nicht mehr.
  if (assetId) hintergrundLoesen(assetId);
  const api = typeof callApi === "function" ? callApi : async () => { throw new Error("Keine Verbindung zum Server verfügbar."); };
  /** Wie oft ein verlorener Abruf wiederholt wird, bevor das Studio aufgibt. */
  const POLL_NETZ_VERSUCHE = 6;
  /**
   * Laenger wartet eine einzelne Abfrage nicht. Ohne Frist hing das Studio an
   * einer Anfrage, die nie zurueckkam, und der Balken lief weiter.
   */
  const POLL_FRIST_MS = 30_000;
  const mitFrist = (versprechen, ms) => {
    let uhr = 0;
    const frist = new Promise((_ja, nein) => {
      uhr = setTimeout(() => {
        const fehler = new Error("Die Abfrage beim Server hat nicht geantwortet.");
        fehler.netz = true;
        nein(fehler);
      }, ms);
    });
    return Promise.race([versprechen, frist]).finally(() => clearTimeout(uhr));
  };
  const assetKind = kind === "memo" ? "memo" : "linkedin";
  const isMemo = assetKind === "memo";
  const source = signal && typeof signal === "object" ? signal : {};
  const company = companyFrom(source);
  const cmoHundredDays = isMemo && isCmoHundredDaysSignal(source);
  const questions = isMemo ? memoQuestions(company, cmoHundredDays) : FORM_LINKEDIN;

  const state = {
    step: assetId ? "draft" : "form",
    // Ein manuelles Signal bringt Antworten mit: Profil, Modus und die Texte,
    // die der Nutzer schon geschrieben hat. Sie bleiben veraenderbar.
    answers: { ...defaultAnswers(questions), ...vorbelegung(questions, prefill) },
    payload: null,
    assetId: null,
    memoSend: null,
    error: "",
    formError: "",
    busy: false,
    logo: LOGO_PATH,
    stage: { theme: "light", accent: "brand", band: true, corners: "round" },
    slides: [],
    memo: null,
    postText: "",
    prevHtml: "",
    memoFokus: "",
    /** Stelle im Dokument, die das gerade fokussierte Bedienelement betrifft. */
    fokusZiel: null,
    toneOfVoice: "",
    toneGeladen: false,
    designs: [],
    designsGeladen: false,
    // Recht auf LinkedIn-Assets unter dem Absender ROOTS (Admin-Center).
    rootsAssets: false,
    // Vorlage des staerksten eigenen Posts, vorausgewaehlt im Fragebogen.
    vorlageEmpfehlung: null,
    // KI-Visual im eigenen Stil: moeglich, sobald eigene Posts hinterlegt sind.
    kiVisual: false,
    kiLaeuft: false,
    kiFortschritt: null,
    privatBildStil: "",
    privatBildCi: "",
    // Angemeldete Person fuer den Kopf des Entwurfs im Privatprofil.
    ich: { name: "", avatar_url: "" },
    // Mit assetId geoeffnet: bis der Entwurf da ist, Ladezustand statt Fragebogen.
    direkt: Boolean(assetId),
    oeffnet: Boolean(assetId),
    // Entwurf einer anderen Person: Kopf zeigt sie, Bearbeiten ist gesperrt.
    autor: null,
    nurLesen: false,
    // Herkunft der Caption fuer die Info-Leiste, Score wird bei Bedarf geholt.
    captionInfo: null,
    toneScore: null,
    captionPruefung: null,
    ki: null,
    // Ist der hinterlegte Tonfall in die Caption eingeflossen?
    toneGenutzt: null,
    meinStil: { portraet: "", logo: "" },
    // Bild des staerksten eigenen Posts: Vorschau, bis das KI-Visual steht.
    vorbildVisual: "",
    // Fusszeile, Domain und Logo der gewaehlten Vorlage. Was hier steht, steht
    // auch auf der Kachel.
    chrome: { footer_left: "ROOTS Consultants", domain: "roots-consultants.com", logo: "", custom: false },
    // Der Fragebogen zeigt eine Frage offen, die beantworteten darueber als
    // Zeile. formSeen merkt sich die weiteste Stelle, damit der Sprung zurueck
    // den Abschluss nicht wieder verriegelt.
    // Kommt das Signal aus dem manuellen Fragebogen, sind die dort schon
    // beantworteten Fragen erledigt. Der Fragebogen oeffnet bei der ersten
    // offenen Frage; die erledigten stehen darueber und bleiben anklickbar.
    ddOffen: false,
    multiOffen: false,
    stepKey: erstesOffenesSchritt(questions, prefill),
    stepSeen: [],
    formErrorKey: "",
    pendingImage: null,
    formImages: {},
    cancelRequested: false,
    leftRunning: false,
    drafts: [],
    formTab: "form",
    // Wer uebernimmt, steht dafuer ein: der Entwurf geht auf seinen Namen raus
    // und erscheint mit seinem Bild an der Artikelkarte.
    owned: false,
    draftsUhr: 0,
    draftsError: "",
    prevIndex: 0,
    ladeAbschnitt: "lesen",
    // Modell des laufenden Auftrags, fuer Ereignisse ohne eigenes Modellfeld.
    laufModell: "",
    // Nach ausdruecklicher Bestaetigung: CI-Elemente sind frei bearbeitbar,
    // das Dokument gilt als nicht CI-konform.
    ciFrei: false,
    // Pruefhinweise fuer diese Sitzung ausgeblendet.
    pruefZu: false,
    // Felder, die der Nutzer nach einem Hinweis schon bearbeitet hat.
    pruefErledigt: new Set(),
    // Der Nutzer hat bestaetigt, mit leeren Memo-Feldern weiterzugehen.
    memoLueckenOk: false,
    ladeStart: 0,
    ladeUhr: 0,
    forecastMs: 0,
    laufLog: [],
    viewZoom: 1,
    updatedAt: "",
  };

  const cleanups = [];
  const overlay = document.createElement("div");
  overlay.id = "as-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", isMemo ? "Ansprache" : "LinkedIn-Asset");

  const styleIsland = document.createElement("style");
  styleIsland.textContent = `${TIPP_CSS}\n${CHROME_CSS}\n${ASSET_TEMPLATE_CSS}\n${ASSET_LAYOUT_CSS}\n${STIL_CSS}\n${MEMO_TEMPLATE_CSS}\n${STAGE_CSS}\n${FREI_CSS}\n${printCss(isMemo)}`;
  overlay.appendChild(styleIsland);

  const shell = document.createElement("div");
  shell.style.display = "contents";
  overlay.appendChild(shell);
  const draftUsage = bindDraftUsagePopovers(shell);

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/*";
  fileInput.className = "as-file";
  overlay.appendChild(fileInput);

  const cropOverlay = document.createElement("div");
  cropOverlay.className = "as-crop";
  cropOverlay.hidden = true;
  cropOverlay.innerHTML = `
    <div class="as-crop-card as-bild-card" role="dialog" aria-modal="true" aria-labelledby="as-bild-titel">
      <header class="as-bild-kopf">
        <div class="as-bild-kopftext">
          <h3 id="as-bild-titel" data-crop-title>Bild bearbeiten</h3>
          <p class="as-bild-meta" data-crop-hint></p>
        </div>
        <button type="button" class="as-bild-x" data-act="crop-cancel" aria-label="Schließen"><i class="fa-solid fa-xmark"></i></button>
      </header>
      <div class="as-crop-drop" data-crop-drop>
        <span class="as-crop-drop-ico"><i class="fa-solid fa-arrow-up-from-bracket"></i></span>
        <b>Bild hierher ziehen</b>
        <button type="button" class="as-btn as-btn--primary" data-act="crop-browse">Datei auswählen</button>
      </div>
      <div class="as-crop-editor" data-crop-editor hidden>
        <div class="as-crop-frame" data-crop-frame>
          <img class="as-crop-img" data-crop-img alt="">
          <span class="as-crop-raster" aria-hidden="true"></span>
        </div>
        <div class="as-crop-modes" data-crop-modes role="group" aria-label="Ausschnitt">
          <button type="button" data-crop-mode="fill"><i class="fa-solid fa-expand"></i>Füllen</button>
          <button type="button" data-crop-mode="contain" data-crop-einpassen><i class="fa-solid fa-compress"></i>Einpassen</button>
          <button type="button" data-crop-mode="top"><i class="fa-solid fa-arrow-up"></i>Oben</button>
          <button type="button" data-crop-mode="center" class="is-on"><i class="fa-solid fa-crosshairs"></i>Mitte</button>
          <button type="button" data-crop-mode="bottom"><i class="fa-solid fa-arrow-down"></i>Unten</button>
          <button type="button" data-crop-mode="smart"><i class="fa-solid fa-wand-magic-sparkles"></i>Intelligent</button>
        </div>
        <div class="as-crop-regler">
          <label class="as-crop-zoom" title="Zoom"><i class="fa-solid fa-magnifying-glass-plus"></i><input type="range" data-crop-zoom min="100" max="250" step="1" value="100" aria-label="Zoom"><output data-crop-wert="zoom">100 %</output></label>
          <label class="as-crop-zoom" title="Deckkraft"><i class="fa-solid fa-circle-half-stroke"></i><input type="range" data-crop-deckung min="20" max="100" step="5" value="100" aria-label="Deckkraft"><output data-crop-wert="deckung">100 %</output></label>
          <label class="as-crop-zoom" title="Overlay" data-crop-overlayzeile hidden><i class="fa-solid fa-layer-group"></i><input type="range" data-crop-overlay min="0" max="100" step="5" value="100" aria-label="Overlay"><output data-crop-wert="overlay">100 %</output></label>
        </div>
      </div>
      <footer class="as-crop-actions">
        <button type="button" class="as-btn" data-act="crop-browse" data-crop-neu hidden><i class="fa-solid fa-arrow-up-from-bracket"></i>Neues Bild</button>
        <button type="button" class="as-btn as-btn--weg" data-act="crop-remove" data-crop-weg hidden><i class="fa-regular fa-trash-can"></i>Entfernen</button>
        <span class="as-crop-luft"></span>
        <button type="button" class="as-btn" data-act="crop-cancel">Abbrechen</button>
        <button type="button" class="as-btn as-btn--primary" data-act="crop-ok" data-crop-ok disabled>Übernehmen</button>
      </footer>
    </div>`;
  overlay.appendChild(cropOverlay);

  // Seitenleiste zum Bild: wie im Bildgenerierungs-Tool Stil, Auftrag, Modell.
  const bildInfo = document.createElement("aside");
  bildInfo.className = "as-bildinfo";
  bildInfo.hidden = true;
  overlay.appendChild(bildInfo);

  // KI-Editor: grosses Fenster mit Editor links und Chat rechts.
  const kiEditor = document.createElement("div");
  kiEditor.className = "as-ki";
  kiEditor.hidden = true;
  overlay.appendChild(kiEditor);

  const ownOverlay = document.createElement("div");
  ownOverlay.className = "as-crop";
  ownOverlay.hidden = true;
  ownOverlay.innerHTML = `
    <div class="as-crop-card as-own-card">
      <h3>Ownerschaft übernehmen?</h3>
      <p>Andere Nutzer werden informiert, dass dieses Asset von dir geowned wird. Sie können es weiterhin generieren; die Angabe verhindert nur doppelt veröffentlichte Assets.</p>
      <div class="as-own-actions">
        <button type="button" class="as-btn" data-act="own-skip">Ohne Ownerschaft speichern</button>
        <button type="button" class="as-btn as-btn--primary" data-act="own-confirm">Ownerschaft übernehmen</button>
      </div>
    </div>`;
  overlay.appendChild(ownOverlay);

  // Executive Memo als abgeschickt markieren: Kanal, Datum, Empfaenger und
  // Absender sind Pflicht. Das zaehlt fuer das Monatsziel im Intranet.
  const sendOverlay = document.createElement("div");
  sendOverlay.className = "as-crop";
  sendOverlay.hidden = true;
  sendOverlay.innerHTML = `
    <div class="as-crop-card as-send-card" role="dialog" aria-modal="true" aria-labelledby="as-send-titel">
      <h3 id="as-send-titel">Als abgeschickt markieren</h3>
      <form class="as-send-form" data-send-form novalidate>
        <div class="as-send-feld"><span>Kanal</span>
          <div class="as-dd" data-send-dd="kanal">
            <button type="button" class="as-ddhead" data-send-toggle="kanal" aria-expanded="false"><span data-send-wert="kanal"></span><i class="fa-solid fa-chevron-down"></i></button>
            <div class="as-ddlist" data-send-liste="kanal"></div>
          </div>
        </div>
        <label data-send-frei-feld hidden>Welcher Kanal
          <input type="text" data-send-frei maxlength="120">
        </label>
        <div class="as-send-feld"><span>Datum</span>
          <div class="as-dd" data-send-dd="datum">
            <button type="button" class="as-ddhead" data-send-toggle="datum" aria-expanded="false"><span data-send-wert="datum"></span><i class="fa-regular fa-calendar"></i></button>
            <div class="as-ddlist as-kal" data-send-liste="datum"></div>
          </div>
        </div>
        <label>Empfänger
          <input type="text" data-send-empfaenger maxlength="300" required>
        </label>
        <div class="as-send-feld"><span>Abgeschickt von</span>
          <div class="as-dd" data-send-dd="von">
            <button type="button" class="as-ddhead" data-send-toggle="von" aria-expanded="false"><span data-send-wert="von"></span><i class="fa-solid fa-chevron-down"></i></button>
            <div class="as-ddlist" data-send-liste="von"></div>
          </div>
        </div>
        <p class="as-send-fehler" data-send-fehler></p>
      </form>
      <div class="as-send-actions">
        <button type="button" class="as-btn as-send-weg" data-act="send-weg" data-send-weg hidden>Markierung entfernen</button>
        <button type="button" class="as-btn" data-act="send-abbrechen">Abbrechen</button>
        <button type="button" class="as-btn as-btn--primary" data-act="send-ok">Speichern</button>
      </div>
    </div>`;
  overlay.appendChild(sendOverlay);

  // Wer ein CI-Element anfasst, bestaetigt ausdruecklich. Danach ist alles frei,
  // und das Dokument traegt sichtbar den Vermerk.
  const ciOverlay = document.createElement("div");
  ciOverlay.className = "as-crop as-ci";
  ciOverlay.hidden = true;
  ciOverlay.innerHTML = `
    <div class="as-crop-card as-ci-card" role="alertdialog" aria-modal="true" aria-labelledby="as-ci-titel">
      <span class="as-ci-zeichen" aria-hidden="true"><i class="fa-solid fa-lock"></i></span>
      <h3 id="as-ci-titel">CI-Element bearbeiten?</h3>
      <p>Logo, Farben, Linien und Layout sind durch die ROOTS CI festgelegt. Nach der Freigabe lässt sich jedes Element verschieben, skalieren, umfärben und ersetzen. Das Dokument ist dann als nicht CI-konform markiert.</p>
      <label class="as-ci-check"><input type="checkbox" data-ci-check><span>Ich weiche bewusst von der CI ab</span></label>
      <div class="as-own-actions">
        <button type="button" class="as-btn" data-act="ci-abbrechen">Abbrechen</button>
        <button type="button" class="as-btn as-btn--warn" data-act="ci-freigeben" data-ci-ok disabled><i class="fa-solid fa-lock-open"></i>Bearbeitung freigeben</button>
      </div>
    </div>`;
  overlay.appendChild(ciOverlay);

  const ciDlOverlay = document.createElement("div");
  ciDlOverlay.className = "as-crop as-ci";
  ciDlOverlay.hidden = true;
  ciDlOverlay.innerHTML = `
    <div class="as-crop-card as-ci-card" role="alertdialog" aria-modal="true" aria-labelledby="as-cidl-titel">
      <span class="as-ci-zeichen" aria-hidden="true"><i class="fa-solid fa-triangle-exclamation"></i></span>
      <h3 id="as-cidl-titel" data-cidl-titel>Nicht CI-konform herunterladen?</h3>
      <p data-cidl-text></p>
      <label class="as-ci-check"><input type="checkbox" data-cidl-check><span>Abweichungen geprüft</span></label>
      <div class="as-own-actions">
        <button type="button" class="as-btn" data-act="cidl-abbrechen">Abbrechen</button>
        <button type="button" class="as-btn as-btn--warn" data-act="cidl-ok" data-cidl-ok disabled><i class="fa-solid fa-download"></i><span data-cidl-label>Trotzdem herunterladen</span></button>
      </div>
    </div>`;
  overlay.appendChild(ciDlOverlay);

  // Eigene Dateiauswahl fuer ersetzte Logos und Grafiken im freien Modus.
  const freiDatei = document.createElement("input");
  freiDatei.type = "file";
  freiDatei.accept = "image/*";
  freiDatei.className = "as-file";
  overlay.appendChild(freiDatei);

  const kontextmenue = createKontextmenue(overlay);
  /** Was nach der Download-Bestaetigung laeuft: Herunterladen oder Drucken. */
  let ciDlNach = null;
  /** Was nach der CI-Freigabe laeuft, etwa das angeklickte Element waehlen. */
  let ciNachFreigabe = null;
  const freiVerlauf = [];
  const freiZukunft = [];
  const freiform = createFreiform({
    modell: (stage) => modelByUid(stage.getAttribute("data-uid")),
    merke: merkeFrei,
    geaendert: freiGeaendert,
    kontext: (event, el, stage) => zeigeKontextmenue(event, el, stage),
    // A4 hat 794 Pixel Breite; im Memo zaehlen Millimeter.
    massText: (w, h) => (isMemo
      ? `${Math.round((w * 210) / MEMO_SEITE_PX.w)} × ${Math.round((h * 297) / MEMO_SEITE_PX.h)} mm`
      : `${Math.round(w)} × ${Math.round(h)} px`),
    saeubern: sanitizeFragment,
  });

  const fsControls = document.createElement("div");
  fsControls.className = "as-fs-controls";
  fsControls.setAttribute("role", "toolbar");
  fsControls.setAttribute("aria-label", "Vollbild und Zoom");
  fsControls.innerHTML = `
    <button type="button" data-act="toggle-fs-controls" aria-label="Vollbildleiste einklappen" aria-expanded="true"><i class="fa-solid fa-angles-right"></i></button>
    <button type="button" data-act="toggle-fs-tools" aria-label="Bearbeitungsleisten ausblenden" aria-pressed="false"><i class="fa-solid fa-eye-slash"></i></button>
    <button type="button" data-act="fs-zoom-out" aria-label="Verkleinern"><i class="fa-solid fa-magnifying-glass-minus"></i></button>
    <output data-fs-zoom aria-label="Zoomstufe">100 %</output>
    <button type="button" data-act="fs-zoom-in" aria-label="Vergrößern"><i class="fa-solid fa-magnifying-glass-plus"></i></button>
    <button type="button" data-act="fs-zoom-fit" aria-label="Seite einpassen"><i class="fa-solid fa-arrows-to-dot"></i></button>
    <button type="button" data-act="toggle-fs" aria-label="Vollbild beenden"><i class="fa-solid fa-compress"></i></button>`;
  overlay.appendChild(fsControls);
  let fsBodyOverflow;

  // Das Studio gehoert in das Artikel-Popup, nicht darueber: der Artikel bleibt
  // stehen, das Studio legt sich als Ebene in denselben Rahmen, und Schliessen
  // gibt den Artikel unveraendert frei - ohne Nachladen.
  const mount = host instanceof HTMLElement ? host : document.body;
  const inHost = mount !== document.body;
  if (inHost) overlay.classList.add("as-in-host");
  const prevOverflow = inHost ? "" : document.body.style.overflow;
  mount.appendChild(overlay);
  if (!inHost) document.body.style.overflow = "hidden";

  /* ── Zustand aus dem Fragebogen ── */

  /** Alle Vorlagen, die zum gewaehlten Profil gehoeren. */
  function designListe(answers = state.answers) {
    if (answers.profile === "private") {
      return [MEIN_STIL_DESIGN];
    }
    return ROOTS_DESIGNS;
  }

  function aktivesDesign(answers = state.answers) {
    const liste = designListe(answers);
    return liste.find((d) => d.id === answers.design) || liste[0];
  }

  /** Die Vorlage traegt hell/dunkel. Die Layoutliste und der Prompt lesen
   *  weiterhin look, deshalb wird es hier nachgezogen. */
  function synchronisiereDesign() {
    // Ohne Recht auf ROOTS-Assets bleibt nur das Privatprofil, auch wenn ein
    // Entwurf oder die Voreinstellung ROOTS mitbringt.
    if (state.designsGeladen && !state.rootsAssets && state.answers.profile !== "private") {
      state.answers.profile = "private";
      state.answers.design = "";
    }
    // Privat: immer Einzelbild, Layout waehlt die KI. Caption standardmaessig
    // mit Tone of Voice; ohne hinterlegten Tonfall KI ohne Tonfall.
    if (state.answers.profile === "private") {
      state.answers.asset_type = "single";
      state.answers.variant_mode = "auto";
      state.answers.slide_mix = "auto";
      const toneFehlt = state.toneGeladen && !String(state.toneOfVoice || "").trim();
      if (!state.captionGewaehlt) state.answers.caption = toneFehlt ? "ai" : "ai_tone";
      if (toneFehlt && state.answers.caption === "ai_tone") state.answers.caption = "ai";
      if (!state.answers.bild_stil) state.answers.bild_stil = BILDSTIL_START;
    }
    const liste = designListe();
    if (!liste.some((d) => d.id === state.answers.design)) {
      // Ohne eigene Wahl: die Vorlage des staerksten eigenen Posts.
      const empfohlen = state.answers.profile === "private" ? liste.find((d) => d.id === state.vorlageEmpfehlung?.id) : null;
      state.answers.design = (empfohlen || liste[0]).id;
    }
    const design = aktivesDesign();
    state.answers.look = design.theme === "dunkel" ? "dunkel" : "hell";
    // Der Server liest theme, nicht look. Ohne diese Zeile blieb jede Wahl
    // "dunkel" im Browser stehen und der Prompt sprach weiter von hell.
    state.answers.theme = state.answers.look === "dunkel" ? "dark" : "light";
    state.chrome = {
      footer_left: design.footer || "",
      domain: design.domain || "",
      logo: design.logo || "",
      custom: state.answers.profile === "private",
      stil: state.answers.profile === "private" ? (design.stil || null) : null,
    };
    // Bei "Selbst auswählen" faellt die Vorlage auf die erste passende zurueck,
    // nicht auf "auto": sonst stuende dort wieder die Wahl, die der Nutzer
    // gerade abgelehnt hat.
    const selbst = state.answers.variant_mode === "custom" && state.answers.asset_type !== "carousel";
    const passt = layoutOptionen(!selbst).some(([key]) => key === state.answers.variant);
    if (!passt) state.answers.variant = selbst ? (layoutOptionen(false)[0]?.[0] || "auto") : "auto";
    const rahmen = state.answers.look === "dunkel"
      ? { U1: "U2", U2: "U2", U3: "U4", U4: "U4", U5: "U6", U6: "U6", U7: "U8", U8: "U8" }
      : { U1: "U1", U2: "U1", U3: "U3", U4: "U3", U5: "U5", U6: "U5", U7: "U7", U8: "U7" };
    const arten = gewaehlteArten()
      .map((key) => rahmen[key] || key)
      .filter((key) => LOOK[key] === state.answers.look);
    state.answers.slide_pick = arten.join(",");
    state.answers.slide_cover = arten.find((key) => SLIDE_ROLE[key] === "cover") || "";
    state.answers.slide_content = arten.filter((key) => !SLIDE_ROLE[key]).join(",");
    state.answers.slide_end = arten.find((key) => SLIDE_ROLE[key] === "end") || "";
  }

  /** Der erste Schritt, den das manuelle Signal nicht schon beantwortet hat.
   *  Bedingte Fragen werden gegen die vorbelegten Antworten geprueft, sonst
   *  landet der Einstieg auf einer Frage, die gar nicht gestellt wird. */
  function erstesOffenesSchritt(list, prefill) {
    const vorbelegt = vorbelegung(list, prefill);
    const schluessel = new Set(Object.keys(vorbelegt));
    if (!schluessel.size) return "";
    const antworten = { ...defaultAnswers(list), ...vorbelegt };
    const offen = list
      .filter((q) => !q.when || q.when(antworten))
      .find((q) => !schluessel.has(q.key));
    return offen ? offen.key : ENDE;
  }

  /** Nur Schluessel, die der Fragebogen kennt: fremde Felder wuerden still in
   *  den Antworten liegen und beim Erzeugen mitgeschickt werden. */
  function vorbelegung(list, prefill) {
    const quelle = prefill && typeof prefill === "object" ? prefill : {};
    const erlaubt = new Set();
    for (const q of list) {
      erlaubt.add(q.key);
      if (q.free) erlaubt.add(q.free.key);
    }
    const out = {};
    for (const [key, wert] of Object.entries(quelle)) {
      if (erlaubt.has(key) && wert !== undefined && wert !== null) out[key] = wert;
    }
    return out;
  }

  function defaultAnswers(list) {
    const out = {};
    // Mehrfachauswahl startet leer: eine vorausgewaehlte Slide-Art waere eine
    // Entscheidung, die niemand getroffen hat.
    for (const q of list) out[q.key] = ["multi", "multi-content", "frame", "memo-pages"].includes(q.art) ? "" : q.options[0][0];
    for (const q of list) if (q.free) out[q.free.key] = "";
    if (isMemo) {
      for (const section of MEMO_SECTIONS) {
        for (const feld of section.fields) out[`memo_${feld.key}`] = "";
      }
      for (let i = 0; i < 3; i += 1) {
        out[`bench_${i}_name`] = "";
        out[`bench_${i}_text`] = "";
        out[`bench_${i}_tag`] = "";
      }
    }
    return out;
  }

  /* ── Aufbau der Schritte ── */

  let sperrBeobachter = null;
  /** Fremder Entwurf: alles Schreibende ausgegraut, der Hinweis steht im Tooltip. */
  function sperreFremdes() {
    if (!state.nurLesen) return;
    const hinweis = `Nur ${state.autor?.name || "die Person, die ihn erstellt hat,"} kann diesen Entwurf bearbeiten.`;
    overlay.querySelectorAll("[data-act]").forEach((el) => {
      if (NUR_LESEN_ERLAUBT.has(el.getAttribute("data-act"))) return;
      el.setAttribute("data-gesperrt", "");
      el.setAttribute("aria-disabled", "true");
      el.setAttribute("title", hinweis);
    });
  }

  function render() {
    if (state.nurLesen && state.step === "edit") state.step = "draft";
    if (!sperrBeobachter) {
      // Teile der Ansicht werden auch ohne render() neu gezeichnet.
      sperrBeobachter = new MutationObserver(() => { if (state.nurLesen) sperreFremdes(); });
      sperrBeobachter.observe(overlay, { childList: true, subtree: true });
    }
    shell.innerHTML = `
      <nav class="as-rail">
        <button type="button" class="as-back" data-act="close"><i class="fa-solid fa-arrow-left"></i>Zurück</button>
        <span class="as-railtitle">${isMemo ? "Ansprache" : "LinkedIn-Asset"}</span>
        <ol class="as-steps">
          ${stepItem(1, "Fragebogen", "form")}
          ${stepItem(2, "Entwurf", "draft")}
          ${stepItem(3, "Bearbeiten", "edit")}
        </ol>

        ${draftsTabHtml()}
      </nav>
      <div class="as-main">
        <header class="as-topbar">
          <h2>${esc(headline())}</h2>
          <div class="as-topactions">${topActions()}</div>
        </header>
        ${state.step === "edit" ? `<div class="as-ribbon" data-ribbon role="toolbar" aria-label="Formatierung"></div>` : ""}
        <div class="as-content">${sichererInhalt()}</div>
      </div>`;
    // Direkt und noch einmal nach dem Umbruch: in einem verborgenen Tab
    // laeuft requestAnimationFrame nicht, dann traegt der direkte Aufruf.
    if (state.step === "form") { fitPreview(); requestAnimationFrame(fitPreview); }
    if (state.step === "draft" && state.payload) mountStages(false);
    if (state.step === "edit") {
      mountStages(true);
      mountFormatBar();
      updateFormatBar();
    } else if (fmtBar) {
      fmtBar.setAttribute("data-open", "0");
    }
  }

  /**
   * Wirft das Zeichnen einer Ansicht, bleibt sonst der letzte Stand stehen,
   * oft ein Ladebalken, unter dem nichts mehr laeuft. Dann lieber eine
   * schlichte Meldung mit dem Weg zurueck.
   */
  function sichererInhalt() {
    try {
      return stepContent();
    } catch (fehler) {
      console.error("Studio-Ansicht fehlgeschlagen:", fehler);
      state.busy = false;
      ladeTaktStop();
      const text = fehlerKlartext(state.error || (fehler && fehler.message) || String(fehler));
      return `<div class="as-error">
        <strong>${state.error ? "Der Entwurf konnte nicht erzeugt werden" : "Die Ansicht konnte nicht gezeichnet werden"}</strong>
        <p>${esc(text)}</p>
        <div class="as-actions">
          <button type="button" class="as-btn" data-act="to-form"><i class="fa-solid fa-sliders"></i>Zurück zum Fragebogen</button>
          <button type="button" class="as-btn as-btn--primary" data-act="show-drafts"><i class="fa-solid fa-folder-open"></i>Entwürfe öffnen</button>
        </div>
      </div>`;
    }
  }

  function headline() {
    if (state.step === "form" && state.formTab === "drafts") return "Entwürfe";
    if (state.step === "form") return isMemo ? "Ansprache" : "LinkedIn-Asset";
    if (state.step === "draft") return state.busy ? "Entwurf wird erzeugt" : "Entwurf";
    return "Bearbeiten";
  }

  function stepItem(index, label, key) {
    const order = ["form", "draft", "edit"];
    const current = order.indexOf(state.step);
    const own = order.indexOf(key);
    let stateName = own === current ? "active" : own < current ? "done" : "todo";
    if (key === "form" && state.formTab === "drafts" && state.step === "form") stateName = "todo";
    // Ein fertiger Entwurf ist offen: zurueck in den Fragebogen fuehrt nirgends hin.
    const fragebogenGesperrt = key === "form" && state.assetId && state.step !== "form" && !state.busy;
    if (fragebogenGesperrt) return `<li data-state="todo" class="is-gesperrt" aria-disabled="true"><b>${index}</b>${esc(label)}</li>`;
    const erreichbar = key === "form"
      || (key === "draft" && (state.payload || state.busy))
      || (key === "edit" && state.payload && !state.busy);
    const ziel = { form: "to-form", draft: "to-draft", edit: "to-edit" }[key];
    const act = erreichbar && !(own === current && state.formTab !== "drafts") ? ` data-act="${ziel}"` : "";
    return `<li data-state="${stateName}"${act}><b>${index}</b>${esc(label)}</li>`;
  }

  function draftsTabHtml() {
    const n = Array.isArray(state.drafts) ? state.drafts.length : 0;
    const on = state.formTab === "drafts" && state.step === "form";
    return `<button type="button" class="as-rail-tab${on ? " is-on" : ""}" data-act="show-drafts"${on ? ` aria-current="page"` : ""}>
      <b><i class="fa-regular fa-folder-open"></i></b>
      Entwürfe${n ? ` (${n})` : ""}
    </button>`;
  }

  function topActions() {
    return `<button type="button" class="as-btn as-btn--icon as-close" data-act="close-popup" aria-label="Schließen"><i class="fa-solid fa-xmark"></i></button>`;
  }

  /** Beim direkten Oeffnen: dieselbe Karte wie der fertige Entwurf, leer, mit Ladekreis. */
  function oeffnetHtml() {
    if (isMemo) return `<div class="as-work as-work--feed"><div class="as-oeffnet-seite"><div class="roots-loader"></div></div></div>`;
    return `<div class="as-work as-work--feed" data-kind="linkedin" role="status" aria-label="Entwurf wird geöffnet">
      <article class="as-linkedin-post as-linkedin-post--laedt">
        <div class="as-linkedin-col">
          <header class="as-linkedin-head">
            <span class="as-linkedin-avatar as-linkedin-avatar--person as-skel"></span>
            <span class="as-linkedin-byline" style="gap:6px"><span class="as-skel" style="width:140px;height:12px"></span><span class="as-skel" style="width:80px;height:9px"></span></span>
          </header>
          <div class="as-linkedin-caption" style="display:flex; align-items:center; justify-content:center;"><div class="roots-loader"></div></div>
          <footer class="as-linkedin-actions" aria-hidden="true">
            <span class="as-linkedin-action"><i class="fa-regular fa-thumbs-up"></i>Gefällt mir</span>
            <span class="as-linkedin-action"><i class="fa-regular fa-comment-dots"></i>Kommentieren</span>
            <span class="as-linkedin-action"><i class="fa-solid fa-retweet"></i>Teilen</span>
            <span class="as-linkedin-action"><i class="fa-regular fa-paper-plane"></i>Senden</span>
          </footer>
        </div>
        <div class="as-stagearea as-stagearea--linkedin"><div class="as-oeffnet-bild"><div class="roots-loader"></div></div></div>
      </article>
    </div>`;
  }

  /** Privat: rechts derselbe LinkedIn-Beitrag wie im Entwurf, mit Beispiel-Caption und Stilbild. */
  function privatFormVorschauHtml() {
    const kopf = state.ich || {};
    const avatar = kopf.avatar_url ? `<span class="as-linkedin-avatar as-linkedin-avatar--person"><img src="${attr(kopf.avatar_url)}" alt="" referrerpolicy="no-referrer"></span>` : '<span class="as-linkedin-avatar as-skel"></span>';
    return `<div class="as-split2-prev as-split2-prev--li">
      <span class="as-prev-label">Vorschau</span>
      <article class="as-linkedin-post as-linkedin-post--form">
        <header class="as-linkedin-head">${avatar}<span class="as-linkedin-byline"><strong>${esc(kopf.name || "")}</strong><small>Gerade eben · <i class="fa-solid fa-earth-europe"></i></small></span></header>
        <div class="as-linkedin-caption" data-captionhost="feed">${captionPreviewHtml(true)}</div>
        <div class="as-stagearea as-stagearea--linkedin">${privatStilBildHtml()}</div>
      </article>
    </div>`;
  }

  function privatStilBildHtml() {
    const stil = (state.bildStile || []).find((st) => st.id === (state.answers.bild_stil || BILDSTIL_START));
    const src = stil?.vorschau?.[0];
    return src ? `<img class="as-form-stilbild" src="${attr(src)}" alt="">` : '<div class="roots-loader" style="min-height:0;padding:0"></div>';
  }

  function stepContent() {
    if (state.oeffnet) return oeffnetHtml();
    // Entwurfsliste: die Fragebogen-Vorschau daneben zeigt nichts davon.
    if (state.step === "form" && state.formTab === "drafts") {
      return `<div class="as-split2 as-split2--liste"><div class="as-split2-form">${draftsHtml()}</div></div>`;
    }
    // Erst zeichnen, wenn Rechte, Vorlagen und Tone of Voice da sind; sonst
    // erscheint kurz der ROOTS-Fragebogen und springt dann auf Privat um.
    if (state.step === "form" && !isMemo && !(state.designsGeladen && state.toneGeladen)) {
      state.formWartet = true;
      return `<div class="as-split2 as-split2--liste"><div class="as-split2-form" style="display:grid;place-items:center;min-height:50vh"><div class="roots-loader"></div></div></div>`;
    }
    if (state.step === "form") {
      // Links entscheiden, rechts sofort sehen. Die Vorschau ist dieselbe
      // Vorlage wie das spaetere Asset, nur mit Platzhaltertext.
      return `<div class="as-split2">
        <div class="as-split2-form">${state.formTab === "drafts" ? draftsHtml() : formHtml()}</div>
        ${!isMemo && state.answers.profile === "private" ? privatFormVorschauHtml() : `<div class="as-split2-prev">
          ${isMemo ? "" : `<span class="as-prev-label">Vorschau</span>`}
          <div class="as-prev-host">
            <div class="as-pagehost">
              <div class="as-prev-big" data-kind="${isMemo ? "memo" : "linkedin"}" data-livepreview>${livePreviewGemerkt()}</div>
              <button type="button" class="as-fs-btn" data-act="toggle-fs" aria-label="Vollbild"><i class="fa-solid fa-expand"></i></button>
            </div>
          </div>
          <div data-captionhost>${captionPreviewHtml()}</div>
        </div>`}
      </div>`;
    }
    if (state.step === "draft") {
      if (state.busy) return ladeanzeigeHtml();
      if (state.error) {
        // Der Servertext ist die einzige belastbare Auskunft und steht deshalb
        // wortwoertlich da, nicht hinter einer Sammelmeldung.
        // Reisst nur die Leitung, laeuft der Auftrag auf dem Server weiter.
        // „Erneut versuchen" wuerde daneben einen zweiten starten.
        const weiterlaeuft = state.leftRunning && state.assetId;
        return `<div class="as-error">
          <strong>${weiterlaeuft ? "Die Verbindung ist abgerissen" : "Der Entwurf konnte nicht erzeugt werden"}</strong>
          <p>${esc(fehlerKlartext(state.error))}</p>
          <div class="as-actions">
            <button type="button" class="as-btn" data-act="to-form"><i class="fa-solid fa-sliders"></i>Zurück zum Fragebogen</button>
            ${weiterlaeuft
              ? `<button type="button" class="as-btn as-btn--primary" data-act="show-drafts"><i class="fa-solid fa-folder-open"></i>Entwürfe öffnen</button>`
              : `<button type="button" class="as-btn as-btn--primary" data-act="generate"><i class="fa-solid fa-rotate-right"></i>Erneut versuchen</button>`}
          </div>
        </div>`;
      }
      if (isMemo) {
        return `<div class="as-work" data-kind="memo">
          <div class="as-stagearea" data-stagearea></div>
        </div>`;
      }
      return linkedinDraftHtml();
    }
      return `<div class="as-work" data-kind="${isMemo ? "memo" : "linkedin"}">
      <div class="as-stagearea" data-stagearea></div>
      ${inspectorHtml()}
    </div>`;
  }

  /** Der Tonfall floss ein, wenn die Caption mit „KI + Tone of Voice“ und einem
   *  hinterlegten Tonfall entstand. Beides friert der Server in answers ein. */
  /** Gleicher Fingerabdruck wie captionFingerabdruck im Server. */
  function captionFingerabdruck(text) {
    let h = 5381;
    for (const z of String(text || "")) h = ((h * 33) ^ (z.codePointAt(0) || 0)) >>> 0;
    return h.toString(16);
  }

  /** Befunde der Gegenpruefung, solange die Caption noch die gepruefte ist. */
  function offeneCaptionBefunde() {
    const p = state.captionPruefung;
    if (!p || p.status !== "auffaellig" || !Array.isArray(p.befunde)) return [];
    return p.fingerabdruck === captionFingerabdruck(state.postText || "") ? p.befunde : [];
  }

  /** Gruen: im eigenen Tone of Voice und geprueft. Rot: nach der Reparatur
   *  bleiben deutliche Abweichungen. Ohne Tone of Voice keine Pill. */
  function tonPillHtml() {
    if (!state.toneGenutzt) return "";
    const befunde = offeneCaptionBefunde();
    if (befunde.length) {
      return `<button type="button" class="as-tone-pill is-off" data-act="caption-info" title="${attr(befunde.join("\n"))}"><i class="fa-solid fa-triangle-exclamation"></i> Tone of Voice</button>`;
    }
    return '<span class="as-tone-pill is-ok"><i class="fa-solid fa-check"></i> Tone of Voice</span>';
  }

  function toneGenutzt(answers) {
    if (!answers || typeof answers !== "object") return null;
    return answers.caption_mode === "ai_tone" && Boolean(String(answers.tone_of_voice || "").trim());
  }

  /** Der fertige Entwurf orientiert sich an der Hierarchie eines LinkedIn-Posts,
   *  bleibt aber als ROOTS-Karte klar Teil des Signal Layers. */
  function linkedinDraftHtml() {
    const privat = state.answers.profile === "private";
    const name = privat
      ? ((state.autor || state.ich).name || state.chrome.footer_left || "")
      : "ROOTS Consultants";
    const rolle = privat ? "" : "Brand Strategy Consultants";
    const kopf = state.autor || state.ich;
    const logo = privat && kopf.avatar_url ? kopf.avatar_url : (state.chrome.logo || state.logo || LOGO_PATH);
    const avatarKlasse = privat && kopf.avatar_url ? " as-linkedin-avatar--person" : "";
    // Privat ohne Profilbild: Initialen statt ROOTS-Logo.
    const initialen = String(name || "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
    const avatarHtml = privat && !kopf.avatar_url
      ? `<span class="as-linkedin-avatar as-linkedin-avatar--person as-linkedin-avatar--ini">${esc(initialen)}</span>`
      : `<span class="as-linkedin-avatar${avatarKlasse}"><img src="${attr(logo)}" alt="" referrerpolicy="no-referrer"></span>`;
    const tonPill = state.assetId
      ? `<span class="as-knopfgruppe"><button type="button" class="as-info-knopf" data-act="copy-post" title="Für LinkedIn kopieren" aria-label="Caption für LinkedIn kopieren"><i class="fa-regular fa-copy"></i></button><button type="button" class="as-info-knopf" data-act="caption-info" title="Infos zur Caption" aria-label="Infos zur Caption"><i class="fa-solid fa-circle-info"></i></button></span>`
      : "";
    const bildKnopf = privat && state.assetId && state.answers.asset_type !== "carousel"
      ? (privatBildSrc() ? '<span class="as-knopfgruppe as-knopfgruppe--bild"><button type="button" class="as-info-knopf" data-act="bild-info" title="Infos zum Visual" aria-label="Infos zum Visual"><i class="fa-solid fa-circle-info"></i></button></span>' : "")
      : "";
    return `<div class="as-work as-work--feed" data-kind="linkedin">
      <article class="as-linkedin-post" aria-label="LinkedIn-Vorschau">
        <div class="as-linkedin-col">
          <header class="as-linkedin-head">
            ${avatarHtml}
            <span class="as-linkedin-byline"><strong>${esc(name)}</strong>${rolle ? `<span>${esc(rolle)}</span>` : ""}<small>Gerade eben · <i class="fa-solid fa-earth-europe"></i></small></span>
            ${tonPillHtml()}${tonPill}
          </header>
          <div class="as-linkedin-caption" data-captionhost="feed">${captionPreviewHtml(true)}</div>
          <footer class="as-linkedin-actions" aria-hidden="true">
            <span class="as-linkedin-action"><i class="fa-regular fa-thumbs-up"></i>Gefällt mir</span>
            <span class="as-linkedin-action"><i class="fa-regular fa-comment-dots"></i>Kommentieren</span>
            <span class="as-linkedin-action"><i class="fa-solid fa-retweet"></i>Teilen</span>
            <span class="as-linkedin-action"><i class="fa-regular fa-paper-plane"></i>Senden</span>
          </footer>
        </div>
        <div class="as-stagearea-wrap">${bildKnopf}<div class="as-stagearea as-stagearea--linkedin" data-stagearea></div></div>
      </article>
    </div>`;
  }

  /** Die Caption gehoert zum Beitrag: im Fragebogen unter die Vorschau, im
   *  fertigen Entwurf wie bei LinkedIn oberhalb des Assets. */
  function captionPreviewHtml(feed = false) {
    if (isMemo) return "";
    const privatForm = state.step === "form" && state.answers.profile === "private";
    const text = state.step === "form"
      ? (state.answers.caption === "custom" ? String(state.answers.caption_text || "")
        : privatForm && state.answers.caption === "ai_tone" ? String(state.toneBeispiel || "")
        : privatForm ? BEISPIEL_OHNE_TON : "")
      : String(state.postText || "");
    if (!text.trim()) return "";
    // Wie bei LinkedIn: erst drei Zeilen, dann "… mehr" fuer den ganzen Text.
    if (feed && privatForm) {
      const lang = text.split("\n").length > 3 || text.length > 220;
      return `<p class="as-linkedin-copy${lang && !state.captionAuf ? " is-kurz" : ""}">${esc(text)}</p>${lang ? `<button type="button" class="as-li-mehr" data-act="caption-mehr">${state.captionAuf ? "weniger anzeigen" : "… mehr"}</button>` : ""}`;
    }
    if (feed) return `<p class="as-linkedin-copy">${esc(text)}</p>`;
    return `<div class="as-caption">
      <span class="as-caption-head">Caption</span>
      <p>${esc(text)}</p>
    </div>`;
  }

  function zeichneCaption() {
    shell.querySelectorAll("[data-captionhost]").forEach((host) => {
      host.innerHTML = captionPreviewHtml(host.getAttribute("data-captionhost") === "feed");
    });
  }

  /* ── Schritt 1: Fragebogen ── */

  /** Grosse Vorschau rechts. Dieselbe Vorlage wie das Ergebnis, kein Modellaufruf. */
  function livePreviewHtml() {
    if (isMemo) {
      if (state.answers.memo_track === "cmo100") {
        return `<div class="as-prev-empty">
          <i class="fa-solid fa-hourglass-half"></i>
          <b>100 Tage CMO</b>
          <span>Noch in Ausarbeitung, kein Executive Memo</span>
        </div>`;
      }
      if (state.prevIndex >= MEMO_SEITEN) state.prevIndex = 0;
      const html = markiereMemoSeiten(memoHtml(applyFormImages(demoMemo()), false));
      return `<span class="as-prev-scale">${html}</span><div data-prevnav>${blaetterNavHtml()}</div>`;
    }
    const carousel = state.answers.asset_type === "carousel";
    const dunkel = state.answers.look === "dunkel";
    if (carousel) {
      const arten = fragebogenCarouselVarianten();
      if (state.prevIndex < 0 || state.prevIndex >= arten.length) state.prevIndex = 0;
      const variante = arten[state.prevIndex];
      return `<span class="as-prev-scale">${slideHtml(demoSlide(variante), false)}</span>${blaetterNavHtml()}`;
    }
    const schrittVorschau = state.stepKey === "design"
      ? (dunkel ? "U2" : "U1")
      : state.stepKey === "asset_type"
        ? (dunkel ? "A" : "B")
        : "";
    const variante = schrittVorschau || state.answers.variant;
    if (!variante || variante === "auto" || !VARIANT_KEYS.includes(variante)) return platzhalterHtml();
    return `<span class="as-prev-scale">${slideHtml(demoSlide(variante), false)}</span>${blaetterNavHtml()}`;
  }

  /** Reale Folienfolge fuer die Fragebogen-Vorschau. Bei eigener Auswahl zeigt
   *  sie sofort Titel, aktuelle Inhaltsfolge und Ende. Bei KI-Auswahl simuliert
   *  sie die gewaehlte Anzahl mit passenden hellen oder dunklen Vorlagen. */
  function fragebogenCarouselVarianten() {
    const dunkel = state.answers.look === "dunkel";
    const cover = dunkel ? "U2" : "U1";
    const ende = dunkel ? "U4" : "U3";
    const pool = dunkel ? ["A", "H", "S2", "D", "S4", "J"] : ["B", "E", "F", "G", "I", "L", "S1", "S3", "T3", "T6"];
    if (state.answers.slide_mix === "custom") {
      const inhalte = inhaltsArten();
      return [
        state.answers.slide_cover || cover,
        ...(inhalte.length ? inhalte : pool.slice(0, 2)),
        state.answers.slide_end || ende,
      ];
    }
    const ziel = Math.min(12, Math.max(3, carouselRequestedSlides(state.answers) || 8));
    return [cover, ...Array.from({ length: ziel - 2 }, (_v, i) => pool[i % pool.length]), ende];
  }

  function blaetterAnzahl() {
    if (isMemo) return MEMO_SEITEN;
    if (state.step === "form") {
      return state.answers.asset_type === "carousel" ? fragebogenCarouselVarianten().length : 1;
    }
    return Math.max(1, state.slides.length);
  }

  function blaetterNavHtml() {
    const n = blaetterAnzahl();
    if (n <= 1) return "";
    const wort = isMemo ? "Seite" : "Slide";
    return `<div class="as-prev-nav">
      <button type="button" data-act="prev-back" aria-label="Zurück"><i class="fa-solid fa-chevron-left"></i></button>
      <span>${wort} ${state.prevIndex + 1} von ${n}</span>
      <button type="button" data-act="prev-fwd" aria-label="Weiter"><i class="fa-solid fa-chevron-right"></i></button>
    </div>`;
  }

  function markiereMemoSeiten(html) {
    let n = 0;
    return html.replace(/class="em-page/g, () => (n++ === 0 ? 'class="em-page' : 'class="em-page is-off'));
  }

  /** Nur die aktuelle Memo-Seite ist sichtbar, damit die Bühne eine A4-Seite misst. */
  function zeigeAktiveMemoSeite(wurzel = shell) {
    if (!isMemo || !wurzel) return;
    const seiten = [...wurzel.querySelectorAll(".em-page")];
    if (!seiten.length) return;
    if (state.prevIndex < 0 || state.prevIndex >= seiten.length) state.prevIndex = 0;
    seiten.forEach((seite, i) => seite.classList.toggle("is-off", i !== state.prevIndex));
  }

  function legeMemoSeiteMass(stage) {
    if (!stage?.classList.contains("as-stage--memo")) return;
    stage.style.width = "210mm";
    stage.style.height = "297mm";
  }

  function zeigeAktiveFolie() {
    if (isMemo) {
      zeigeAktiveMemoSeite();
      return;
    }
    const frames = [...shell.querySelectorAll("[data-stagearea] > .as-frame")];
    if (!frames.length) return;
    if (state.prevIndex < 0 || state.prevIndex >= frames.length) state.prevIndex = 0;
    frames.forEach((frame, i) => frame.classList.toggle("is-off", i !== state.prevIndex));
  }

  function aktualisiereBlaetterLabel() {
    const n = blaetterAnzahl();
    const wort = isMemo ? "Seite" : "Slide";
    shell.querySelectorAll(".as-prev-nav span").forEach((el) => {
      el.textContent = `${wort} ${state.prevIndex + 1} von ${n}`;
    });
  }

  /**
   * Die Abschnitte kommen vom Auftrag selbst: er schreibt seinen Stand auf die
   * Zeile, das Studio liest ihn beim Abfragen. Ein Durchblaettern nach der Uhr
   * behauptet einen Fortschritt, den niemand kennt.
   */
  const ABSCHNITTE = [
    ["lesen", "fa-file-lines", "Signal und Artikel werden gelesen"],
    ["recherchieren", "fa-magnifying-glass", "Benchmarks und Marktzahlen werden recherchiert"],
    ["modell", "fa-brain", isMemo ? "Das Modell entwickelt die Ansprache" : "Das Modell schreibt Titel und Kernaussage"],
    ["pruefen", "fa-list-check", isMemo ? "Entwurf wird gegen das Referenzmemo geprüft" : "Belege und Längen werden geprüft"],
    ["bilder", "fa-image", "Bilder werden gesucht und geprüft"],
    ["caption", "fa-feather", "Die Caption wird im Tone of Voice geschrieben und geprüft"],
    ["fuellen", "fa-wand-magic-sparkles", "Die Vorlage wird gefüllt"],
  ];

  /** Modell, das gerade schreibt: aus dem Auftrag, sonst aus dem letzten Ereignis mit Modell. */
  function laufModell(event) {
    const rows = Array.isArray(state.laufLog) ? state.laufLog : [];
    if (event) {
      for (let i = rows.length - 1; i >= 0; i -= 1) {
        if (rows[i]?.event === event && rows[i]?.model) return modellName(rows[i].model);
      }
    }
    return modellName(state.laufModell || "");
  }

  /** Der Hauptsatz unter dem Symbol, mit dem Modell, das diesen Schritt gerade macht. */
  function abschnittText(key, standard) {
    if (key === "recherchieren") {
      const modell = laufModell("research_start");
      return modell && modell !== laufModell() ? `${modell} recherchiert Benchmarks und Marktzahlen` : standard;
    }
    if (key === "bilder") {
      const modell = laufModell("bilder_pruefung") || laufModell("bilder_suche");
      return modell ? `${modell} sucht und prüft die Bilder` : standard;
    }
    if (key === "caption") {
      // Welcher Schritt gerade laeuft, steht im letzten Start-Ereignis; das
      // Modell kommt aus dem Ereignis, nie aus einem festen Namen.
      const rows = Array.isArray(state.laufLog) ? state.laufLog : [];
      const start = [...rows].reverse().find((r) => /^(caption|tonfall|gegenpruefung|gegen_reparatur)/.test(String(r?.event || "")));
      const ev = String(start?.event || "");
      const modell = modellName(String(start?.model || ""));
      if (!modell) return standard;
      if (ev.startsWith("gegen_reparatur")) return `${modell} behebt die Abweichungen vom Tone of Voice`;
      if (ev.startsWith("gegenpruefung")) return `${modell} prüft die Caption gegen die Tone-of-Voice-Einstellungen`;
      if (ev.startsWith("tonfall")) return `${modell} überarbeitet typische KI-Muster`;
      return `${modell} schreibt die Caption im Tone of Voice`;
    }
    if (key === "modell") {
      const modell = laufModell();
      if (!modell) return standard;
      const offen = offenerModellAufruf(Array.isArray(state.laufLog) ? state.laufLog : []);
      if (offen?.call === "reparatur") {
        return isMemo ? `${modell} prüft den Entwurf und überarbeitet ihn` : `${modell} überarbeitet den Entwurf`;
      }
      return isMemo ? `${modell} schreibt den Entwurf` : `${modell} schreibt Titel und Kernaussage`;
    }
    return standard;
  }

  function laufMs() {
    if (state.ladeStart) return Math.max(0, Date.now() - state.ladeStart);
    return 0;
  }

  function restMs() {
    return assetEtaRemainingMs({
      kind: isMemo ? "memo" : "linkedin",
      answers: state.answers || {},
      stage: state.ladeAbschnitt || "lesen",
      runLog: state.laufLog,
      elapsedMs: laufMs(),
      stages: assetEtaStagesFromLog(state.laufLog),
      forecastMs: state.forecastMs,
    });
  }

  function ladeFortschritt() {
    return assetEtaProgressPct(laufMs(), restMs());
  }

  function ladeEtaText() {
    return assetEtaLabel(restMs());
  }

  function laufEreignisText(entry) {
    const event = String(entry?.event || "");
    const phase = String(entry?.phase || "");
    const model = modellName(String(entry?.model || "")) || modellName(state.laufModell || "");
    const chars = Number(entry?.chars || 0);
    const thinking = Number(entry?.thinking_chars || 0);
    const zahl = (n) => n.toLocaleString("de-DE");
    // Tokens stehen erst fest, wenn ein Schritt fertig ist: Perplexity liefert
    // die Antwort am Stueck, ohne laufenden Zaehler.
    const tokens = Number(entry?.tokens || 0);
    const denken = Number(entry?.thinking || 0);
    const tok = tokens > 0 ? ` · ${zahl(tokens)} Tokens${denken > 0 ? `, davon ${zahl(denken)} Denken` : ""}` : "";
    if (event === "pulse") {
      if (phase === "thinking") {
        return thinking
          ? `${model || "Das Modell"} denkt … ${zahl(thinking)} Zeichen Begründung`
          : `${model || "Das Modell"} denkt`;
      }
      if (phase === "writing") {
        return chars
          ? `${model || "Das Modell"} schreibt … ${zahl(chars)} Zeichen`
          : `${model || "Das Modell"} schreibt`;
      }
      if (phase === "search") {
        return chars
          ? `${model || "Websuche"}: ${zahl(chars)} Zeichen gefunden`
          : `${model || "Das Modell"} sucht im Web`;
      }
      if (phase === "headers") return `${model || "Das Modell"} hat die Verbindung geöffnet`;
      return `${model || "Das Modell"} sendet`;
    }
    if (event === "start") return "Auftrag gestartet";
    if (event === "stage") {
      const name = String(entry.stage || "");
      if (name === "recherchieren") return "Recherche gestartet";
      if (name === "modell") return "Schreiben gestartet";
      if (name === "pruefen") return "Belege werden geprüft";
      if (name === "bilder") return "Logos werden gesucht";
      if (name === "fuellen") return "Vorlage wird gefüllt";
      return "Nächster Schritt";
    }
    if (event === "model_start") return "Modellaufruf gestartet";
    if (event === "model_ok") return `${model || "Das Modell"}: Entwurf angekommen${tok}`;
    if (event === "research_start") return `${model || "Das Modell"} recherchiert per Websuche`;
    if (event === "handoff") return "Prüfung läuft in einem neuen Schritt weiter";
    if (/^(caption_start|gegenpruefung(_\d)?_start|gegen_reparatur(_\d)?_start|tonfall_start)$/.test(event)) {
      const was = event.startsWith("caption") ? "schreibt die Caption" : event.startsWith("gegenpruefung") ? "prüft gegen den Tone of Voice" : event.startsWith("tonfall") ? "überarbeitet KI-Muster" : "behebt Abweichungen";
      return `${model || "Das Modell"} ${was}`;
    }
    if (event === "caption_schritt") return entry.behalten ? "Caption aus dem Entwurf bleibt" : `Caption geschrieben · ${zahl(Number(entry.zeichen || 0))} Zeichen`;
    if (/^gegenpruefung(_\d)?$/.test(event)) return entry.fehler ? "Gegenprüfung nicht möglich" : Number(entry.n || 0) ? `${zahl(Number(entry.n))} Abweichungen gefunden` : "Gegenprüfung ohne Befund";
    if (event === "retry_model") return "Schreiben wird in einem neuen Schritt wiederholt";
    if (event === "finish_start") return "Belege und Längen werden geprüft";
    if (event === "payload_ok") return "Entwurf ist geprüft";
    if (event === "model_call") {
      const anlauf = Number(entry.attempt || 1);
      const was = entry.call === "reparatur"
        ? (isMemo ? "prüft den Entwurf und überarbeitet ihn" : "überarbeitet den Entwurf")
        : "schreibt den Entwurf";
      return `${model || "Das Modell"} ${was}${anlauf > 1 ? ` (Anlauf ${anlauf})` : ""}`;
    }
    if (event === "repair") return "Entwurf wird überarbeitet";
    if (event === "repair_ok") return `${model || "Das Modell"}: ${isMemo ? "Kritik und Überarbeitung" : "Überarbeitung"} angekommen${tok}`;
    if (event === "repair_fail") return entry.retry ? "Überarbeitung wird wiederholt" : "Überarbeitung fehlgeschlagen, erster Entwurf bleibt";
    if (event === "model_fail") return entry.retry ? "Verbindung abgerissen, neuer Anlauf" : "";
    if (event === "wait_kick") return "Abfrage läuft in einem neuen Schritt weiter";
    if (event === "model_abandoned") return "Keine Antwort, Auftrag beendet";
    if (event === "images_defer") return "Logos folgen in einem neuen Schritt";
    if (event === "benchmarks_ok") {
      const names = Array.isArray(entry.names) ? entry.names.filter(Boolean).join(", ") : "";
      return names ? `Benchmarks: ${names}${tok}` : `Benchmarks gefunden${tok}`;
    }
    if (event === "benchmarks_review") return `Benchmarks geprüft${entry.ok === false ? ", einer wird ersetzt" : ""}${tok}`;
    if (event === "benchmarks_user") return "Eigene Benchmarks übernommen";
    if (event === "markt_ok") return `${Number(entry.kpis || 0)} Marktzahlen aus ${Array.isArray(entry.herausgeber) ? entry.herausgeber.length : 0} Quellen${tok}`;
    if (event === "markt_skip") return "Marktzahlen nur aus dem Artikel";
    if (event === "benchmarks_fern") return `Zu weit weg vom Markt, neu gesucht: ${(Array.isArray(entry.names) ? entry.names : []).join(", ")}`;
    if (event === "bilder_suche") return `Bildsuche · Runde ${Number(entry.runde || 1)}: ${(Array.isArray(entry.slots) ? entry.slots : []).map(bildName).join(", ")}`;
    if (event === "bilder_pruefung") {
      return Number(entry.kandidaten || 0)
        ? `${model || "Das Modell"} prüft ${Number(entry.kandidaten)} Bilder, ${Number(entry.angenommen || 0)} passen${tok}`
        : `Runde ${Number(entry.runde || 1)}: keine brauchbaren Bilder gefunden`;
    }
    if (event === "bild_gewaehlt") return `Bild für ${bildRahmen(entry.key)} gewählt · ${Number(entry.score || 0)}/10${entry.quelle ? ` · ${entry.quelle}` : ""}`;
    if (event === "bilder_zeit") return "Bildsuche beendet, die Zeit reicht für keine weitere Runde";
    if (event === "bild_rueckfall") return `Bild für ${bildRahmen(entry.key)} über den Rückfallweg${entry.quelle ? ` · ${entry.quelle}` : ""}${entry.score ? ` · ${Number(entry.score)}/10` : ""}`;
    if (event === "bild_rueckfall_leer") return `Kein passendes Bild für ${bildRahmen(entry.key)} gefunden`;
    if (event === "benchmarks_ohne_logo") return `Zu unbekannt, kein Logo auffindbar: ${(Array.isArray(entry.names) ? entry.names : []).join(", ")}`;
    if (event === "logo_pruefung") {
      return Number(entry.kandidaten || 0)
        ? `${model || "Das Modell"} prüft ${Number(entry.kandidaten)} Logos, ${Number(entry.angenommen || 0)} passen${tok}`
        : "Keine Logos zum Prüfen gefunden";
    }
    if (event === "logo_source") {
      const woher = {
        speicher: "aus dem Speicher",
        registry: "aus der Registry",
        sicht: `geprüft · ${Number(entry.score || 0)}/10`,
        ungeprueft: "ohne Prüfung übernommen",
      }[String(entry.source || "")];
      return woher ? `Logo${entry.name ? ` ${entry.name}` : ""} ${woher}` : "";
    }
    if (event === "logo_abgelehnt") return `Kein sicheres Logo für ${entry.name || "einen Benchmark"} gefunden`;
    if (event === "logo_zeit") return "Logoprüfung beendet, die Zeit reicht für keine weitere Runde";
    if (event === "bilder_nachgezogen") return "Bilder gesichert";
    if (event === "bilder_sicht_fertig") return `${Number(entry.gewaehlt || 0)} Bilder geprüft und gesetzt`;
    if (event === "image_start") return "Logo wird gesucht";
    if (event === "images_done") return "Logos gefunden";
    if (event === "done") return "Entwurf steht";
    return "";
  }

  // Der offene pg_net-Aufruf: weder Ende noch neuer Anlauf danach.
  function offenerModellAufruf(rows) {
    for (let i = rows.length - 1; i >= 0; i -= 1) {
      if (rows[i]?.event !== "model_call") continue;
      const id = String(rows[i].request_id ?? "");
      const zu = rows.slice(i + 1).some((row) => ["model_ok", "model_fail", "repair_ok", "repair_fail", "model_abandoned"]
        .includes(String(row?.event || "")) && String(row?.request_id ?? "") === id);
      return zu ? null : rows[i];
    }
    return null;
  }

  /** Ereignisse, nach denen nichts mehr laeuft: an ihnen stehen keine Ladepunkte. */
  const LAUF_ENDE = new Set(["done", "error", "model_abandoned", "payload_ok"]);

  function laufLogZeilen() {
    const rows = Array.isArray(state.laufLog) ? state.laufLog : [];
    const offen = offenerModellAufruf(rows);
    const visible = [];
    for (let i = rows.length - 1; i >= 0 && visible.length < 8; i -= 1) {
      let text = laufEreignisText(rows[i]);
      if (text && rows[i] === offen && Number(state.ladeStart) > 0) {
        const seit = Math.max(0, Date.now() - Number(state.ladeStart) - Number(offen.t || 0));
        if (seit >= 300_000) text += " · dauert länger als üblich";
      }
      if (!text) continue;
      const sek = Math.max(0, Math.round(Number(rows[i]?.t || 0) / 1000));
      visible.push({ sek, text, row: rows[i] });
    }
    visible.reverse();
    // Genau ein Schritt laeuft: der offene Modellaufruf, sonst der juengste.
    if (state.busy && visible.length) {
      const laufend = offen ? visible.find((item) => item.row === offen) : visible[visible.length - 1];
      if (laufend && !LAUF_ENDE.has(String(laufend.row?.event || ""))) laufend.live = true;
    }
    return visible;
  }

  /** Name eines Bildplatzes, wie er im Fragebogen heisst: Benchmark 1, Hebel 2, Titelbild. */
  function bildName(key) {
    const wert = String(key || "");
    if (wert === "cover") return "Titelbild";
    if (wert === "insight") return "Befund";
    const treffer = /^(potentials|benchmarks)\.(\d+)$/.exec(wert);
    if (treffer) return `${treffer[1] === "potentials" ? "Hebel" : "Benchmark"} ${Number(treffer[2]) + 1}`;
    return wert;
  }

  function bildRahmen(key) {
    const name = bildName(key);
    if (name === "Titelbild") return "das Titelbild";
    if (name === "Befund") return "den Befund";
    return name;
  }

  const LADEPUNKTE = `<span class="as-dots" aria-hidden="true"><i></i><i></i><i></i></span>`;

  function laufLogHtml(zeilen) {
    return `<ul class="as-load-log">${zeilen.map((item) => `<li${item.live ? ' class="is-live"' : ""}><b>${item.sek} s</b><span>${esc(item.text)}${item.live ? LADEPUNKTE : ""}</span></li>`).join("")}</ul>`;
  }

  function ladeanzeigeHtml() {
    const i = Math.max(0, ABSCHNITTE.findIndex(([key]) => key === state.ladeAbschnitt));
    const [key, icon, standard] = ABSCHNITTE[i];
    const text = abschnittText(key, standard);
    const pct = ladeFortschritt();
    const log = laufLogZeilen();
    return `<div class="as-load" role="status" aria-live="polite">
      <div class="as-load-icon"><i class="fa-solid ${icon}"></i></div>
      <p class="as-load-text">${esc(text)}</p>
      <div class="as-load-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Schritt ${i + 1} von ${ABSCHNITTE.length}">
        <span class="as-load-bar-fill" style="width:${pct}%"></span>
      </div>
      <p class="as-load-eta"><i class="fa-solid fa-hourglass-half" aria-hidden="true"></i><span data-eta-text>${esc(ladeEtaText())}</span></p>
      ${log.length ? laufLogHtml(log) : ""}
      <div class="as-load-actions">
        <button type="button" class="as-pill" data-act="leave-generate">Im Hintergrund</button>
        <button type="button" class="as-pill as-pill-danger" data-act="cancel-generate">Abbrechen</button>
      </div>
    </div>`;
  }

  /** Balken und Restzeit laufen von selbst. Den Abschnitt meldet der Auftrag. */
  function ladeTaktStart(neu = false) {
    ladeTaktStop();
    if (neu) {
      state.ladeStart = Date.now();
      state.ladeAbschnitt = "lesen";
      state.laufLog = [];
      state.updatedAt = "";
    } else if (!state.ladeStart) {
      state.ladeStart = Date.now();
    }
    state.ladeUhr = window.setInterval(() => {
      if (!state.busy) { ladeTaktStop(); return; }
      const fill = shell.querySelector(".as-load-bar-fill");
      const bar = shell.querySelector(".as-load-bar");
      const eta = shell.querySelector("[data-eta-text]");
      const pct = ladeFortschritt();
      if (fill) fill.style.width = `${pct}%`;
      if (bar) bar.setAttribute("aria-valuenow", String(pct));
      if (eta) eta.textContent = ladeEtaText();
    }, 200);
  }

  function ladeTaktStop() {
    if (state.ladeUhr) window.clearInterval(state.ladeUhr);
    state.ladeUhr = 0;
  }

  /** Gemeldeter Abschnitt uebernehmen und die Anzeige tauschen. */
  function ladeAbschnittSetzen(name) {
    // "fertig" und alles Unbekannte werden ignoriert: sonst faende findIndex
    // nichts und die Anzeige sprang kurz vor dem Ergebnis auf Schritt eins.
    if (!name || name === state.ladeAbschnitt) return;
    if (!ABSCHNITTE.some(([key]) => key === name)) return;
    state.ladeAbschnitt = name;
    const box = shell.querySelector(".as-load");
    if (box) box.outerHTML = ladeanzeigeHtml();
  }

  function uebernehmeLaufstand(row) {
    if (!row || typeof row !== "object") return;
    if (Array.isArray(row.run_log)) state.laufLog = row.run_log;
    if (row.model) state.laufModell = String(row.model);
    if (row.updated_at) state.updatedAt = String(row.updated_at);
    if (Number(row.forecast_ms) > 0) state.forecastMs = Number(row.forecast_ms);
    const created = Date.parse(String(row.created_at || ""));
    if (Number.isFinite(created)) state.ladeStart = created;
    const stage = row.stage;
    if (stage && stage !== state.ladeAbschnitt && ABSCHNITTE.some(([key]) => key === stage)) {
      ladeAbschnittSetzen(stage);
      return;
    }
    const eta = shell.querySelector("[data-eta-text]");
    if (eta) eta.textContent = ladeEtaText();
    const fill = shell.querySelector(".as-load-bar-fill");
    const bar = shell.querySelector(".as-load-bar");
    const pct = ladeFortschritt();
    if (fill) fill.style.width = `${pct}%`;
    if (bar) bar.setAttribute("aria-valuenow", String(pct));
    const loadText = shell.querySelector(".as-load-text");
    const aktuell = ABSCHNITTE.find(([key]) => key === state.ladeAbschnitt);
    if (loadText && aktuell) loadText.textContent = abschnittText(aktuell[0], aktuell[2]);
    const logBox = shell.querySelector(".as-load-log");
    const zeilen = laufLogZeilen();
    const html = zeilen.length ? laufLogHtml(zeilen) : "";
    if (logBox) logBox.outerHTML = html || `<ul class="as-load-log"></ul>`;
    else if (html) {
      const etaNode = shell.querySelector(".as-load-eta");
      if (etaNode) etaNode.insertAdjacentHTML("afterend", html);
    }
  }

  /** Ruhiger Platzhalter statt einer geratenen Kachel. */
  function platzhalterHtml() {
    // Privat: die Vorschaubilder des Bildstils zeigen, wie das Visual aussehen wird.
    if (!isMemo && state.answers.profile === "private") {
      const stil = (state.bildStile || []).find((st) => st.id === (state.answers.bild_stil || BILDSTIL_START));
      const bilder = (stil?.vorschau || []).slice(0, 4);
      if (bilder.length) {
        return `<div class="as-prev-stil" style="width:1080px;height:1350px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto 1fr 1fr;gap:24px;padding:48px;background:#fff;box-sizing:border-box">
          <div style="grid-column:1/-1;font-weight:700;font-size:44px;color:#0f172a">${esc(stil.name)}</div>
          ${bilder.map((src) => `<img src="${attr(src)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:18px">`).join("")}
        </div>`;
      }
    }
    return `<div class="as-prev-empty">
      <i class="fa-solid fa-wand-magic-sparkles"></i>
      <b>Das Modell wählt das Layout</b>
      <span>Vorschau erscheint nach „Entwurf erzeugen"</span>
    </div>`;
  }

  /**
   * Vorschau des Memos: dieselbe vierseitige Vorlage mit demselben Feldsatz wie
   * das fertige Dokument. Jedes Feld, das die KI später füllt, steht auch hier,
   * damit die Vorschau nicht weniger zeigt als das Ergebnis. Die Zahlen sind
   * als Platzhalter gekennzeichnet: eine erfundene Quelle in der Vorschau wäre
   * von einer belegten nicht zu unterscheiden.
   */
  function demoMemo() {
    const gemini = state.answers.images !== "upload";
    const hint = (kind) => gemini
      ? `Unternehmenslogo für ${kind} (Worldvectorlogo, Website, Wikimedia).`
      : `Eigenes Bild hier zuschneiden, genau in den ${kind}-Platzhalter.`;
    const felder = previewMemoFelder(state.answers, company);
    return normalizeMemo(mitEigenenFeldern({
      ...felder,
      benchmarks: felder.benchmarks.map((eintrag) => ({ ...eintrag, image_hint: hint("Benchmark") })),
      potentials: felder.potentials.map((eintrag) => ({ ...eintrag, image_hint: hint("Potenzial") })),
    }));
  }


  /**
   * Legt die selbst geschriebenen Felder ueber den Platzhalterinhalt. Die
   * Vorschau zeigt dadurch beim Tippen schon das spaetere Dokument, und was
   * leer bleibt, steht weiter als Platzhalter da.
   */
  function mitEigenenFeldern(basis) {
    if (state.answers.storyline !== "custom" && state.answers.benchmarks !== "custom") return basis;
    const memo = { ...basis, kpis: [...(basis.kpis || [])], benchmarks: [...(basis.benchmarks || [])], potentials: [...(basis.potentials || [])] };
    // Eigene Benchmarks aus dem Fragebogen stehen sofort in der Vorschau.
    if (state.answers.benchmarks === "custom") {
      eigeneBenchmarks().forEach((eintrag, i) => {
        const vorhanden = memo.benchmarks[i] || {};
        memo.benchmarks[i] = {
          ...vorhanden,
          name: eintrag.name || vorhanden.name || "",
          text: eintrag.text || vorhanden.text || "",
          tag: eintrag.tag || vorhanden.tag || "",
        };
      });
    }
    for (const section of MEMO_SECTIONS) {
      for (const feld of section.fields) {
        const wert = memoFeldWert(feld.key).trim();
        if (!wert) continue;
        const kpi = /^kpi(\d)_(value|label|source)$/.exec(feld.key);
        if (kpi) {
          const i = Number(kpi[1]) - 1;
          memo.kpis[i] = { ...(memo.kpis[i] || {}), [kpi[2]]: wert };
          continue;
        }
        const bm = /^bm(\d)_(name|title|text|tag)$/.exec(feld.key);
        if (bm) {
          const i = Number(bm[1]) - 1;
          memo.benchmarks[i] = { ...(memo.benchmarks[i] || {}), [bm[2]]: wert };
          continue;
        }
        const pot = /^pot(\d)_(title|finding|potential)$/.exec(feld.key);
        if (pot) {
          const i = Number(pot[1]) - 1;
          memo.potentials[i] = { ...(memo.potentials[i] || {}), [pot[2]]: wert };
          continue;
        }
        if (feld.key === "sources") {
          memo.sources = wert.split(";").map((zeile) => zeile.trim()).filter(Boolean);
          continue;
        }
        memo[feld.key] = wert;
      }
    }
    return memo;
  }

  /** Aussagekräftige Marketingbeispiele statt Blindtext. Jede Vorschau zeigt
   *  genau den Anwendungsfall, für den die jeweilige Vorlage gedacht ist. */
  function demoSlide(variant) {
    const beispiele = {
      U1: { title: "Warum starke Marken weniger Kampagnen brauchen", subtitle: "Vier Entscheidungen für mehr Klarheit, Tempo und Wirkung." },
      U2: { title: "Warum starke Marken weniger Kampagnen brauchen", subtitle: "Vier Entscheidungen für mehr Klarheit, Tempo und Wirkung." },
      U3: { title: "Wo verliert Ihre Marke heute am meisten Wirkung?", subtitle: "Ein kurzer Check zeigt, welcher Hebel zuerst zählt.", takeaway: "Marken-Check starten →" },
      U4: { title: "Wo verliert Ihre Marke heute am meisten Wirkung?", subtitle: "Ein kurzer Check zeigt, welcher Hebel zuerst zählt.", takeaway: "Marken-Check starten →" },
      U5: { title: "Marken wachsen an Entscheidungen, nicht an Budget", subtitle: "Vier Weichenstellungen, die Wirkung planbar machen." },
      U6: { title: "Marken wachsen an Entscheidungen, nicht an Budget", subtitle: "Vier Weichenstellungen, die Wirkung planbar machen." },
      U7: { title: "Welcher Hebel bringt Ihrer Marke zuerst Wirkung?", subtitle: "Wir gehen Positionierung, Kanäle und Auftritt in einer Sitzung durch.", takeaway: "Termin vereinbaren" },
      U8: { title: "Welcher Hebel bringt Ihrer Marke zuerst Wirkung?", subtitle: "Wir gehen Positionierung, Kanäle und Auftritt in einer Sitzung durch.", takeaway: "Termin vereinbaren" },
      A: { quote: "Eine Marke wird nicht relevant, weil sie lauter spricht - sondern weil sie klarer entscheidet.", attribution: "Leitung Marketing · Beispiel" },
      B: { title: "Klarheit schlägt Kampagnendruck.", subtitle: "Wenn Positionierung und Aktivierung dieselbe Entscheidung tragen, wird Marketing schneller und wiedererkennbarer." },
      C: { title: "Aus Kontakt wird Erinnerung.", subtitle: "Ein starkes Motiv wirkt, wenn es dieselbe Botschaft wie die Marke trägt." },
      D: { title: "Wiedererkennung beginnt vor dem Logo.", subtitle: "Farbe, Haltung und Bildwelt machen Marken im ersten Moment eindeutig." },
      E: { stat: { value: "68 %", label: "Beispielwert: gestützte Erinnerung" }, title: "Konsistenz macht Marken leichter erinnerbar", subtitle: "Illustrative Kennzahl für die Wirkung einer durchgängigen Botschaft." },
      F: { title: "Drei Hebel für mehr Markenwirkung", bullets: ["**Positionierung schärfen** – eine relevante Entscheidung", "**Botschaft fokussieren** – ein Gedanke pro Kontakt", "**Aktivierung verbinden** – dieselbe Handschrift in jedem Kanal"] },
      G: { myth: "Mehr Reichweite gleicht eine unklare Positionierung aus.", fact: "Reichweite verstärkt nur, was vorher bereits klar oder unklar war." },
      H: { stats: [{ value: "24 %", label: "Aufmerksamkeit · Beispiel" }, { value: "38 %", label: "Markenerinnerung · Beispiel" }, { value: "54 %", label: "Präferenz · Beispiel" }] },
      I: { title: "Von der Erkenntnis zur Aktivierung", steps: [{ n: "01", title: "Insight", text: "Relevantes Kundenmuster erkennen." }, { n: "02", title: "Positionierung", text: "Eine klare Entscheidung treffen." }, { n: "03", title: "Leitidee", text: "Botschaft und Erlebnis verbinden." }, { n: "04", title: "Lernen", text: "Wirkung messen und nachschärfen." }] },
      J: { quote: "Gutes Marketing beginnt nicht mit Content, sondern mit einer klaren Entscheidung.", attribution: "Marketing Strategy · Beispiel" },
      K: { title: "Nicht mehr ~~Content~~, sondern mehr Relevanz", takeaway: "**Folge:** Weniger Formate, klarere Markenentscheidung." },
      L: { stat: { value: "42 %", label: "Beispielwert: klare Zuordnung zur Marke" }, title: "Wiedererkennung entsteht durch Konsequenz", bullets: ["**Ein Versprechen** über alle Kanäle", "**Eine Bildwelt** mit eigener Handschrift", "**Ein Lernsystem** für die Aktivierung"], takeaway: "**Lesart:** Konsistenz macht Wirkung kumulativ." },
      M: { title: "Klarheit schlägt Kampagnendruck.", subtitle: "Wenn Positionierung und Aktivierung dieselbe Entscheidung tragen, wird Marketing schneller und wiedererkennbarer." },
      S1: { title: "Wo Markenwirkung entsteht", subtitle: "Drei Fähigkeiten müssen gleichzeitig zusammenkommen.", slot_a: "Kundenrelevanz", slot_b: "Markenklarheit", slot_c: "Aktivierung", slot_center: "Wachstum", takeaway: "**Schnittpunkt:** Relevanz wird zur wiedererkennbaren Handlung." },
      S2: { title: "Vier Stufen wirksamer Markenführung", subtitle: "Von Einzelmaßnahmen zu einer geführten Marke.", steps: [{ n: "04", title: "Leitidee", text: "" }, { n: "03", title: "System", text: "" }, { n: "02", title: "Kanäle", text: "" }, { n: "01", title: "Maßnahmen", text: "" }], takeaway: "**Ziel:** Entscheidungen kommen aus einer gemeinsamen Logik." },
      S3: { title: "Das Haus der Markenaktivierung", subtitle: "Ein Versprechen, drei tragende Fähigkeiten, ein Ziel.", slot_a: "Markenversprechen", slot_b: "führt Entscheidungen", slot_center: "Messbares Wachstumsziel", steps: [{ n: "1", title: "Insight", text: "Kunden verstehen" }, { n: "2", title: "Position", text: "Nutzen zuspitzen" }, { n: "3", title: "Aktivierung", text: "Erlebnis verbinden" }], takeaway: "**Stabilität:** Jede Säule zahlt auf dasselbe Versprechen ein." },
      S4: { title: "Vom Kontakt zur Präferenz", subtitle: "Ein Marketing-Funnel mit einer Aufgabe je Stufe.", steps: [{ n: "1", title: "Reichweite", text: "gesehen" }, { n: "2", title: "Relevanz", text: "verstanden" }, { n: "3", title: "Interesse", text: "erwogen" }, { n: "4", title: "Präferenz", text: "gewählt" }, { n: "5", title: "Handlung", text: "getan" }], takeaway: "**Prinzip:** Die nächste Stufe braucht einen neuen Grund." },
      T1: { title: "Wie Markenstärke Nachfrage aufbaut", subtitle: "Illustrativer Index - keine realen Marktdaten.", stats: [{ value: "100", label: "2024" }, { value: "108", label: "2025" }, { value: "121", label: "2026" }, { value: "137", label: "2027" }, { value: "156", label: "2028" }, { value: "178", label: "2029" }, { value: "203", label: "2030" }], takeaway: "**Lesart:** Konsistente Markenarbeit entfaltet Wirkung über Zeit." },
      T2: { title: "Was Klarheit zur Markenwirkung beiträgt", subtitle: "Illustrativer Wasserfall - keine realen Marktdaten.", stats: [{ value: "100", label: "Basis" }, { value: "+18", label: "Klarheit" }, { value: "118", label: "Wirkung" }], takeaway: "**Lesart:** Die Veränderung erklärt den Weg zum Ergebnis." },
      T3: { title: "Was Markenpräferenz treibt", subtitle: "Illustrative Aufteilung - keine realen Marktdaten.", stats: [{ value: "45 %", label: "Relevanz" }, { value: "35 %", label: "Konsistenz" }, { value: "20 %", label: "Distinktion" }], slot_center: "100 %", takeaway: "**Lesart:** Präferenz entsteht aus drei verbundenen Faktoren." },
      T4: { title: "Wo Aktivierung bereits anschlussfähig ist", subtitle: "Illustrativer Kanalvergleich - keine realen Marktdaten.", stats: [{ value: "82 %", label: "CRM" }, { value: "74 %", label: "Content" }, { value: "63 %", label: "Media" }, { value: "51 %", label: "Sales" }, { value: "46 %", label: "Service" }], takeaway: "**Priorität:** Erst die stärksten Kontaktpunkte verbinden." },
      T5: { title: "Wie Relevanz im Funnel verdichtet", subtitle: "Illustratives Rechenbeispiel - keine realen Marktdaten.", stats: [{ value: "100 Tsd.", label: "Kontakte" }, { value: "62 Tsd.", label: "Relevante" }, { value: "31 Tsd.", label: "Interessierte" }, { value: "14 Tsd.", label: "Präferenz" }, { value: "6 Tsd.", label: "Handlung" }], takeaway: "**Aufgabe:** Jede Stufe braucht eine konkrete Entscheidungshilfe." },
      T6: { title: "Vier Phasen zur klaren Aktivierung", subtitle: "Eine kompakte Roadmap vom Insight bis zum Markt.", steps: [{ n: "Woche 1", title: "Insight", text: "Muster erkennen" }, { n: "Woche 2", title: "Position", text: "Nutzen zuspitzen" }, { n: "Woche 3", title: "Leitidee", text: "System bauen" }, { n: "Woche 4", title: "Aktivierung", text: "Pilot starten" }], takeaway: "**Takt:** Jede Phase endet mit einer belastbaren Entscheidung." },
    };
    const slide = normalizeSlide({
      variant,
      kicker: themeKicker(source),
      footer_left: state.chrome.footer_left || (state.chrome.custom ? "" : "ROOTS Consultants"),
      ...(beispiele[variant] || beispiele.B),
    });
    // Ein eigenes, lokales Motiv macht die Bildvorlagen in jeder Vorschaugroesse
    // verstaendlich, ohne fremdes Foto oder externen Abruf.
    if (MIT_BILD.has(variant)) {
      slide.image.src = TEMPLATE_PREVIEW_IMAGE;
    }
    return slide;
  }

  /** Layouts der gewaehlten Anmutung. "Modell waehlt" bleibt immer dabei. */
  /**
   * Die Vorlagen zum aktuellen Look. "Modell wählt" gehoert nur dorthin, wo die
   * Wahl offen ist - im Dropdown unter "Selbst auswählen" war es ein
   * Widerspruch zur eben getroffenen Entscheidung und blieb als Vorauswahl
   * stehen, sodass rechts weiter der Platzhalter statt einer Vorlage stand.
   */
  function layoutOptionen(mitAuto = true) {
    const look = state.answers.look === "dunkel" ? "dunkel" : "hell";
    const vorlagen = CONTENT_VARIANTS.filter(([key]) => LOOK[key] === look);
    return mitAuto ? [["auto", "Modell wählt"], ...vorlagen] : vorlagen;
  }

  /**
   * Weisses Dropdown mit einer Miniatur je Zeile. Die Miniatur ist dieselbe
   * Vorlage wie die grosse Vorschau, nur klein - deshalb kann sie nicht etwas
   * anderes zeigen als das Ergebnis.
   */
  function dropdownHtml(q) {
    const optionen = layoutOptionen(false);
    const gewaehlt = optionen.some(([key]) => key === state.answers[q.key])
      ? state.answers[q.key]
      : optionen[0][0];
    if (gewaehlt !== state.answers[q.key]) state.answers[q.key] = gewaehlt;
    const label = (optionen.find(([key]) => key === gewaehlt) || optionen[0])[1];
    const zeilen = optionen.map(([value, text]) => `
      <button type="button" class="as-ddrow${value === gewaehlt ? " is-active" : ""}" data-act="pick-layout" data-value="${attr(value)}">
        <span class="as-ddthumb">${value === "auto" ? '<i class="fa-solid fa-wand-magic-sparkles"></i>' : miniatur(value)}</span>
        <span class="as-ddtext">${esc(text)}</span>
        ${MIT_BILD.has(value) ? '<i class="as-tag">Bild</i>' : LAYOUT_KEYS.includes(value) ? '<i class="as-tag">Diagramm</i>' : ""}
      </button>`).join("");
    return `<div class="as-q">
      <label>${esc(q.label)}</label>
      <div class="as-dd${state.ddOffen ? " is-open" : ""}">
        <button type="button" class="as-ddhead" data-act="toggle-layout" aria-expanded="${state.ddOffen ? "true" : "false"}">
          <span>${esc(label)}</span><i class="fa-solid fa-chevron-down"></i>
        </button>
        <div class="as-ddlist">${zeilen}</div>
      </div>
    </div>`;
  }

  /** Eine Reihe Auswahlpillen, gleiche Anmutung wie die Radiopillen der
   *  uebrigen Fragen. Knoepfe statt Radios, weil Zusatzdaten am Element
   *  haengen und Mehrfachauswahl dieselbe Zeile benutzt. */
  function optionPillenHtml(eintraege, extra = "") {
    const pillen = eintraege.map((e) => `
      <button type="button" class="as-opt as-opt--btn${e.aktiv ? " is-active" : ""}"
        data-act="${attr(e.act)}" data-value="${attr(e.value)}"${e.role ? ` data-role="${attr(e.role)}"` : ""}${e.disabled ? " disabled" : ""}
        aria-pressed="${e.aktiv ? "true" : "false"}">
        <span>${esc(e.text)}</span>${e.tag ? `<i class="as-tag">${esc(e.tag)}</i>` : ""}${e.plus ? '<i class="fa-solid fa-plus as-opt-plus"></i>' : ""}
      </button>`).join("");
    return `<div class="as-opts">${pillen}</div>${extra}`;
  }

  /** Gewaehlte Slide-Arten als Liste. Leer heisst: noch nichts ausgewaehlt. */
  function gewaehlteArten() {
    return String(state.answers.slide_pick || "").split(",").map((v) => v.trim()).filter(Boolean);
  }

  function inhaltsArten() {
    return gewaehlteArten().filter((key) => !SLIDE_ROLE[key]);
  }

  function setzeManuelleFolien(cover, inhalte, ende) {
    const folge = [cover, ...(Array.isArray(inhalte) ? inhalte : []), ende].filter(Boolean);
    state.answers.slide_cover = cover || "";
    state.answers.slide_content = (Array.isArray(inhalte) ? inhalte : []).join(",");
    state.answers.slide_end = ende || "";
    state.answers.slide_pick = folge.join(",");
  }

  function variantenName(key) {
    return (VARIANTS_ALL.find(([value]) => value === key) || [key, key])[1];
  }

  function carouselEmpfehlungHtml(anzahl) {
    // Dieselbe Bewertung wie in den Schreibhilfen: eine Zahl ohne Begruendung
    // sagt nicht, warum sie stoert.
    const hinweis = slideEmpfehlung(anzahl);
    if (!hinweis || hinweis.ton === "ok") return "";
    return `<div class="as-guidance${hinweis.ton === "warn" ? " is-warning" : ""}" data-carousel-guidance role="note">
      <i class="fa-solid ${hinweis.ton === "warn" ? "fa-triangle-exclamation" : "fa-circle-info"}"></i><span>${esc(hinweis.text)}</span>
    </div>`;
  }

  /** Titel und Ende sind eigene Pflichtschritte. Jede Option zeigt links genau
   *  dieselbe Vorlage, die nach der Wahl rechts gross erscheint. */
  function frameDropdownHtml(q) {
    const look = state.answers.look === "dunkel" ? "dunkel" : "hell";
    const optionen = q.options.filter(([key]) => SLIDE_ROLE[key] === q.role && LOOK[key] === look);
    const ausgewaehlt = q.role === "cover" ? state.answers.slide_cover : state.answers.slide_end;
    const label = ausgewaehlt ? variantenName(ausgewaehlt) : `${q.label} auswählen`;
    const zeilen = optionen.map(([value, text]) => `
      <button type="button" class="as-ddrow${value === ausgewaehlt ? " is-active" : ""}" data-act="frame-pick" data-role="${attr(q.role)}" data-value="${attr(value)}">
        <span class="as-ddthumb">${miniatur(value)}</span>
        <span class="as-ddtext">${esc(text)}</span>
        ${value === ausgewaehlt ? '<span class="as-ddrow-add"><i class="fa-solid fa-check"></i></span>' : ""}
      </button>`).join("");
    return `<div class="as-q">
      <label>${esc(q.label)}</label>
      <div class="as-dd as-dd--flow${state.ddOffen ? " is-open" : ""}">
        <button type="button" class="as-ddhead" data-act="toggle-frame" aria-expanded="${state.ddOffen ? "true" : "false"}">
          <span>${esc(label)}</span><i class="fa-solid fa-chevron-down"></i>
        </button>
        <div class="as-ddlist">${zeilen}</div>
      </div>
    </div>`;
  }

  /** Inhaltsfolien koennen wiederholt und frei sortiert werden. Titel und Ende
   *  stehen nicht mehr in dieser Liste und brauchen deshalb keinen Warnhinweis. */
  function contentMultiHtml(q) {
    const gewaehlt = inhaltsArten();
    const look = state.answers.look === "dunkel" ? "dunkel" : "hell";
    const optionen = q.options.filter(([key]) => !SLIDE_ROLE[key] && LOOK[key] === look);
    const label = gewaehlt.length ? `${gewaehlt.length} Inhaltsfolien ausgewählt` : "Inhaltsfolien auswählen";
    const folge = gewaehlt.map((value, i) => {
      const hoch = i > 0;
      const runter = i < gewaehlt.length - 1;
      return `<div class="as-sequence-row">
        <span class="as-sequence-nr">${i + 2}</span>
        <span class="as-ddthumb">${miniatur(value)}</span>
        <span class="as-sequence-copy"><b>${esc(variantenName(value))}</b><small>Inhaltsfolie</small></span>
        <span class="as-sequence-actions">
          <button type="button" data-act="content-up" data-index="${i}"${hoch ? "" : " disabled"} aria-label="Folie nach oben"><i class="fa-solid fa-arrow-up"></i></button>
          <button type="button" data-act="content-down" data-index="${i}"${runter ? "" : " disabled"} aria-label="Folie nach unten"><i class="fa-solid fa-arrow-down"></i></button>
          <button type="button" data-act="content-remove" data-index="${i}" aria-label="Folie entfernen"><i class="fa-solid fa-xmark"></i></button>
        </span>
      </div>`;
    }).join("");
    const amMaximum = gewaehlt.length >= LINKEDIN_DOCUMENT_PAGE_MAX - 2;
    const zeilen = optionen.map(([value, text]) => `
      <button type="button" class="as-ddrow" data-act="content-add" data-value="${attr(value)}"${amMaximum ? " disabled" : ""}>
        <span class="as-ddthumb">${miniatur(value)}</span>
        <span class="as-ddtext">${esc(text)}</span>
        <span class="as-ddrow-add"><i class="fa-solid fa-plus"></i></span>
      </button>`).join("");
    return `<div class="as-q">
      <label>${esc(q.label)}</label>
      <div class="as-sequence">${folge || '<p class="as-hint">Noch keine Inhaltsfolie ausgewählt.</p>'}</div>
      <div class="as-dd as-dd--flow${state.multiOffen ? " is-open" : ""}">
        <button type="button" class="as-ddhead" data-act="toggle-arten" aria-expanded="${state.multiOffen ? "true" : "false"}">
          <span>${esc(label)}</span><i class="fa-solid fa-chevron-down"></i>
        </button>
        <div class="as-ddlist">${zeilen}</div>
      </div>
      <div data-carousel-guidance-host>${carouselEmpfehlungHtml(gewaehlt.length + 2)}</div>
    </div>`;
  }

  /**
   * Kleine, nicht bedienbare Ausgabe einer Vorlage fuer die Dropdown-Zeile.
   * Die Bildbedienung muss raus: sie enthaelt einen Knopf, und ein Knopf im
   * Knopf laesst den Parser die Zeile vorzeitig schliessen - Variante C stand
   * dadurch leer in der Liste.
   */
  function miniatur(variant) {
    // slideHtml ohne Bearbeitung liefert die Folie bereits ohne Knoepfe.
    return `<span class="as-mini"><span class="as-mini-in">${slideHtml(demoSlide(variant), false)}</span></span>`;
  }

  /** Was der Nutzer in ein Memo-Feld geschrieben hat. */
  function memoFeldWert(key) {
    return String(state.answers[`memo_${key}`] ?? "");
  }

  /** Die selbst geschriebenen Felder als flaches Objekt, leere fallen weg. */
  function eigeneMemoFelder() {
    const out = {};
    for (const section of MEMO_SECTIONS) {
      for (const feld of section.fields) {
        const wert = memoFeldWert(feld.key).trim();
        if (wert) out[feld.key] = wert;
      }
    }
    return out;
  }

  /** Hinweis hinter einem Symbol. Fuenfzig Felder mit dauerhaftem Erklaertext
   *  waren eine Wand; gelesen wird er genau einmal, beim ersten Feld. */
  /**
   * Der Hinweis haengt am Text, den er erklaert. Ein Fragezeichen neben jedem
   * der neunundvierzig Felder war eine Reihe Symbole ohne eigene Aussage.
   */
  function tipHtml(inhalt, beschriftung = "Hinweis") {
    if (!inhalt) return "";
    return `<span class="as-tip-box" role="tooltip" aria-label="${attr(beschriftung)}">${inhalt}</span>`;
  }

  /**
   * Ein Feld. Die Zeichengrenze steht im Eingabefeld selbst: was nicht mehr
   * hineinpasst, verschiebt sonst die Seite, und das faellt erst im fertigen
   * Dokument auf. Der Zauberstab kuerzt, was schon dasteht.
   */
  function memoFeldHtml(feld) {
    const wert = memoFeldWert(feld.key);
    const id = `as-mf-${feld.key}`;
    const grenze = ` maxlength="${Number(feld.zeichen)}"`;
    const eingabe = Number(feld.rows) <= 1
      ? `<input id="${attr(id)}" data-memofeld="${attr(feld.key)}"${grenze} value="${esc(wert)}" placeholder="${attr(feld.beispiel.slice(0, 60))}">`
      : `<textarea id="${attr(id)}" rows="${Number(feld.rows) || 3}" data-memofeld="${attr(feld.key)}"${grenze} placeholder="${attr(feld.beispiel.slice(0, 90))}">${esc(wert)}</textarea>`;
    const hinweis = `<p class="as-tip-text">${esc(feld.hilfe)}</p>
      <p class="as-tip-bsp"><b>Referenzmemo</b>${esc(feld.beispiel)}</p>`;
    return `<div class="as-mf-feld">
      <label for="${attr(id)}">
        <span class="as-tip">${esc(feld.label)}${tipHtml(hinweis, `Hinweis zu ${feld.label}`)}</span>
        <span class="as-mf-rest" data-memorest="${attr(feld.key)}">${restMarkup(feld, wert)}</span>
        <button type="button" class="as-mf-schaerfen" data-act="memo-schaerfen" data-key="${attr(feld.key)}" aria-label="${attr(`${feld.label} kürzen und schärfen lassen`)}"><i class="fa-solid fa-wand-magic-sparkles"></i></button>
      </label>
      ${eingabe}
      <div data-memoguide="${attr(feld.key)}">${guideMarkup(memoFeldHinweise(feld.key, wert), esc)}</div>
      <div data-memovorschlag="${attr(feld.key)}"></div>
    </div>`;
  }

  /** Der Rest bis zur Grenze, sichtbar erst wenn es eng wird. */
  function restMarkup(feld, wert) {
    const rest = Number(feld.zeichen) - String(wert || "").length;
    if (rest > Number(feld.zeichen) * 0.15) return "";
    // Unter null kommt nur, was nicht getippt wurde: ein Entwurf des Modells
    // oder ein eingefuegter Text. Dann sagt die Zeile, wie viel weg muss.
    if (rest < 0) return `<span class="as-mf-rest-n is-voll">${-rest} Zeichen zu viel</span>`;
    return `<span class="as-mf-rest-n${rest === 0 ? " is-voll" : ""}">${rest} Zeichen frei</span>`;
  }

  /**
   * Ein Abschnitt des Memos als Schritt im Fragebogen. Wiederholte Bloecke
   * (Kennzahl 1 bis 4, Benchmark 1 bis 3, Hebel 1 bis 3) stehen unter einer
   * eigenen Zwischenueberschrift, sonst laufen fuenfzig Felder als eine Wand.
   */
  /** Die Motive eines Abschnitts: Wahl und, bei eigener Wahl, die Plaetze.
   *  Sie stehen dort, wo der Text dazu steht, nicht in einer eigenen Frage. */
  /**
   * Die Motive eines Abschnitts, direkt unter seinen Feldern. Titelbild und
   * Marktbild kann das Modell nicht recherchieren, deshalb steht dort nur der
   * Platz zum Hochladen und keine Wahl, die niemand einloest.
   */
  /**
   * Die Motive eines Abschnitts, als erster Block darin. Vorher stand hier
   * eine eigene Wahl „KI sucht die Motive / Eigene Motive"; sie hat nie etwas
   * an den Server geschickt und den Abschnitt in zwei Teile zerlegt. Ein leer
   * gelassener Platz wird beim Erzeugen vom Modell gefuellt.
   */
  function bildgruppeHtml(gruppe) {
    const spec = MEMO_BILDGRUPPEN[gruppe];
    if (!spec) return "";
    const hinweis = MEMO_SECTIONS.find((abschnitt) => abschnitt.bildgruppe === gruppe)?.bilder || "";
    const plaetze = spec.keys.map((platz, i) => {
      const bild = state.formImages[platz];
      const mass = cropSpecFor(platz).mm;
      return `<button type="button" class="as-slot" data-act="form-img-pick" data-imgkey="${attr(platz)}">
        <b>${esc(spec.namen[i])}</b>
        <span class="as-slot-frame" style="aspect-ratio:${attr(`${mass.w}/${mass.h}`)}">${bild?.src ? `<img src="${attr(bild.src)}" alt="">` : `<i class="fa-solid fa-crop"></i>`}</span>
        <small>${bild?.src ? "Ausschnitt ersetzen" : `Zuschneiden auf ${Math.round(mass.w)} × ${Math.round(mass.h)} mm`}</small>
      </button>`;
    }).join("");
    return `<div class="as-mf-block">
      <h5><span class="as-tip">${esc(spec.titel)}${tipHtml(`<p class="as-tip-text">${esc(hinweis)}</p>`, spec.titel)}</span></h5>
      <div class="as-slots">${plaetze}</div>
    </div>`;
  }



  function memoSectionHtml(section) {
    const bloecke = [];
    let offeneGruppe = null;
    for (const feld of section.fields) {
      if (feld.gruppe === undefined) {
        offeneGruppe = null;
        bloecke.push(memoFeldHtml(feld));
        continue;
      }
      if (feld.gruppe !== offeneGruppe) {
        offeneGruppe = feld.gruppe;
        bloecke.push(`</div><div class="as-mf-block"><h5>${esc(gruppenTitel(section, feld.gruppe))}</h5>`);
      }
      bloecke.push(memoFeldHtml(feld));
    }
    // Fehlende Felder zeigt erst der Klick auf Weiter, am Feld selbst.
    const hinweis = "";
    const erwartet = (section.erwartet || []).map((zeile) => `<li>${esc(zeile)}</li>`).join("");
    const bilder = section.bilder
      ? `<p class="as-tip-bilder"><i class="fa-regular fa-image"></i><span>${esc(section.bilder)}</span></p>`
      : "";
    const erklaerung = `<p class="as-tip-zweck">${esc(section.zweck || "")}</p>
      ${erwartet ? `<ul class="as-tip-liste">${erwartet}</ul>` : ""}${bilder}`;
    return `<div class="as-mf" data-memosection="${attr(section.id)}">
      <div class="as-mf-kopf">
        <span class="as-tip"><b>Seite ${section.seite}</b>${tipHtml(erklaerung, `Was auf Seite ${section.seite} gehört`)}</span>
        <button type="button" class="as-mf-schaerfen as-mf-abschnitt" data-act="memo-abschnitt" data-key="${attr(section.id)}" aria-label="${attr(`${section.label} von der KI schreiben lassen`)}"><i class="fa-solid fa-wand-magic-sparkles"></i></button>
      </div>
      ${section.bildgruppe ? bildgruppeHtml(section.bildgruppe) : ""}
      <div class="as-mf-block">${bloecke.join("")}</div>
      <div data-memovorschlag="${attr(section.id)}"></div>
      <div data-memosectionfehler="${attr(section.id)}">${hinweis}</div>
    </div>`;
  }

  /** Felder des Schritts, die leer sind oder nicht in die Vorlage passen. */
  function memoLuecken(frage) {
    if (!frage?.sections) return [];
    const werte = memoFelderRoh();
    const out = [];
    for (const abschnitt of frage.sections) {
      for (const feld of abschnitt.fields || []) {
        const fehler = memoFeldFehler(feld.key, werte[feld.key]);
        if (fehler) out.push({ key: feld.key, fehler, leer: !String(werte[feld.key] || "").trim() });
      }
    }
    return out;
  }

  /**
   * Markiert die Luecken am Feld und fragt, ob trotzdem weiter. true heisst:
   * es gibt Luecken, der Schritt wartet auf die Antwort.
   */
  function zeigeMemoLuecken(frage) {
    const luecken = memoLuecken(frage);
    shell.querySelectorAll("[data-memofeld]").forEach((box) => {
      box.classList.toggle("is-missing", luecken.some((l) => l.key === box.getAttribute("data-memofeld")));
    });
    shell.querySelector("[data-memoluecken]")?.remove();
    if (!luecken.length) return false;
    const leer = luecken.filter((l) => l.leer);
    const falsch = luecken.filter((l) => !l.leer);
    const zeilen = [
      leer.length ? `<p><b>Leer (${leer.length}):</b> ${esc(leer.map((l) => memoFeld(l.key)?.voll || memoFeld(l.key)?.label || l.key).join(", "))}</p>` : "",
      falsch.length ? `<ul>${falsch.map((l) => `<li>${esc(l.fehler)}</li>`).join("")}</ul>` : "",
    ].join("");
    const html = `<div class="as-luecken" data-memoluecken role="alert">
      ${zeilen}
      <p class="as-luecken-info">Leere Felder schreibt die KI beim Erzeugen.</p>
      <div class="as-luecken-aktionen">
        <button type="button" class="as-pill" data-act="memo-luecken-zurueck">Felder ausfüllen</button>
        <button type="button" class="as-pill as-pill-primary" data-act="memo-luecken-ok">Trotzdem weiter</button>
      </div>
    </div>`;
    const fuss = shell.querySelector('[data-act="step-next"]')?.closest(".as-step-fuss") || shell.querySelector('[data-act="step-next"]')?.parentElement;
    if (fuss) fuss.insertAdjacentHTML("beforebegin", html);
    shell.querySelector("[data-memofeld].is-missing")?.scrollIntoView({ block: "center", behavior: "smooth" });
    return true;
  }

  function gruppenTitel(section, gruppe) {
    if (section.id === "memo_kpis") return `Kennzahl ${gruppe + 1}`;
    if (section.id === "memo_benchmarks") return `Benchmark ${gruppe + 1}`;
    return `Hebel ${gruppe + 1}`;
  }

  /** Rohwerte aller Memo-Felder, auch der leeren: die Pruefung braucht beide. */
  function memoFelderRoh() {
    const out = {};
    for (const section of MEMO_SECTIONS) {
      for (const feld of section.fields) out[feld.key] = memoFeldWert(feld.key);
    }
    return out;
  }

  /** Dieselbe flache Form wie die Abschnitte: Beschriftung, Feld, Haarlinie.
   *  Der Hinweis liegt hinter dem Fragezeichen, nicht als Platzhalter im Feld. */
  function benchesHtml() {
    const zeilen = [0, 1, 2].map((i) => {
      const feld = (teil, label, hinweis, mehrzeilig) => {
        const wert = esc(state.answers[`bench_${i}_${teil}`] || "");
        const id = `as-bench-${i}-${teil}`;
        const eingabe = mehrzeilig
          ? `<textarea id="${id}" rows="3" data-bench="${i}-${teil}">${wert}</textarea>`
          : `<input id="${id}" data-bench="${i}-${teil}" value="${wert}">`;
        return `<div class="as-mf-feld">
          <label for="${id}">${esc(label)}${tipHtml(`<p class="as-tip-text">${esc(hinweis)}</p>`, `Hinweis zu ${label}`)}</label>
          ${eingabe}
        </div>`;
      };
      return `<div class="as-mf-block">
        <h5>Benchmark ${i + 1}</h5>
        ${feld("name", "Marke", "Die Marke, bei Handelsmarken „Händler · Marke“. Beispiel: Lidl · Parkside", false)}
        ${feld("text", "Beleg", "Was sie konkret getan haben und warum es gewirkt hat. Eine Handlung, kein Slogan.", true)}
        ${feld("tag", "Statement", "Was davon auf den Adressaten übertragbar ist, ein Satz.", false)}
      </div>`;
    }).join("");
    return `<div class="as-mf">
      ${zeilen}
    </div>`;
  }

  /** Alle Motive auf einer Seite, wenn der Inhalt vom Modell kommt. */
  function slotsHtml() {
    return `<div class="as-mf">${Object.keys(MEMO_BILDGRUPPEN).map((gruppe) => {
      const spec = MEMO_BILDGRUPPEN[gruppe];
      return `<div class="as-mf-block">
        <h5>${esc(spec.titel)} · Seite ${spec.seite}</h5>
        <div class="as-slots">${spec.keys.map((platz, i) => {
        const bild = state.formImages[platz];
        const mass = cropSpecFor(platz).mm;
        return `<button type="button" class="as-slot" data-act="form-img-pick" data-imgkey="${attr(platz)}">
            <b>${esc(spec.namen[i])}</b>
            <span class="as-slot-frame" style="aspect-ratio:${attr(`${mass.w}/${mass.h}`)}">${bild?.src ? `<img src="${attr(bild.src)}" alt="">` : `<i class="fa-solid fa-crop"></i>`}</span>
            <small>${bild?.src ? "Ausschnitt ersetzen" : `Zuschneiden auf ${Math.round(mass.w)} × ${Math.round(mass.h)} mm`}</small>
          </button>`;
      }).join("")}</div>
      </div>`;
    }).join("")}</div>`;
  }


  function draftsHtml() {
    const liste = Array.isArray(state.drafts) ? state.drafts : [];
    const zeilen = state.draftsError ? `<p class="as-hint">${esc(state.draftsError)}</p>`
      : !liste.length ? `<p class="as-hint">Noch keine Entwürfe für diesen Artikel.</p>`
      : `<div class="as-draft-list">${liste.map((row) => draftZeileHtml(row)).join("")}</div>`;
    const fehler = state.formError ? `<p class="as-form-error">${esc(state.formError)}</p>` : "";
    return `<div class="as-drafts">
      <div class="as-drafts-head">
        <span>Entwürfe${liste.length ? ` (${liste.length})` : ""}</span>
      </div>
      ${fehler}${zeilen}
    </div>`;
  }

  function draftTitel(row) {
    const memoTitle = String(row.title || "").trim();
    // Folienzeichen fuer fett und gestrichen gehoeren nicht in die Liste.
    const slideTitle = String(row.slide_title || "").replace(/~~|\*\*/g, "").replace(/<[^>]+>/g, "").trim();
    if (isMemo && memoTitle) return memoTitle;
    if (!isMemo && slideTitle) return slideTitle;
    if (memoTitle) return memoTitle;
    if (slideTitle) return slideTitle;
    const status = String(row.status || "");
    if (status === "running") return "Entwurf läuft noch";
    if (status === "error") return "Entwurf fehlgeschlagen";
    return isMemo ? "Investment-Memorandum" : "LinkedIn-Asset";
  }

  function draftStatusText(status) {
    if (status === "done") return "Fertig";
    if (status === "running") return "Läuft gerade";
    if (status === "error") return "Nicht fertig";
    return "Nicht fertig";
  }

  /** Profilbild der Person, sonst ihre Initialen. */
  function personBildHtml(url, name) {
    const klar = String(name || "ROOTS Team");
    const initialen = klar.split(/\s+/).filter(Boolean).slice(0, 2).map((teil) => teil[0]).join("").toLocaleUpperCase("de");
    return String(url || "")
      ? `<img class="as-person" src="${attr(url)}" alt="" loading="lazy" referrerpolicy="no-referrer" title="${attr(klar)}">`
      : `<span class="as-person as-person--initials" title="${attr(klar)}">${esc(initialen || "R")}</span>`;
  }

  function draftZeileHtml(row) {
    const status = String(row.status || "");
    const wann = formatDraftWhen(row.created_at);
    const dauer = formatDraftDauer(row.duration_ms);
    const klasse = status === "error" ? " is-error" : status === "running" ? " is-run" : "";
    const unter = [row.creator_name || row.creator_short_name || "", draftStatusText(status), draftSettingsText(row)].filter(Boolean).join(" · ");
    return `<div class="as-draft${klasse}">
      ${personBildHtml(row.creator_avatar_url, row.creator_name || row.creator_short_name)}
      <div class="as-draft-body">
        <button type="button" class="as-draft-open" data-act="open-draft" data-id="${attr(row.id)}">
          <strong>${esc(draftTitel(row))}</strong>
          <span>${esc(unter)}</span>
        </button>
        ${draftMetadataHtml(row, { when: wann, duration: dauer, modelName: modellName })}
      </div>
    </div>`;
  }

  function formatDraftWhen(value) {
    const date = new Date(value || "");
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  }

  function formatDraftDauer(ms) {
    const n = Number(ms);
    if (!Number.isFinite(n) || n < 1000) return "";
    const sek = Math.round(n / 1000);
    if (sek < 60) return `${sek} s`;
    return `${Math.round(sek / 60)} Min`;
  }

  function formatDraftEur(value) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return "";
    return n.toLocaleString("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function draftSettingsText(row) {
    const a = row && typeof row.answers === "object" && row.answers ? row.answers : {};
    const teile = [];
    if (a.company_named === "no") teile.push("ohne Firma");
    else if (row.company || a.company) teile.push(String(row.company || a.company));
    if (a.benchmarks_mode === "custom") teile.push("eigene Benchmarks");
    else if (isMemo) teile.push("recherchierte Benchmarks");
    if (a.images === "upload") teile.push("eigene Bilder");
    else if (isMemo) teile.push("recherchierte Logos");
    if (a.cta) teile.push("eigener CTA");
    if (a.storyline) teile.push("eigener Inhalt");
    const eigeneFelder = a.memo_fields && typeof a.memo_fields === "object" ? Object.keys(a.memo_fields).length : 0;
    if (eigeneFelder) teile.push(`${eigeneFelder} eigene Felder`);
    if (a.asset_type === "carousel") teile.push(`Karussell ${a.slides || ""}`.trim());
    else if (a.asset_type === "single") teile.push("Einzelbild");
    return teile.filter(Boolean).join(" · ") || (row.prompt_version || "");
  }

  /** Hinterlegter Tonfall des angemeldeten Nutzers. Steuert nur, ob die zweite
   *  Wahl beim Begleittext benutzbar ist; angewendet wird er serverseitig. */
  async function ladeToneOfVoice() {
    if (isMemo) return;
    try {
      const res = await api("get_asset_tone", {});
      state.toneOfVoice = String((res && res.tone_of_voice) || "").trim();
    } catch (_err) {
      state.toneOfVoice = "";
    }
    state.toneGeladen = true;
    if (state.step === "form") formNachLaden();
  }

  /** Design-Vorlagen des Nutzers. Nur fuer das Privatprofil relevant. */
  /** Bildstil im Fragebogen: Start ist LinkedIn Beitrag Privat, andere passende
   *  LinkedIn-Stile sind ausgegraut und brauchen eine Bestaetigung. */
  function bildstilFrageHtml() {
    const stile = state.bildStile || [];
    if (!stile.length) return '<div class="roots-loader" style="min-height:60px;padding:0"></div>';
    const aktiv = state.answers.bild_stil || BILDSTIL_START;
    const frei = state.bildStilFrei || new Set();
    const karten = stile.map((st) => {
      const gesperrt = st.id !== BILDSTIL_START && !frei.has(st.id);
      const bild = Array.isArray(st.vorschau) && st.vorschau[0] ? `<img src="${attr(st.vorschau[0])}" alt="">` : "";
      return `<button type="button" class="as-bstil${st.id === aktiv ? " is-aktiv" : ""}${gesperrt ? " is-gesperrt" : ""}" data-act="bildstil-wahl" data-id="${attr(st.id)}">
        ${bild}<span>${esc(st.name)}</span>${gesperrt ? '<i class="fa-solid fa-lock"></i>' : ""}${st.id === aktiv ? '<i class="fa-solid fa-circle-check"></i>' : ""}</button>`;
    }).join("");
    const frage = state.bildStilFrage ? stile.find((st) => st.id === state.bildStilFrage) : null;
    const bestaetigen = frage ? `<div class="as-bstil-frage"><span>„${esc(frage.name)}“ statt „LinkedIn Beitrag Privat“ verwenden?</span>
      <span><button type="button" class="as-btn" data-act="bildstil-nein">Abbrechen</button><button type="button" class="as-btn as-btn--primary" data-act="bildstil-ja" data-id="${attr(frage.id)}">Verwenden</button></span></div>` : "";
    return `<div class="as-bstile">${karten}</div>${bestaetigen}`;
  }

  /** Nach dem Laden: einmal vollstaendig zeichnen, danach nur das Formular. */
  function formNachLaden() {
    if (state.formWartet && state.designsGeladen && state.toneGeladen) {
      state.formWartet = false;
      synchronisiereDesign();
      render();
      return;
    }
    if (!state.formWartet) zeichneForm();
  }

  async function ladeToneBeispiel() {
    if (isMemo || state.toneBeispiel !== undefined) return;
    try { state.toneBeispiel = String((await api("tone_beispiel", {}))?.beispiel || ""); } catch { state.toneBeispiel = ""; }
    if (state.step === "form" && !state.formWartet) zeichneCaption();
  }

  async function ladeBildStile() {
    if (isMemo || state.bildStile) return;
    try {
      const res = await api("list_bild_stile", {});
      state.bildStile = Array.isArray(res?.stile) ? res.stile : [];
    } catch { state.bildStile = []; }
    const buehne = shell.querySelector(".as-linkedin-post--form .as-stagearea");
    if (buehne) buehne.innerHTML = privatStilBildHtml();
    if (state.step === "form") formNachLaden();
  }

  async function ladeDesignVorlagen() {
    if (isMemo) return;
    try {
      const res = await api("get_asset_design_templates", {});
      const liste = Array.isArray(res?.design_templates) ? res.design_templates : [];
      state.rootsAssets = res?.roots_assets === true;
      state.vorlageEmpfehlung = res?.vorlage_empfehlung && typeof res.vorlage_empfehlung === "object" ? res.vorlage_empfehlung : null;
      state.kiVisual = res?.ki_visual === true;
      if (res?.ich && typeof res.ich === "object") {
        state.ich = { name: String(res.ich.name || ""), avatar_url: String(res.ich.avatar_url || "") };
        // Der Entwurf kann schon stehen: Kopf mit eigenem Bild und Namen nachziehen.
        if ((state.step === "draft" && !state.busy && !state.oeffnet) || (state.step === "form" && !state.formWartet)) render();
      }
      state.vorbildVisual = /^data:image\//.test(String(res?.vorbild_visual || "")) ? String(res.vorbild_visual) : "";
      if (res?.mein_stil?.portraet || res?.mein_stil?.logo) {
        const stil = await api("get_mein_stil", {}).catch(() => null);
        if (stil?.mein_stil) state.meinStil = { portraet: String(stil.mein_stil.portraet || ""), logo: String(stil.mein_stil.logo || "") };
      }
      // Der Server spricht light/dark und footer_left, der Fragebogen hell/dunkel
      // und footer. Ohne diese Uebersetzung stand eine dunkle Vorlage hell da
      // und die Layoutliste zeigte die falschen Kacheln.
      state.designs = liste
        .filter((eintrag) => eintrag && eintrag.id && eintrag.name)
        .map((eintrag) => ({
          id: String(eintrag.id),
          name: String(eintrag.name),
          theme: eintrag.theme === "dark" ? "dunkel" : "hell",
          footer: String(eintrag.footer_left || ""),
          domain: String(eintrag.domain || ""),
          logo: String(eintrag.logo || ""),
          stil: eintrag.stil && typeof eintrag.stil === "object" ? eintrag.stil : null,
        }));
    } catch (_err) {
      state.designs = [];
    }
    state.designsGeladen = true;
    if (state.step === "form") formNachLaden();
  }

  async function ladeDrafts() {
    if (!articleId) return;
    const vorher = JSON.stringify([state.drafts, state.draftsError]);
    try {
      const res = await api("list_assets", { article_id: articleId, kind: assetKind });
      const liste = res && typeof res === "object" ? (res.assets || res) : [];
      state.drafts = Array.isArray(liste) ? liste : [];
      state.draftsError = "";
    } catch (err) {
      state.draftsError = err && err.message ? String(err.message) : "Entwürfe konnten nicht geladen werden.";
    }
    if (state.step === "form" && state.formTab === "drafts" && vorher !== JSON.stringify([state.drafts, state.draftsError])) {
      const box = shell.querySelector(".as-drafts");
      if (box) box.outerHTML = draftsHtml();
    }
    const tab = shell.querySelector("[data-act=\"show-drafts\"]");
    if (tab) tab.outerHTML = draftsTabHtml();
  }

  function draftsTaktStart() {
    draftsTaktStop();
    void ladeDrafts();
    state.draftsUhr = window.setInterval(() => {
      if (state.formTab !== "drafts" || state.step !== "form") { draftsTaktStop(); return; }
      void ladeDrafts();
    }, 4_000);
  }

  function draftsTaktStop() {
    if (state.draftsUhr) window.clearInterval(state.draftsUhr);
    state.draftsUhr = 0;
  }

  function applyFormImages(memo) {
    if (!memo) return memo;
    Object.entries(state.formImages || {}).forEach(([key, image]) => setImageAt(memo, key, image));
    return memo;
  }

  function answersToForm(saved, row = {}) {
    const a = defaultAnswers(questions);
    const src = saved && typeof saved === "object" ? saved : {};
    a.company_named = src.company_named === "no" ? "no" : "yes";
    const firma = String(src.company || row.company || "").trim();
    if (firma && firma !== company) {
      a.company_mode = "custom";
      a.company_text = firma;
    } else {
      a.company_mode = "auto";
    }
    a.images = src.images === "upload" ? "upload" : "auto";
    a.benchmarks = src.benchmarks_mode === "custom" ? "custom" : "auto";
    (Array.isArray(src.benchmarks) ? src.benchmarks : []).forEach((item, i) => {
      a[`bench_${i}_name`] = item?.name || "";
      a[`bench_${i}_text`] = item?.text || "";
      a[`bench_${i}_tag`] = item?.tag || "";
    });
    const eigene = src.memo_fields && typeof src.memo_fields === "object" ? src.memo_fields : {};
    for (const [key, wert] of Object.entries(eigene)) a[`memo_${key}`] = String(wert || "");
    a.storyline = Object.keys(eigene).length || src.storyline ? "custom" : "auto";
    a.storyline_text = src.storyline || "";
    a.cta = src.cta ? "custom" : "auto";
    a.cta_text = src.cta || "";
    a.memo_track = src.memo_track === "cmo100" ? "cmo100" : "theme";
    a.sources = src.sources ? "custom" : "auto";
    a.sources_text = src.sources || "";
    a.caption = src.caption_mode === "custom" ? "custom" : src.caption_mode === "ai_tone" ? "ai_tone" : "ai";
    a.caption_text = src.caption || "";
    if (src.bild_stil) a.bild_stil = String(src.bild_stil);
    a.profile = src.profile === "private" ? "private" : "roots";
    a.design = src.design || (src.theme === "dark" ? "roots-dunkel" : "roots-hell");
    if (src.asset_type) a.asset_type = src.asset_type;
    if (src.variant) a.variant = src.variant;
    if (src.theme === "dark") a.look = "dunkel";
    if (src.slides) {
      const n = String(src.slides);
      if (["8", "10", "12"].includes(n)) a.slide_count = n;
      else { a.slide_count = "custom"; a.slide_count_text = n; }
    }
    if (Array.isArray(src.slide_types) && src.slide_types.length) {
      a.slide_mix = "custom";
      a.slide_pick = src.slide_types.join(",");
      a.slide_cover = src.slide_types.find((key) => SLIDE_ROLE[key] === "cover") || "";
      a.slide_content = src.slide_types.filter((key) => !SLIDE_ROLE[key]).join(",");
      a.slide_end = src.slide_types.find((key) => SLIDE_ROLE[key] === "end") || "";
    }
    return a;
  }

  async function openDraft(id) {
    try {
      return await openDraftInnen(id);
    } finally {
      if (state.oeffnet) { state.oeffnet = false; render(); }
    }
  }

  async function openDraftInnen(id) {
    draftsTaktStop();
    state.formError = "";
    try {
      const res = await api("get_asset", { asset_id: id });
      const row = res && typeof res === "object" ? (res.asset || res) : {};
      if (!row.id) throw new Error("Entwurf nicht gefunden.");
      state.oeffnet = false;
      state.assetId = row.id;
      state.owned = Boolean(row.owner_id);
      state.nurLesen = res?.eigen === false;
      state.captionInfo = { model: row.model, cost_eur: row.cost_eur, created_at: row.created_at };
      state.ki = { offen: false, verlauf: kiVerlaufAusPayload(row.payload?.ki_chat), stats: row.payload?.ki_chat_stats || null };
      state.toneScore = row.payload?.tone_score?.score !== undefined ? { ...row.payload.tone_score, text: String(row.payload.post_text || "") } : null;
      state.autor = res?.autor && res.eigen === false ? { name: String(res.autor.name || ""), avatar_url: String(res.autor.avatar_url || "") } : null;
      state.memoSend = res && typeof res === "object" ? (res.memo_send || null) : null;
      state.answers = answersToForm(row.answers, row);
      state.toneGenutzt = toneGenutzt(row.answers);
      state.forecastMs = Number(row.forecast_ms) || 0;
      if (row.status === "running") {
        state.step = "draft";
        state.busy = true;
        state.error = "";
        state.cancelRequested = false;
        state.leftRunning = false;
        if (row.model) state.laufModell = String(row.model);
        if (Array.isArray(row.run_log)) state.laufLog = row.run_log;
        if (row.stage) state.ladeAbschnitt = String(row.stage);
        render();
        if (row.created_at) {
          const t = Date.parse(row.created_at);
          if (Number.isFinite(t)) state.ladeStart = t;
        }
        if (Array.isArray(row.run_log)) state.laufLog = row.run_log;
        ladeTaktStart();
        const fertig = await warteAufAsset(row.id);
        if (state.cancelRequested) return;
        if (fertig.status === "error") throw new Error(fertig.error_message || "Der Entwurf ist fehlgeschlagen.");
        state.assetId = fertig.id || state.assetId;
        adoptPayload(fertig.payload || fertig);
        applyFormImages(state.memo);
        await compactAdoptedImages();
        state.busy = false;
        ladeTaktStop();
        render();
        bildNachholen(fertig.payload);
        return;
      }
      if (row.status === "error") {
        state.step = "draft";
        state.busy = false;
        state.error = row.error_message || "Der Entwurf ist fehlgeschlagen.";
        state.payload = null;
        render();
        return;
      }
      adoptPayload(row.payload || row);
      if (isMemo && row.edited_html) restoreMemoEdits(row.edited_html);
      else {
        applyFormImages(state.memo);
        await compactAdoptedImages();
      }
      state.step = "draft";
      state.busy = false;
      state.error = "";
      render();
      void verkleinerePrivatBild();
      bildNachholen(row.payload);
    } catch (err) {
      state.formError = err && err.message ? fehlerKlartext(String(err.message)) : "Entwurf konnte nicht geöffnet werden.";
      state.step = "form";
      state.formTab = "drafts";
      state.busy = false;
      ladeTaktStop();
      render();
      draftsTaktStart();
    }
  }

  /** Sichtbare Fragen in ihrer Reihenfolge. Bedingte Fragen fallen raus, sobald
   *  ihre Bedingung nicht mehr gilt. */
  function aktiveFragen() {
    // Den Absender ROOTS waehlt nur, wer das Recht im Admin-Center hat; alle
    // anderen posten ueber das Privatprofil, die Frage entfaellt.
    return questions.filter((q) => (!q.when || q.when(state.answers)) && !(q.key === "profile" && !state.rootsAssets)
      // Privat: kein Tool-Layout und keine Caption-Wahl. Text im eigenen
      // Tonfall, Visual im Stil des staerksten eigenen Posts.
      && !(state.answers.profile === "private" && PRIVAT_OHNE.has(q.key)));
  }

  /** Position im Fragebogen. Immer ueber den Schluessel, nie ueber einen Index:
   *  bedingte Fragen aendern die Laenge der Liste mitten im Ausfuellen. */
  function schrittIndex(fragen = aktiveFragen()) {
    if (state.stepKey === ENDE) return fragen.length;
    const i = fragen.findIndex((q) => q.key === state.stepKey);
    return i >= 0 ? i : 0;
  }

  function setzeSchritt(key) {
    state.stepKey = key;
    // Die rechte Vorschau springt beim Rollenwechsel auf die passende Folie.
    // Innerhalb desselben Schritts darf der Nutzer danach frei weiterblaettern.
    if (!isMemo && state.answers.asset_type === "carousel") {
      if (key === "slide_cover") state.prevIndex = 0;
      else if (key === "slide_content") state.prevIndex = 1;
      else if (key === "slide_end") state.prevIndex = Math.max(0, fragebogenCarouselVarianten().length - 1);
    }
    if (isMemo) {
      state.memoFokus = "";
      state.fokusZiel = null;
      const seite = memoSeiteZurFrage();
      if (seite) state.prevIndex = seite - 1;
    }
    if (key && key !== ENDE && !state.stepSeen.includes(key)) state.stepSeen.push(key);
  }

  /** Der Schluessel der Frage nach der aktuellen, oder das Ende. */
  function naechsterSchritt() {
    const fragen = aktiveFragen();
    const i = schrittIndex(fragen);
    return fragen[i + 1]?.key || ENDE;
  }

  function vorherigerSchritt() {
    const fragen = aktiveFragen();
    const i = schrittIndex(fragen);
    return fragen[Math.max(0, i - 1)]?.key || fragen[0]?.key || "";
  }

  /** Fertig heisst: der Fragebogen ist durchlaufen und jede Frage traegt eine
   *  Antwort. Solange noch eine Karte offen steht, ist er es nicht. */
  function fragebogenFertig() {
    return state.stepKey === ENDE && aktiveFragen().every(frageErledigt);
  }

  /** Was in der zusammengeklappten Zeile als Antwort steht. */
  function antwortLabel(q) {
    if (q.art === "memo-pages") {
      const felder = q.sections.flatMap((abschnitt) => abschnitt.fields);
      const gefuellt = felder.filter((f) => memoFeldWert(f.key).trim()).length;
      if (!gefuellt) return "das Modell schreibt";
      return `${gefuellt} von ${felder.length} Feldern selbst`;
    }
    if (q.art === "multi-content") {
      const gewaehlt = inhaltsArten();
      return gewaehlt.length === 1 ? "1 Inhaltsfolie" : `${gewaehlt.length} Inhaltsfolien`;
    }
    if (q.art === "frame") {
      const wert = q.role === "cover" ? state.answers.slide_cover : state.answers.slide_end;
      return wert ? variantenName(wert) : "noch nicht gewählt";
    }
    if (q.art === "design") return aktivesDesign().name;
    if (q.art === "bildstil") return (state.bildStile || []).find((st) => st.id === (state.answers.bild_stil || BILDSTIL_START))?.name || "LinkedIn Beitrag Privat";
    if (q.art === "dropdown") {
      const optionen = layoutOptionen(false);
      const treffer = optionen.find(([key]) => key === state.answers[q.key]);
      return treffer ? treffer[1] : optionen[0][1];
    }
    const wert = state.answers[q.key];
    const treffer = (q.options || []).find(([key]) => key === wert);
    const label = treffer ? treffer[1] : String(wert || "");
    if (q.free && wert === q.free.on) {
      const text = String(state.answers[q.free.key] || "").trim();
      if (text) return text.length > 60 ? `${text.slice(0, 60)}…` : text;
    }
    return label;
  }

  /** Eine Frage gilt als erledigt, sobald sie eine belastbare Antwort traegt. */
  function frageErledigt(q) {
    if (!assetQuestionCanAdvance(q.key, state.answers, {
      designsLoaded: state.designsGeladen,
      designCount: state.designs.length,
      toneLoaded: state.toneGeladen,
      toneOfVoice: state.toneOfVoice,
    })) return false;
    // Nicht blockieren: leere Felder schreibt die KI. Was fehlt, zeigt der
    // Klick auf Weiter am Feld, mit Rueckfrage.
    if (q.art === "memo-pages") return true;
    if (q.art === "multi-content") {
      return inhaltsArten().length > 0 && inhaltsArten().every((key) => LOOK[key] === state.answers.look);
    }
    if (q.art === "frame") {
      const wert = q.role === "cover" ? state.answers.slide_cover : state.answers.slide_end;
      return Boolean(wert && SLIDE_ROLE[wert] === q.role && LOOK[wert] === state.answers.look);
    }
    if (q.key === "slide_count") return carouselRequestedSlides(state.answers) > 0;
    if (isMemo && q.key === "cta" && state.answers.cta === "custom") {
      return Boolean(memoFeldWert("cta").trim()) && !memoFeldFehler("cta", memoFeldWert("cta"));
    }
    if (q.free && state.answers[q.key] === q.free.on) {
      return Boolean(String(state.answers[q.free.key] || "").trim());
    }
    if (q.key === "benchmarks" && state.answers.benchmarks === "custom") {
      return !eigeneBenchmarksPruefen();
    }
    return Boolean(state.answers[q.key]);
  }

  /** Weiterspringen ohne Klick nur dort, wo die Wahl die Frage abschliesst:
   *  reine Auswahl ohne Freitext und ohne Mehrfachauswahl. */
  function springtWeiter(q) {
    if (!q) return false;
    if (!frageErledigt(q)) return false;
    if (q.art === "multi-content") return false;
    if (q.art === "memo-pages") return false;
    // Bei der Formatwahl bleibt die Frage offen, damit Einzelbild und Carousel
    // vor dem Weitergehen sichtbar verglichen werden koennen.
    if (q.key === "asset_type") return false;
    if (q.free && state.answers[q.key] === q.free.on) return false;
    if (q.key === "benchmarks" && state.answers.benchmarks === "custom") return false;
    if (q.key === "images" && state.answers.images === "upload") return false;
    // Fehlt der Tonfall, bleibt die Frage offen: der Hinweis mit dem Weg in die
    // Einstellungen darf nicht unter einer zugeklappten Zeile verschwinden.
    if (q.key === "caption" && state.answers.caption === "ai_tone" && state.toneGeladen && !state.toneOfVoice) return false;
    // "Mein Stil" braucht Tonfall und eigene Posts; sonst bleibt die Frage offen.
    if (q.key === "asset_type" && meinStilFehlt()) return false;
    return true;
  }

  /** Die Vorlagen als Karten: Grundton und Akzent sind sofort zu sehen. */
  function designHtml(q) {
    if (state.answers.profile === "private" && !state.designsGeladen) {
      return `<p class="as-hint" aria-live="polite">Design-Vorlagen werden geladen …</p>`;
    }
    if (state.answers.profile === "private" && !state.designs.length) {
      return noticeHtml("fa-swatchbook", DESIGN_FEHLT, "open-designs");
    }
    const liste = designListe();
    const aktiv = aktivesDesign().id;
    // Vorlage des eigenen Posts mit den meisten Impressions.
    const empfohlen = state.answers.profile === "private" ? String(state.vorlageEmpfehlung?.id || "") : "";
    const karten = liste.map((design) => `
      <button type="button" class="as-design${design.id === aktiv ? " is-active" : ""}" data-act="pick-design" data-value="${attr(design.id)}" aria-pressed="${design.id === aktiv ? "true" : "false"}">
        <span class="as-design-probe" data-theme="${attr(design.theme)}">
          <span class="as-design-bar"></span>
          <span class="as-design-zeile"></span>
          <span class="as-design-zeile as-design-zeile--kurz"></span>
        </span>
        <span class="as-design-name">${esc(design.name)}</span>
        ${empfohlen === design.id ? `<span class="as-design-tipp">${esc(Number(state.vorlageEmpfehlung.impressions || 0).toLocaleString("de-DE"))} Impressions</span>` : ""}
      </button>`).join("");
    const eigene = state.answers.profile === "private"
      ? `<button type="button" class="as-linkbtn" data-act="open-designs"><i class="fa-solid fa-sliders"></i>Vorlagen verwalten</button>`
      : "";
    return `<div class="as-designs">${karten}</div>${eigene}`;
  }

  /** Was LinkedIn vom Text erwartet: Hooklaenge, Limits, was der Beleg hergibt.
   *  Steht unter dem Feld, das es betrifft, und rechnet beim Tippen mit. */
  /** Hilfe und Guardrails erst, wenn Text da ist; eingeklappt mit Zaehler. */
  function hilfeInnenHtml(key) {
    const wert = String(state.answers[key] || "");
    if (!wert.trim()) return "";
    const hinweise = feldHinweise(key, wert, { lane: isMemo ? "sales" : "marketing", carousel: !isMemo && state.answers.asset_type === "carousel" });
    if (!hinweise.length) return "";
    const warn = hinweise.filter((h) => h.ton === "warn").length;
    const offen = Boolean(state.hilfeOffen?.[key]);
    return `<button type="button" class="as-hilfe-knopf${warn ? " is-warn" : ""}" data-act="hilfe-toggle" data-key="${attr(key)}" aria-expanded="${offen}">
        <i class="fa-solid ${warn ? "fa-triangle-exclamation" : "fa-shield-halved"}"></i>ROOTS-Guardrails und Schreibhilfe
        <span class="as-hilfe-zahl">${warn ? `${warn} offen` : `${hinweise.length} ok`}</span><i class="fa-solid fa-chevron-down as-hilfe-pfeil"></i></button>
      <div class="as-hilfe-panel${offen ? " is-offen" : ""}"><div>${guideMarkup(hinweise, esc)}</div></div>`;
  }

  function schreibhilfeHtml(key) {
    return `<div class="as-hilfe" data-guide="${attr(key)}">${hilfeInnenHtml(key)}</div>`;
  }

  /** Beim Tippen nur die Hilfe erneuern: ein Neuzeichnen wuerde den Fokus und
   *  die Schreibmarke im Feld verlieren. */
  function aktualisiereSchreibhilfe(key) {
    const host = shell.querySelector(`[data-guide="${key}"]`);
    if (host) host.innerHTML = hilfeInnenHtml(key);
  }


  /** Der Kern einer Frage: Optionen, Freitext und Sonderrenderer. */
  function frageKoerper(q) {
    if (q.art === "dropdown") return dropdownHtml(q);
    if (q.art === "frame") return frameDropdownHtml(q);
    if (q.art === "multi-content") return contentMultiHtml(q);
    if (q.art === "design") return designHtml(q);
    if (q.art === "bildstil") return bildstilFrageHtml();
    if (q.art === "memo-pages") return q.sections.map((abschnitt) => memoSectionHtml(abschnitt)).join("");
    const privatCaption = q.key === "caption" && state.answers.profile === "private";
    const toneFehltHier = state.toneGeladen && !String(state.toneOfVoice || "").trim();
    const optionen = privatCaption ? [...q.options].sort((a, b) => (b[0] === "ai_tone") - (a[0] === "ai_tone")) : q.options;
    const opts = optionen.map(([value, rohLabel]) => {
      const label = privatCaption && value === "ai" ? "KI ohne Tone of Voice" : rohLabel;
      if (privatCaption && value === "ai_tone" && toneFehltHier) {
        return `<div class="as-opt as-opt--aus" title="Kein Tone of Voice hinterlegt">
        <span>${esc(label)}</span>
        <button type="button" class="as-opt-link" data-act="open-tone"><i class="fa-solid fa-gear"></i>In den Einstellungen hinterlegen</button>
      </div>`;
      }
      // Der Look steht am Layout statt in einer eigenen Frage, und die
      // Infografiken tragen den Hinweis, dass ihre Zahlen zu setzen sind.
      const hinweis = q.key !== "variant" ? ""
        : LAYOUT_KEYS.includes(value) ? "Diagramm"
        : LOOK[value] ? LOOK[value] : "";
      return `
      <label class="as-opt">
        <input type="radio" name="as-${attr(q.key)}" value="${attr(value)}"${state.answers[q.key] === value ? " checked" : ""}>
        <span>${esc(label)}</span>${hinweis ? `<i class="as-tag">${esc(hinweis)}</i>` : ""}
      </label>`;
    }).join("");
    const free = q.free && state.answers[q.key] === q.free.on
      ? (Number(q.free.rows) === 1
        ? `<input class="as-free" data-free="${attr(q.free.key)}" aria-label="${attr(q.label)}" placeholder="${attr(q.free.platzhalter || "")}" value="${esc(state.answers[q.free.key] || "")}">`
        : q.key === "caption"
          ? `<div class="as-post-wrap as-free-wrap">${captionFormatLeiste("data-fmt-free")}<textarea class="as-post as-free" data-free="${attr(q.free.key)}" aria-label="${attr(q.label)}" placeholder="${attr(q.free.platzhalter || "")}">${esc(state.answers[q.free.key] || "")}</textarea></div>`
          : `<textarea class="as-free" rows="${q.free.rows}" data-free="${attr(q.free.key)}" aria-label="${attr(q.label)}" placeholder="${attr(q.free.platzhalter || "")}">${esc(state.answers[q.free.key] || "")}</textarea>`)
        + schreibhilfeHtml(q.free.key)
      : "";
    const warnung = q.key === "caption" && state.answers.caption === "ai_tone" && state.toneGeladen && !state.toneOfVoice
      ? noticeHtml("fa-feather", "Tone of Voice ist noch nicht hinterlegt", "open-tone")
      : q.key === "asset_type" && meinStilFehlt()
        ? noticeHtml("fa-feather", state.toneGeladen && !state.toneOfVoice ? "Tone of Voice ist noch nicht hinterlegt" : "Keine eigenen Posts hinterlegt", "open-tone")
        : "";
    if (isMemo && q.key === "cta" && state.answers.cta === "custom") {
      // Derselbe Feldvertrag wie im Abschnitt: es ist dasselbe Feld im Dokument.
      return `<div class="as-opts">${opts}</div><div class="as-mf"><div class="as-mf-block">${memoFeldHtml(memoFeld("cta"))}</div></div>`;
    }
    const benches = q.key === "benchmarks" && state.answers.benchmarks === "custom" ? benchesHtml() : "";
    const slots = q.key === "images" && state.answers.images === "upload" ? slotsHtml() : "";
    const empfehlung = q.key === "slide_count"
      ? `<div data-carousel-guidance-host>${carouselEmpfehlungHtml(carouselRequestedSlides(state.answers))}</div>`
      : "";
    return `<div class="as-opts">${opts}</div>${warnung}${free}${empfehlung}${benches}${slots}`;
  }

  /** Der Weg in die Einstellungen. Das Studio liegt ueber dem Artikel-Popup,
   *  deshalb raeumt die App beide Ebenen weg, bevor sie das Panel oeffnet. */
  function oeffneEinstellungen(panel) {
    if (typeof openSettingsPanel !== "function") {
      notify?.("Die Einstellungen sind von hier nicht erreichbar.", "err");
      return;
    }
    close();
    openSettingsPanel(panel);
  }

  /** Eine fehlende Voraussetzung ist kein roter Zettel, sondern ein Weg:
   *  Aussage plus Knopf, der genau dort landet, wo sie hinterlegt wird. */
  function noticeHtml(icon, text, aktion) {
    return `<div class="as-notice">
      <span class="as-notice-icon"><i class="fa-solid ${attr(icon)}"></i></span>
      <div class="as-notice-text"><b>${esc(text)}</b></div>
      <button type="button" class="as-btn as-btn--primary" data-act="${attr(aktion)}">
        <i class="fa-solid fa-arrow-right"></i>Jetzt konfigurieren
      </button>
    </div>`;
  }

  function formHtml() {
    const fragen = aktiveFragen();
    if (!state.stepKey || (state.stepKey !== ENDE && !fragen.some((q) => q.key === state.stepKey))) {
      setzeSchritt(fragen[0]?.key || ENDE);
    }
    const gesamt = fragen.length;
    const offen = schrittIndex(fragen);
    const fertig = fragebogenFertig();
    const karten = fragen.map((q, i) => {
      if (i > offen) return "";
      if (i < offen) {
        return `<button type="button" class="as-step as-step--done" data-act="step-open" data-key="${attr(q.key)}">
          <span class="as-step-nr"><i class="fa-solid fa-check"></i></span>
          <span class="as-step-label">${esc(q.label)}</span>
          <span class="as-step-wert">${esc(antwortLabel(q))}</span>
          <i class="fa-solid fa-pen as-step-stift"></i>
        </button>`;
      }
      const letzte = i === gesamt - 1;
      const weiter = `<button type="button" class="as-btn as-btn--primary as-step-weiter" data-act="step-next"${frageErledigt(q) ? "" : " disabled"}>
          ${letzte ? '<i class="fa-solid fa-check"></i>Fertig' : 'Weiter<i class="fa-solid fa-arrow-right"></i>'}
        </button>`;
      const zurueck = i > 0
        ? `<button type="button" class="as-btn as-step-zurueck" data-act="step-back"><i class="fa-solid fa-arrow-left"></i>Zurück</button>`
        : "";
      const hinweis = q.hint ? `<p class="as-hint">${esc(q.hint)}</p>` : "";
      const fehler = state.formError && state.formErrorKey === q.key
        ? `<p class="as-form-error">${esc(state.formError)}</p>`
        : "";
      return `<div class="as-step as-step--open" data-stepcard>
        <div class="as-step-kopf">
          <span class="as-step-nr">${i + 1}</span>
          <label>${esc(q.label)}</label>
        </div>
        ${hinweis}
        ${frageKoerper(q)}
        ${fehler}
        <div class="as-step-fuss">${zurueck}${weiter}</div>
      </div>`;
    }).join("");
    const abschlussFehler = state.formError && !state.formErrorKey
      ? `<p class="as-form-error">${esc(state.formError)}</p>`
      : "";
    const abschluss = state.stepKey === ENDE
      ? `<div class="as-step as-step--open as-step--final" data-stepcard>
          <div class="as-step-kopf"><span class="as-step-nr"><i class="fa-solid fa-flag-checkered"></i></span><label>Bereit</label></div>
          ${abschlussFehler}
          <div class="as-step-fuss">
            <button type="button" class="as-btn as-step-zurueck" data-act="step-back"><i class="fa-solid fa-arrow-left"></i>Zurück</button>
            <button type="button" class="as-btn as-btn--primary as-step-weiter" data-act="generate"><i class="fa-solid fa-wand-magic-sparkles"></i>Entwurf erzeugen</button>
          </div>
        </div>`
      : "";
    const wip = isMemo && state.answers.memo_track === "cmo100"
      ? `<div class="as-wip"><strong>100 Tage CMO</strong><p>Diese Unterlage ist ein eigener Sonderfall und noch in Ausarbeitung. Sie ist kein Executive Memo. Für diesen Fall bitte das thematische Executive Memo wählen.</p></div>`
      : "";
    const anteil = Math.round((Math.min(offen, gesamt) / Math.max(1, gesamt)) * 100);
    const kopf = `<div class="as-progress">
      <div class="as-progress-bar"><span style="width:${fertig ? 100 : anteil}%"></span></div>
      <span class="as-progress-text">${fertig ? "Alle Fragen beantwortet" : `Frage ${Math.min(offen + 1, gesamt)} von ${gesamt}`}</span>
    </div>`;
    return `<form class="as-form" data-form>${kopf}${karten}${abschluss}${wip}</form>`;
  }

  /** Formular und Vorschau in einem Zug neu zeichnen. */
  function zeichneForm() {
    readForm();
    if (!isMemo) synchronisiereDesign();
    const form = shell.querySelector(".as-split2-form");
    if (form) form.innerHTML = state.formTab === "drafts" ? draftsHtml() : formHtml();
    zeigeOffeneKarte();
    erneuereVorschau();
    zeichneCaption();
    fitPreview();
  }

  /**
   * Die Vorschau nur dann neu aufbauen, wenn sich ihr Inhalt wirklich geaendert
   * hat. Ein Klick im Fragebogen aendert meist nur den Ausschnitt; das Memo mit
   * seinen eingebetteten Bildern neu einzuhaengen hat dabei sichtbar geflackert.
   */
  /**
   * Der Vergleichswert einer Vorschau. Ohne die Kennung der Buehne, die bei
   * jedem Aufbau neu gezogen wird, und ohne die Blaetterleiste, die die
   * Seitenzahl traegt und fuer sich erneuert wird.
   */
  function vorschauSignatur(html) {
    return String(html)
      .replace(/ data-uid="[^"]*"/g, "")
      .replace(/<div data-prevnav>[\s\S]*$/, "");
  }

  /**
   * Dieselbe Vorschau, aber gemerkt. Der Bildschirmaufbau setzt sie direkt in
   * seine Vorlage; ohne diesen Merker hielt der Vergleich den ersten Klick
   * danach fuer eine Aenderung und baute alles neu auf.
   */
  function livePreviewGemerkt() {
    const html = livePreviewHtml();
    state.prevHtml = vorschauSignatur(html);
    return html;
  }

  function erneuereVorschau() {
    const prev = shell.querySelector("[data-livepreview]");
    if (!prev) return;
    const html = livePreviewHtml();
    const vergleich = vorschauSignatur(html);
    if (vergleich !== state.prevHtml || !prev.firstChild) {
      prev.innerHTML = html;
      state.prevHtml = vergleich;
    }
    const nav = prev.querySelector("[data-prevnav]");
    if (nav) nav.innerHTML = blaetterNavHtml();
  }

  /** Die offene Frage in die Mitte des Sichtfelds. "nearest" liess sie an der
   *  unteren Kante kleben, und wer unten stand, sah die naechste Frage nicht. */
  function zeigeOffeneKarte() {
    const karte = shell.querySelector("[data-stepcard]");
    const box = karte && karte.closest(".as-content");
    if (!karte || !box || box.scrollHeight <= box.clientHeight) return;
    const kr = karte.getBoundingClientRect();
    const br = box.getBoundingClientRect();
    const ziel = box.scrollTop + (kr.top - br.top) - Math.max(0, (br.height - kr.height) / 2);
    box.scrollTop = Math.max(0, ziel);
  }

  function readForm() {
    const form = shell.querySelector("[data-form]");
    if (!form) return;
    // Beim Selbstschreiben steht jeder Bildplatz im Abschnitt. Was leer bleibt,
    // fuellt das Modell beim Erzeugen; was hochgeladen ist, bleibt stehen, weil
    // die eigenen Motive vor der Suche in die Nutzlast gehen.
    if (state.answers.storyline === "custom") state.answers.images = "auto";
    // Waehlt die KI das Layout, darf keine alte eigene Wahl stehen bleiben.
    if (state.answers.variant_mode !== "custom") state.answers.variant = "auto";
    for (const q of questions) {
      const checked = form.querySelector(`input[name="as-${CSS.escape(q.key)}"]:checked`);
      if (checked) state.answers[q.key] = checked.value;
      if (q.free) {
        const box = form.querySelector(`[data-free="${CSS.escape(q.free.key)}"]`);
        if (box) state.answers[q.free.key] = box.value;
      }
    }
    form.querySelectorAll("[data-memofeld]").forEach((box) => {
      state.answers[`memo_${box.getAttribute("data-memofeld")}`] = box.value;
    });
    form.querySelectorAll("[data-bench]").forEach((box) => {
      const key = box.getAttribute("data-bench") || "";
      const [i, feld] = key.split("-");
      if (feld) state.answers[`bench_${i}_${feld}`] = box.value;
    });
  }

  function eigeneBenchmarks() {
    return [0, 1, 2].map((i) => ({
      name: String(state.answers[`bench_${i}_name`] || "").trim(),
      text: String(state.answers[`bench_${i}_text`] || "").trim(),
      tag: String(state.answers[`bench_${i}_tag`] || "").trim(),
    }));
  }

  function eigeneBenchmarksPruefen() {
    const liste = eigeneBenchmarks();
    const voll = liste.filter((item) => item.name && item.text && item.tag);
    if (voll.length < 3) {
      return "Bitte drei Benchmarks mit Name, Handlung und Lehre. Beispiel: Decathlon | Hat die Eigenmarken unter eine Führung gestellt | Marke vor Fläche";
    }
    const beispiel = BENCH_EXAMPLE.map((item) => item.name.toLowerCase()).sort().join("|");
    const namen = liste.map((item) => item.name.toLowerCase()).sort().join("|");
    if (namen === beispiel) {
      return "Das Beispiel zeigt nur die Form. Bitte drei Benchmarks einsetzen, die denselben Hebel wie dieses Signal schon gezogen haben.";
    }
    const duenn = liste.find((item) => item.text.length < 24);
    if (duenn) return `„${duenn.name}“ braucht eine konkrete Handlung, nicht nur den Namen.`;
    return "";
  }

  /* ── Schritt 2: Entwurf erzeugen ── */

  /** Fehler stehen an der Frage, die sie ausgeloest hat, und oeffnen sie. */
  function formFehler(key, text) {
    state.formError = text;
    state.formErrorKey = key;
    if (key) setzeSchritt(key);
    zeichneForm();
  }

  /** Hinweis vor dem Entwurf: Signal ohne zeigbare Marke. true = trotzdem erstellen. */
  function markenHinweis() {
    return new Promise((fertig) => {
      const box = document.createElement("div");
      box.className = "as-crop";
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true");
      box.innerHTML = `<div class="as-crop-card as-marken-card">
        <h3><i class="fa-solid fa-triangle-exclamation" style="color:#d97706;margin-right:8px;"></i>Signal ohne Markenbezug</h3>
        <p style="margin:0;font-size:14px;color:#475569;line-height:1.5;">In diesem Signal steckt keine Marke, die sich im Bild sinnvoll zeigen lässt. Das Bild wird dadurch voraussichtlich schwächer.</p>
        <footer class="as-crop-actions">
          <button type="button" class="as-btn" data-wahl="nein">Abbrechen</button>
          <button type="button" class="as-btn as-btn--primary" data-wahl="ja">Trotzdem erstellen</button>
        </footer></div>`;
      const ende = (wert) => { box.remove(); fertig(wert); };
      box.addEventListener("click", (e) => {
        const knopf = e.target.closest("[data-wahl]");
        if (knopf) ende(knopf.dataset.wahl === "ja");
        else if (e.target === box) ende(false);
      });
      (document.getElementById("as-overlay") || document.body).appendChild(box);
      box.querySelector('[data-wahl="ja"]').focus();
    });
  }

  async function generate() {
    if (state.busy || state.markenLaeuft) return;
    readForm();
    if (isMemo && state.answers.memo_track === "cmo100") {
      formFehler("memo_track", "Das 100-Tage-CMO-Dokument ist noch in Ausarbeitung. Es ist kein Executive Memo. Bitte das thematische Executive Memo wählen.");
      return;
    }
    if (isMemo && state.answers.benchmarks === "custom") {
      const mangel = eigeneBenchmarksPruefen();
      if (mangel) {
        formFehler("benchmarks", mangel);
        return;
      }
    }
    if (!isMemo && state.answers.caption === "ai_tone" && state.toneGeladen && !state.toneOfVoice) {
      formFehler(state.answers.profile === "private" ? "asset_type" : "caption", TONE_FEHLT);
      return;
    }
    if (!isMemo && state.answers.caption === "custom" && !String(state.answers.caption_text || "").trim()) {
      formFehler("caption", "Für eine selbst geschriebene Caption fehlt der Text.");
      return;
    }
    if (!isMemo && state.answers.asset_type === "carousel") {
      const anzahl = carouselRequestedSlides(state.answers);
      if (!anzahl) {
        formFehler(state.answers.slide_mix === "custom" ? "slide_content" : "slide_count", `Bitte eine gültige Anzahl zwischen 2 und ${LINKEDIN_DOCUMENT_PAGE_MAX} angeben.`);
        return;
      }
      if (state.answers.slide_mix === "custom") {
        const probleme = manualCarouselSelectionIssues(gewaehlteArten(), state.answers.look);
        if (probleme.length) {
          const key = !state.answers.slide_cover ? "slide_cover" : !state.answers.slide_end ? "slide_end" : "slide_content";
          formFehler(key, probleme.join(" "));
          return;
        }
      }
    }
    // Privatprofil mit Bild: gibt das Signal keine zeigbare Marke her, wird das
    // Bild schwaecher. Vorher fragen, Pruefung scheitert still.
    if (!isMemo && articleId && state.answers.profile === "private"
      && (state.answers.asset_type !== "carousel" || state.kiVisual) && state.markenOk !== articleId) {
      state.markenLaeuft = true;
      const check = await api("marken_check", { article_id: articleId }).catch(() => null);
      const weiter = !(check?.geprueft && !check.markenbezug) || await markenHinweis();
      state.markenLaeuft = false;
      if (!weiter) return;
      state.markenOk = articleId;
    }
    const gewaehlt = state.answers.variant;
    const anzahl = !isMemo && state.answers.asset_type === "carousel" ? carouselRequestedSlides(state.answers) : 1;
    const antworten = { ...state.answers, layout: gewaehlt, slide_count: String(anzahl), slides: anzahl };
    // Wer erst selbst gewaehlt hat und dann auf "KI soll waehlen" zurueck
    // geht, hat seine Folge widerrufen. Sie mitzuschicken haette den Server
    // weiter manuell pruefen lassen - und an der fehlenden Endfolie scheitern.
    if (isMemo || antworten.asset_type !== "carousel" || antworten.slide_mix !== "custom") {
      antworten.slide_pick = "";
      antworten.slide_cover = "";
      antworten.slide_content = "";
      antworten.slide_end = "";
    }
    state.formError = "";
    state.formErrorKey = "";
    state.nurLesen = false;
    state.autor = null;
    state.step = "draft";
    state.busy = true;
    state.error = "";
    state.cancelRequested = false;
    state.leftRunning = false;
    draftsTaktStop();
    render();
    ladeTaktStart(true);
    try {
      const res = await api("generate_asset", {
        kind: assetKind,
        article_id: articleId || null,
        answers: antworten,
        image_uploads: isMemo ? state.formImages : undefined,
      });
      // Notbremse oder Ueberlast: der Server hat keinen Auftrag angelegt.
      if (res && res.skipped) throw new Error(`Der Signal Layer ist gerade ausgelastet und nimmt keine neuen Entwürfe an. Bitte in ein paar Minuten erneut versuchen.${res.reason ? `\n---\n${res.reason}` : ""}`);
      const row = res && typeof res === "object" ? (res.asset || res) : {};
      if (!row.id) throw new Error("Der Server hat keinen Entwurf angelegt. Bitte erneut versuchen.");
      if (state.cancelRequested) {
        // "Im Hintergrund" kam, bevor der Server die Kennung geliefert hatte:
        // jetzt nachholen, sonst fehlt die Meldung unten rechts.
        if (state.leftRunning && row.id && row.status === "running") {
          hintergrundMerken({
            id: row.id, kind: assetKind, answers: state.answers, optionen: startOptionen,
            start: state.ladeStart || Date.now(), forecastMs: Number(row.forecast_ms) || state.forecastMs || 0, stage: row.stage || "lesen", log: row.run_log || [],
          });
        }
        return;
      }
      state.assetId = row.id || null;
      state.owned = Boolean(row.owner_id);
      state.memoSend = null;
      uebernehmeLaufstand(row);
      const fertig = row.status === "running" ? await warteAufAsset(row.id) : row;
      // Ohne eingefrorene Antworten zaehlt, was der Server bekommen hat.
      state.captionInfo = { model: fertig?.model, cost_eur: fertig?.cost_eur, created_at: fertig?.created_at };
      state.toneScore = null;
      state.ki = { offen: false, verlauf: [] };
      state.toneGenutzt = fertig?.answers ? toneGenutzt(fertig.answers)
        : state.answers.caption === "ai_tone" && Boolean(String(state.toneOfVoice || "").trim());
      if (state.cancelRequested) return;
      if (fertig.status === "error") throw new Error(fertig.error_message || "Der Entwurf ist fehlgeschlagen.");
      state.assetId = fertig.id || state.assetId;
      adoptPayload(fertig.payload || fertig);
      applyFormImages(state.memo);
      await compactAdoptedImages();
      state.busy = false;
      ladeTaktStop();
      // Mit offenen Stellen geht es direkt in die Bearbeitung, dort sind sie markiert.
      if (pruefHinweise().length) state.step = "edit";
      render();
      // Privatprofil: das Visual im Stil der eigenen Posts gleich hinterher.
      // Einzelbild: Bild im gewaehlten Bildstil aus dem Bildtool.
      // Einzelbild baut der Server direkt nach dem Text; hier nur warten.
      if (!isMemo && state.answers.profile === "private" && state.answers.asset_type !== "carousel") void wartePrivatBild();
      else if (!isMemo && state.answers.profile === "private" && state.kiVisual) void baueKiVisuals();
    } catch (err) {
      if (state.cancelRequested) return;
      state.busy = false;
      ladeTaktStop();
      // Reisst die Leitung, laeuft der Auftrag auf dem Server weiter. Ihn als
      // gescheitert zu zeigen und den Entwurf zu verwerfen waere falsch.
      if (istNetzFehler(err) && state.assetId) state.leftRunning = true;
      state.error = (err && err.message) ? String(err.message) : String(err || "Unbekannter Fehler");
      state.payload = null;
      render();
    }
  }

  /**
   * Fragt den Auftrag ab, bis er fertig ist. Kein Zeitlimit: solange der
   * Server running meldet (Puls lebt), wartet das Studio. Abbruch nur durch
   * den Nutzer oder wenn der Auftrag selbst auf done/error geht.
   *
   * Ein verlorener Abruf beendet nichts. Der Auftrag laeuft auf dem Server
   * weiter; nur diese eine Frage kam nicht an. Vorher hat ein einziger
   * Aussetzer den fast fertigen Entwurf verworfen, und im Studio stand
   * „Load failed".
   */
  async function warteAufAsset(id) {
    let wartezeit = 800;
    let aussetzer = 0;
    for (;;) {
      if (state.cancelRequested) return state.leftRunning
        ? { id, status: "running" }
        : { id, status: "error", error_message: "Vom Nutzer abgebrochen." };
      await new Promise((r) => setTimeout(r, wartezeit));
      wartezeit = Math.min(wartezeit + 200, 1_200);
      if (state.cancelRequested) return state.leftRunning
        ? { id, status: "running" }
        : { id, status: "error", error_message: "Vom Nutzer abgebrochen." };
      let row;
      try {
        const res = await mitFrist(api("get_asset", { asset_id: id }), POLL_FRIST_MS);
        row = res && typeof res === "object" ? (res.asset || res) : {};
        aussetzer = 0;
      } catch (fehler) {
        if (!istNetzFehler(fehler)) throw fehler;
        aussetzer += 1;
        if (aussetzer >= POLL_NETZ_VERSUCHE) {
          const abriss = new Error("Die Verbindung zum Server ist abgerissen. Der Entwurf läuft dort weiter und steht unter Entwürfe, sobald er fertig ist.");
          abriss.netz = true;
          throw abriss;
        }
        await new Promise((r) => setTimeout(r, 1_500 * aussetzer));
        continue;
      }
      uebernehmeLaufstand(row);
      if (row.status && row.status !== "running") return row;
    }
  }

  function adoptPayload(raw) {
    const data = raw && typeof raw === "object" ? raw : {};
    state.payload = data;
    state.captionPruefung = data.caption_pruefung && typeof data.caption_pruefung === "object" ? data.caption_pruefung : null;
    // Ein neuer Stand beginnt CI-konform; ein gespeicherter bringt seine
    // Freigabe selbst mit (restoreMemoEdits).
    state.ciFrei = false;
    state.pruefZu = false;
    state.pruefErledigt = new Set();
    freiVerlauf.length = 0;
    freiZukunft.length = 0;
    // Ein fertiger Entwurf beginnt auf Seite 1. Der Fragebogen blaettert die
    // Vorschau zur gerade bearbeiteten Seite; danach stand das neue Memo auf
    // der letzten Seite, weil die letzte Frage dort lag.
    state.prevIndex = 0;
    // Der Server hat die Vorlage beim Erzeugen festgeschrieben. Ein spaeter
    // geoeffneter Entwurf zeigt deshalb dieselbe Fusszeile wie damals.
    if (data.chrome && typeof data.chrome === "object") {
      state.chrome = {
        footer_left: String(data.chrome.footer_left || ""),
        domain: String(data.chrome.domain || ""),
        logo: String(data.chrome.logo || ""),
        custom: Boolean(data.chrome.custom),
        stil: data.chrome.stil && typeof data.chrome.stil === "object" ? data.chrome.stil : null,
      };
    }
    state.stage.theme = data.theme === "dark" ? "dark" : (state.answers.theme === "dark" ? "dark" : "light");
    if (isMemo) {
      state.memo = normalizeMemo(data);
      state.slides = [];
      state.postText = "";
    } else {
      const list = toArray(data.slides);
      state.slides = (list.length ? list : [{}]).map(normalizeSlide);
      const gewaehltesLayout = state.answers.variant;
      if (gewaehltesLayout && LAYOUT_KEYS.includes(gewaehltesLayout)) {
        state.slides.forEach((slide) => { slide.variant = gewaehltesLayout; });
      }
      state.memo = null;
      state.postText = sterneZuFett(data.post_text);
    }
  }

  function normalizeSlide(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const variant = VARIANT_KEYS.includes(src.variant) ? src.variant : "B";
    const stats = toArray(src.stats);
    const steps = toArray(src.steps);
    return {
      uid: uid(),
      variant,
      kicker: String(src.kicker || ""),
      title: String(src.title || ""),
      subtitle: String(src.subtitle || ""),
      quote: String(src.quote || ""),
      attribution: String(src.attribution || ""),
      stat: {
        value: String(src.stat?.value || ""),
        label: String(src.stat?.label || ""),
      },
      stats: stats.map((item) => ({ value: String(item?.value || ""), label: String(item?.label || "") })),
      bullets: toArray(src.bullets).map((line) => String(line || "")),
      steps: steps.map((item, index) => ({
        n: String(item?.n || String(index + 1).padStart(2, "0")),
        title: String(item?.title || ""),
        text: String(item?.text || ""),
      })),
      myth: String(src.myth || ""),
      fact: String(src.fact || ""),
      takeaway: String(src.takeaway || ""),
      footerLeft: String(src.footer_left || state.chrome.footer_left || (state.chrome.custom ? "" : "ROOTS Consultants")),
      imageHint: String(src.image_hint || ""),
      slot_a: String(src.slot_a || ""),
      slot_b: String(src.slot_b || ""),
      slot_c: String(src.slot_c || ""),
      slot_d: String(src.slot_d || ""),
      slot_center: String(src.slot_center || ""),
      counts: {
        stats: Math.max(3, stats.length || 0),
        steps: Math.max(3, steps.length || 0),
      },
      image: { src: "", pos: "50% 50%" },
      html: {},
      // KI-Gestaltung im eigenen Stil und die Vorlage, aus der sie entstand.
      ki_layout: variant === "KI" ? String(src.ki_layout || "") : "",
      ki_basis: String(src.ki_basis || ""),
      ki_bild_stil: String(src.ki_bild_stil || ""),
      ki_bild_meta: src.ki_bild_meta && typeof src.ki_bild_meta === "object" ? src.ki_bild_meta : null,
    };
  }

  /**
   * Visual im Stil des staerksten eigenen Posts, Folie fuer Folie. Jede Folie
   * ist ein eigener Serveraufruf; die Titelfolie zuerst, die folgenden
   * uebernehmen ihre Gestaltung.
   */
  function hatPrivatBild(slide) {
    return Boolean(slide && slide.variant === "KI" && slide.ki_layout);
  }

  /** Stand des Server-Bilds beim Oeffnen eines Entwurfs. */
  function bildNachholen(payload) {
    if (isMemo || state.answers.profile !== "private" || state.answers.asset_type === "carousel") return;
    if (hatPrivatBild(state.slides[0])) return;
    const stand = (payload && payload.privat_bild) || {};
    const alter = Date.now() - Date.parse(stand.zeit || 0);
    if (stand.status === "laeuft" && alter < 4 * 60_000) { void wartePrivatBild(); return; }
    if (stand.status === "client" && !state.nurLesen) { void baueKiVisuals(); return; }
    state.kiFortschritt = { fertig: 0, gesamt: 1, fehler: stand.status === "fehler" ? fehlerKlartext(String(stand.fehler || "")) : "", bild: true };
    render();
  }

  /** Wartet auf das Bild, das der Server nach dem Text baut. */
  async function wartePrivatBild() {
    if (state.kiLaeuft || !state.assetId) return;
    const id = state.assetId;
    state.kiLaeuft = true;
    state.kiFortschritt = { fertig: 0, gesamt: 1, fehler: "", bild: true };
    render();
    const start = Date.now();
    let ergebnis = "zeit";
    while (Date.now() - start < 200_000) {
      await new Promise((r) => setTimeout(r, 4_000));
      if (state.assetId !== id || !openInstance) return;
      const res = await api("get_asset", { asset_id: id }).catch(() => null);
      const row = res && typeof res === "object" ? (res.asset || res) : {};
      const payload = row.payload || {};
      const neu = Array.isArray(payload.slides) ? payload.slides[0] : null;
      if (hatPrivatBild(neu) && state.slides[0]) {
        ["variant", "ki_layout", "ki_basis", "ki_typ", "ki_bild_stil", "ki_bild_meta"].forEach((k) => { if (neu[k] !== undefined) state.slides[0][k] = neu[k]; });
        state.slides[0].html = {};
        state.privatBildStil = String(neu.ki_bild_meta?.stil || "");
        ergebnis = "fertig";
        break;
      }
      const stand = payload.privat_bild || {};
      const schritt = stand.schritt === "auftrag" ? "Bildauftrag wird geschrieben"
        : stand.schritt === "visual" ? `${stand.modell || "KI"} erzeugt das Visual`
        : stand.schritt === "pruefung" ? "CI-Prüfung läuft" : "";
      if (schritt && schritt !== state.visualSchritt) { state.visualSchritt = schritt; render(); }
      if (stand.status === "fehler") { ergebnis = "fehler"; state.kiFortschritt.fehler = fehlerKlartext(String(stand.fehler || "")) || "Das Visual konnte nicht erstellt werden."; break; }
      if (stand.status === "client") { ergebnis = "client"; break; }
      // Ohne jeden Stand nach 20 s hat der Server nicht uebernommen: selbst bauen.
      if (!stand.status && Date.now() - start > 20_000) { ergebnis = "client"; break; }
    }
    state.kiLaeuft = false;
    state.visualSchritt = "";
    if (ergebnis === "zeit") state.kiFortschritt.fehler = "Das Bild braucht ungewöhnlich lange. Bitte erneut versuchen.";
    if (ergebnis === "fertig") state.kiFortschritt.fertig = 1;
    render();
    if (ergebnis === "fertig") void verkleinerePrivatBild();
    if (ergebnis === "client" && !state.nurLesen) void baueKiVisuals();
  }

  async function baueKiVisuals() {
    if (state.nurLesen) return;
    if (isMemo || state.kiLaeuft || !state.assetId || state.answers.profile !== "private") return;
    if (state.answers.asset_type !== "carousel") { await bauePrivatBild(); return; }
    if (!state.kiVisual) return;
    state.kiLaeuft = true;
    state.kiFortschritt = { fertig: 0, gesamt: state.slides.length, fehler: "" };
    render();
    for (let i = 0; i < state.slides.length; i += 1) {
      try {
        const res = await api("ki_visual_slide", { asset_id: state.assetId, index: i });
        const slide = state.slides[i];
        if (slide && res?.html) {
          slide.ki_basis = slide.ki_basis || slide.variant;
          slide.variant = "KI";
          slide.ki_layout = String(res.html);
          slide.html = {};
        }
        if (slide && res?.bild_moeglich) {
          render();
          // Gemini malt die Buehne; ohne Schluessel oder Guthaben bleibt die Vorlage.
          const bild = await api("ki_visual_bild", { asset_id: state.assetId, index: i }).catch(() => null);
          if (bild?.html) slide.ki_layout = String(bild.html);
        }
        state.kiFortschritt.fertig = i + 1;
        render();
      } catch (err) {
        state.kiFortschritt.fehler = err && err.message ? fehlerKlartext(String(err.message)) : "Visual konnte nicht gebaut werden.";
        break;
      }
    }
    state.kiLaeuft = false;
    render();
  }

  function meinStilFehlt() {
    // Eigene Posts braucht nur das Carousel; das Einzelbild kommt aus dem Bildstil.
    return state.answers.profile === "private"
      && ((state.toneGeladen && !state.toneOfVoice) || (state.designsGeladen && !state.kiVisual && state.answers.asset_type === "carousel"));
  }

  /**
   * Einzelbild im Privatprofil: der Server baut das Bild wie das
   * Image-Generation-Tool (Masterprompt, Serienreferenzen, CI-Pruefung). Hier
   * kommt bei rootsLogo-Stilen die Wortmarke drauf, dann wird es als JPEG
   * abgelegt. Das Gateway nimmt nur rund 512 KB an.
   */
  async function bauePrivatBild(optionen = {}) {
    const slide = state.slides[0];
    if (!slide) return;
    harvest();
    state.kiLaeuft = true;
    state.kiFortschritt = { fertig: 0, gesamt: 1, fehler: "", bild: true };
    render();
    kiEditorZeichne();
    try {
      // Aus dem KI-Editor: fertiger Bildauftrag, beim Anpassen das aktuelle Bild als Vorlage.
      const res = await api("privat_bild", {
        asset_id: state.assetId, post_text: state.postText || "",
        ...(optionen.auftrag ? { chat_auftrag: optionen.auftrag } : {}),
        ...(optionen.referenz_id ? { referenz_id: optionen.referenz_id } : {}),
        ...(optionen.auftrag && optionen.text_freigabe?.length ? { text_freigabe: optionen.text_freigabe } : {}),
        // Hochgeladene Stilreferenz, klein gehalten wegen der Grenze je Anfrage.
        ...(optionen.stil_referenz ? { stil_referenz: optionen.stil_referenz, anhang_rolle: optionen.anhang_rolle || "stil", anhang_hinweis: optionen.anhang_hinweis || "" } : {}),
        // Vorlage klein halten: das Gateway nimmt nur rund 512 KB je Anfrage.
        ...(optionen.anpassen && privatBildSrc() ? { bild_basis: await alsJpegUnter(privatBildSrc(), optionen.stil_referenz ? 300000 : 330000) } : {}),
      });
      if (!res?.bild) throw new Error("Bild konnte nicht generiert werden.");
      let bild = String(res.bild);
      if (res.stil?.roots_logo && res.logo) bild = await setzeRootsLogo(bild, String(res.logo));
      bild = await alsJpegUnter(bild, 470000);
      const meta = {
        stil: String(res.stil?.name || ""), auftrag: String(res.auftrag || ""), modell: String(res.modell || "Nano Banana 2"),
        format: String(res.stil?.aspect || "1:1"), ci_geprueft: Boolean(res.ci?.checked), ci_ok: Boolean(res.ci?.ok),
        ci_grund: String(res.ci?.reason || ""), erstellt: new Date().toISOString(),
        kosten_eur: Number(res.kosten_eur) || 0,
        ki_kennzeichen: kiKennzeichenNachBearbeitung(res.ki_kennzeichen, optionen.anpassen ? slide.ki_bild_meta?.ki_kennzeichen : null),
        text_freigabe: Array.isArray(res.text_freigabe) ? res.text_freigabe.map(String) : [],
      };
      if (res.stats && state.ki) state.ki.stats = res.stats;
      const gespeichert = await api("save_privat_bild", { asset_id: state.assetId, index: 0, bild, stil_id: res.stil?.id || "", meta,
        version_quelle: optionen.auftrag ? "ki" : "generiert", version_notiz: optionen.notiz || "" });
      slide.ki_bild_meta = gespeichert?.meta || meta;
      slide.ki_bild_stil = String(res.stil?.id || "");
      slide.ki_basis = slide.ki_basis || slide.variant;
      slide.variant = "KI";
      slide.ki_layout = String(gespeichert?.html || "");
      slide.html = {};
      state.privatBildStil = String(res.stil?.name || "");
      state.privatBildCi = res.ci && res.ci.checked && !res.ci.ok ? String(res.ci.reason || "ROOTS-Zeichen im Bild") : "";
      state.kiFortschritt.fertig = 1;
    } catch (err) {
      state.kiFortschritt.fehler = err && err.message ? fehlerKlartext(String(err.message)) : "Bild konnte nicht generiert werden.";
    }
    state.kiLaeuft = false;
    render();
    kiEditorZeichne();
  }

  /**
   * Beim Anpassen bleibt eine Kennzeichnung erhalten, die von Hand gesetzt war
   * oder die die neue Pruefung nicht bestaetigen konnte (Anbieter nicht erreichbar).
   */
  function kiKennzeichenNachBearbeitung(neu, vorher) {
    const n = neu && typeof neu === "object" ? neu : null;
    if (!vorher || typeof vorher !== "object") return n;
    if (vorher.quelle === "manuell") return vorher;
    if (!n || n.quelle === "ungeprüft") return vorher.an ? vorher : n;
    return n;
  }

  function ladeBild(src) {
    return new Promise((fertig, fehler) => {
      const img = new Image();
      img.onload = () => fertig(img);
      img.onerror = () => fehler(new Error("Bild konnte nicht gelesen werden."));
      img.src = src;
    });
  }

  /** Wie compositeRootsLogo im Bildtool: x 80 %, 17 % breit, weicher Navy-Verlauf bei heller Ecke. */
  async function setzeRootsLogo(bild, logoSrc) {
    const [foto, logo] = await Promise.all([ladeBild(bild), ladeBild(logoSrc)]);
    const canvas = document.createElement("canvas");
    canvas.width = foto.naturalWidth;
    canvas.height = foto.naturalHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(foto, 0, 0);
    const W = canvas.width, H = canvas.height;
    const w = Math.round(W * 0.17);
    const h = Math.round(w * logo.naturalHeight / logo.naturalWidth);
    const x = Math.round(W * 0.80);
    const y = Math.round(H * 0.935 - h / 2);
    const feld = ctx.getImageData(x, y, w, h).data;
    let summe = 0, quadrat = 0, n = 0;
    for (let i = 0; i < feld.length; i += 16) {
      const l = 0.2126 * feld[i] + 0.7152 * feld[i + 1] + 0.0722 * feld[i + 2];
      summe += l; quadrat += l * l; n++;
    }
    const lum = summe / n, sd = Math.sqrt(Math.max(0, quadrat / n - lum * lum));
    const staerke = Math.min(0.82, Math.max(0, (lum - 45) / 150) + Math.max(0, (sd - 25) / 120));
    if (staerke > 0.02) {
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.scale(1, (h * 3.2) / (w * 1.5));
      const r = w * 0.95;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, `rgba(0, 22, 62, ${staerke})`);
      g.addColorStop(0.55, `rgba(0, 22, 62, ${staerke * 0.7})`);
      g.addColorStop(1, "rgba(0, 22, 62, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
    ctx.drawImage(logo, x, y, w, h);
    return canvas.toDataURL("image/png");
  }

  /** JPEG bis 1080 px Breite, Qualitaet sinkt, bis die Zeichenzahl passt. */
  async function alsJpegUnter(bild, grenze) {
    const img = await ladeBild(bild);
    let breite = Math.min(1080, img.naturalWidth);
    for (let runde = 0; runde < 4; runde += 1) {
      const canvas = document.createElement("canvas");
      canvas.width = breite;
      canvas.height = Math.round(breite * img.naturalHeight / img.naturalWidth);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      for (const q of [0.92, 0.86, 0.8, 0.72, 0.64]) {
        const daten = canvas.toDataURL("image/jpeg", q);
        if (daten.length <= grenze) return daten;
      }
      breite = Math.round(breite * 0.85);
    }
    throw new Error("Bild lässt sich nicht klein genug speichern.");
  }

  function schliesseBildInfo() { bildInfo.hidden = true; bildInfo.innerHTML = ""; }

  /* ── KI-Editor: Caption und Bild im Chat weiterentwickeln ── */

  const KI_MODELLE = [
    ["anthropic/claude-sonnet-5-5", "Claude Sonnet 5.5", "fa-solid fa-asterisk"], ["anthropic/claude-opus-5-5", "Claude Opus 5.5", "fa-solid fa-asterisk"],
    ["openai/gpt-5.4", "GPT-5.4", "fa-solid fa-circle-nodes"], ["gemini-3.1-pro-preview", "Gemini 3.1 Pro", "fa-brands fa-google"],
    ["gemini-3.5-flash", "Gemini 3.5 Flash", "fa-brands fa-google"], ["perplexity/deepseek-v4-pro-0813", "DeepSeek V4 Pro", "fa-solid fa-water"],
  ];
  const KI_CHIPS = {
    caption: ["Kürzer und pointierter", "Stärkerer Einstieg", "Schlussfrage schärfen", "Näher an meinem Tone of Voice"],
    bild: ["Marke deutlicher zeigen", "Ruhigerer Hintergrund", "Ganz neue Visual-Idee"],
  };

  /** Gespeicherter Verlauf: Antwort und Vorschlag stehen in einem Text. */
  function kiVerlaufAusPayload(roh) {
    if (!Array.isArray(roh)) return [];
    return roh.map((n) => {
      const text = String(n?.text || "");
      const eintrag = { rolle: n?.rolle === "ki" ? "ki" : "nutzer", ziel: n?.ziel === "bild" ? "bild" : "caption", status: n?.status || "", text, alt: true, zeit: n?.zeit || "" };
      if (eintrag.rolle !== "ki") return eintrag;
      const cap = text.split("\n\n[Caption-Vorschlag]\n");
      if (cap.length > 1) { eintrag.text = cap[0]; eintrag.caption = cap[1]; return eintrag; }
      const bild = /\n\n\[Bildauftrag (anpassen|neu)[^\]]*\]\n/.exec(text);
      if (bild) { eintrag.text = text.slice(0, bild.index); eintrag.bild_modus = bild[1]; eintrag.bild_auftrag = text.slice(bild.index + bild[0].length); }
      return eintrag;
    });
  }

  function kiEditorOeffnen(ziel, manuell = false) {
    if (state.nurLesen || !state.assetId || isMemo) return;
    harvest();
    let modell = "";
    try { modell = localStorage.getItem("sl-ki-modell") || ""; } catch { /* egal */ }
    const vorher = state.ki || {};
    state.ki = {
      ...vorher, offen: true, ziel: ziel === "bild" ? "bild" : "caption", manuell: Boolean(manuell),
      modell: KI_MODELLE.some(([id]) => id === modell) ? modell : KI_MODELLE[0][0],
      entwurf: state.postText || "", hinweis: "", laeuft: vorher.laeuft || { caption: false, bild: false },
      verlauf: (vorher.verlauf || []).map((n) => ({ ...n, alt: true })),
      versionen: { caption: { liste: [], index: 0 }, bild: { liste: [], index: 0 } },
    };
    void kiVersionenLaden();
    kiEditor.hidden = false;
    kiEditorZeichne();
    // Server vorwaermen, damit die erste Antwort nicht auf den Kaltstart wartet.
    void api("ki_chat_modelle", {}).then((res) => { if (Array.isArray(res?.regeln) && state.ki) state.ki.regeln = res.regeln; }).catch(() => {});
    requestAnimationFrame(() => kiEditor.querySelector("[data-ki-eingabe]")?.focus());
  }

  function kiEditorSchliessen() {
    if (!state.ki?.offen) return;
    kiAutosaveJetzt();
    kiHandarbeitSichern();
    state.ki.offen = false;
    kiEditor.hidden = true;
    kiEditor.innerHTML = "";
  }

  /** Text Wort fuer Wort einblenden, wie eine KI, die gerade schreibt. */
  function kiWoerter(text, start = 0, schritt = 0.018) {
    let i = 0;
    return esc(String(text || "")).split(/(\s+)/).map((teil) => {
      if (/^\s+$/.test(teil)) return teil;
      const delay = Math.min(2.4, start + (i++) * schritt);
      return `<span class="as-ki-wort" style="animation-delay:${delay.toFixed(3)}s">${teil}</span>`;
    }).join("");
  }

  function kiNachrichtHtml(n, i) {
    const alt = n.alt ? " is-alt" : "";
    if (n.rolle === "nutzer") return `<div class="as-ki-msg as-ki-msg--nutzer${alt}">${esc(n.text)}</div>`;
    if (n.status === "zusammenfassung") {
      return `<div class="as-ki-msg as-ki-msg--ki${alt}"><span class="as-ki-ava"><i class="fa-solid fa-compress"></i></span><div class="as-ki-blase"><span class="as-ki-ziel">Bisheriger Verlauf, verdichtet</span><br>${esc(n.text)}</div></div>`;
    }
    let extra = "";
    if (n.caption) extra = `<div class="as-ki-aenderung"><i class="fa-solid fa-pen"></i>Caption im Editor geändert${n.version ? ` · Version ${n.version}` : ""}</div>`;
    if (n.textFrage?.length) {
      const i = state.ki.verlauf.indexOf(n);
      return `<div class="as-ki-msg as-ki-msg--ki"><span class="as-ki-ava"><i class="fa-solid fa-wand-magic-sparkles"></i></span>
        <div class="as-ki-blase">${esc(n.text)}<div class="as-ki-textfrage"><b>Der Bildstil erlaubt diesen Text nicht.</b> Für dieses Visual trotzdem ins Bild setzen?<ul>${n.textFrage.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
        <div class="as-ki-textfrage-knoepfe"><button type="button" data-ki-text-ok="${i}">Text erlauben</button><button type="button" data-ki-text-nein="${i}">Ohne Text erzeugen</button></div></div></div></div>`;
    }
    if (n.bild_auftrag) {
      // Gedankengang wie in modernen KI-Chats: offen und schimmernd, solange das
      // Visual entsteht; danach eingeklappt mit Dauer.
      // Satz fuer Satz einblenden: Zeilen des Auftrags in einzelne Saetze zerlegen.
      const zeilen = String(n.gedanken || "").split("\n").filter((z) => z.trim())
        .flatMap((z) => z.match(/[^.!?]+[.!?]+["“”]?|[^.!?]+$/g) || [z]).map((z) => z.trim()).filter(Boolean);
      const schritt = n.liveGesehen ? 0 : 0.9;
      const liste = `<div class="as-ki-gedanke-text">${zeilen.map((z, j) => `<span class="as-ki-gzeile${n.liveGesehen ? " is-da" : ""}" style="animation-delay:${(j * schritt).toFixed(1)}s">${esc(z)}</span>`).join("")}${n.arbeitet ? '<span class="as-ki-gzeile as-ki-gzeile--jetzt" style="animation-delay:' + (zeilen.length * schritt).toFixed(1) + 's">Visual wird erzeugt</span>' : ""}</div>`;
      if (n.arbeitet) {
        return `<div class="as-ki-msg as-ki-msg--ki"><span class="as-ki-ava as-ki-ava--denkt"><i class="fa-solid fa-wand-magic-sparkles"></i></span>
          <div class="as-ki-blase"><details class="as-ki-gedanke is-aktiv" open><summary><span class="as-ki-gedanke-titel">Erstellt Visual</span><i class="fa-solid fa-chevron-right as-ki-gedanke-pfeil"></i></summary>${liste}</details></div></div>`;
      }
      const gedanke = !zeilen.length ? "" : `<details class="as-ki-gedanke as-ki-gedanke--fertig"><summary><span class="as-ki-gedanke-titel">Gedankengang${n.dauer ? ` · ${n.dauer} s` : ""}</span><i class="fa-solid fa-chevron-right as-ki-gedanke-pfeil"></i></summary>${liste}</details>`;
      const antwort = n.alt ? esc(n.text) : kiWoerter(n.text);
      return `<div class="as-ki-msg as-ki-msg--ki${alt}"><span class="as-ki-ava"><i class="fa-solid fa-wand-magic-sparkles"></i></span>
        <div class="as-ki-blase">${gedanke}${antwort}<div class="as-ki-aenderung"><i class="fa-solid fa-image"></i>${n.bild_modus === "anpassen" ? "Visual angepasst" : "Neues Visual"}${n.version ? ` · Version ${n.version}` : ""}${n.textErlaubt ? " · Text freigegeben" : ""}${n.anhang_rolle && n.anhang_rolle !== "keine" ? ` · Anhang: ${esc({ objekte: n.anhang_hinweis ? `nur ${n.anhang_hinweis.split(/[,(.]/)[0].slice(0, 40)}` : "nur Objekte", stil: "nur Stil", motiv: "als Vorlage" }[n.anhang_rolle] || "")}` : ""}</div></div></div>`;
    }
    if (n.karte?.art === "visual_auswahl") {
      const kt = n.karte;
      const datum = (d) => { const t = new Date(d); return Number.isNaN(t.getTime()) ? "" : t.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "2-digit" }); };
      const euro = (v) => v === null || v === undefined ? "" : ` · ${Number(v).toFixed(2).replace(".", ",")} €`;
      const knoepfe = (kt.treffer || []).map((t, j) => {
        const src = state.ki?.visualBilder?.[t.id];
        const bild = src ? `<img src="${attr(src)}" alt="">` : `<span class="as-ki-wahl-leer" data-ki-visual-bild="${attr(t.id)}"></span>`;
        const kopf = String(t.auftrag || "").split("\n").find((z) => /^Beitrag oder Thema:/i.test(z))?.replace(/^Beitrag oder Thema:\s*/i, "") || t.titel || t.auftrag;
        return `<button type="button" class="as-ki-wahl-btn${kt.gewaehlt === t.id ? " is-gewaehlt" : ""}" data-ki-visual="${attr(t.id)}" data-ki-msg="${i}" title="${attr(t.auftrag)}"${kt.gewaehlt || state.ki?.laeuft?.bild ? " disabled" : ""} style="animation-delay:${0.1 + j * 0.08}s">${bild}<span>${esc(kopf)}</span><small>${esc(datum(t.datum))}${esc(euro(t.kosten_eur))}</small></button>`;
      }).join("");
      extra += `<div class="as-ki-einst"><span class="as-ki-tag"><i class="fa-solid fa-images"></i>${esc(kt.titel || "")}</span><div class="as-ki-wahl">${knoepfe}</div></div>`;
    } else if (n.karte?.art === "caption_auswahl") {
      const kt = n.karte;
      const datum = (d) => { const t = new Date(d); return Number.isNaN(t.getTime()) ? "" : t.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "2-digit" }); };
      const knoepfe = (kt.treffer || []).map((t, j) => `<button type="button" class="as-ki-cwahl-btn${kt.gewaehlt === t.id ? " is-gewaehlt" : ""}" data-ki-capwahl="${attr(t.id)}" data-ki-msg="${i}"${kt.gewaehlt || state.ki?.laeuft?.caption ? " disabled" : ""} style="animation-delay:${0.1 + j * 0.08}s"><b>${esc(t.titel)}</b><span>${esc(t.auszug)}${t.auszug.length >= 160 ? "…" : ""}</span><small>${esc(datum(t.datum))}</small></button>`).join("");
      extra += `<div class="as-ki-einst"><span class="as-ki-tag"><i class="fa-solid fa-feather"></i>${esc(kt.titel || "")}</span><div class="as-ki-cwahl">${knoepfe}</div></div>`;
    } else if (n.karte) {
      const kt = n.karte;
      const bilder = Array.isArray(kt.bilder) && kt.bilder.length
        ? `<div class="as-ki-karte-bilder">${kt.bilder.map((src, j) => `<img src="${attr(src)}" alt="" style="animation-delay:${0.12 + j * 0.09}s">`).join("")}</div>` : "";
      const zeilen = String(kt.text || "").split("\n").map((z, j) => `<span style="animation-delay:${Math.min(1.6, 0.05 + j * 0.035)}s">${esc(z) || "&nbsp;"}</span>`).join("");
      extra += `<div class="as-ki-einst"><span class="as-ki-tag"><i class="fa-solid ${kt.art === "bildstil" ? "fa-palette" : "fa-feather"}"></i>${esc(kt.titel || "")}</span>${bilder}<div class="as-ki-einst-text">${zeilen}</div></div>`;
    }
    if (n.guardrail || n.regeln) {
      const liste = n.regeln || [n.guardrail];
      extra += `<div class="as-ki-regel">${liste.map((r, j) => `<div class="as-ki-regel-zeile" style="animation-delay:${0.15 + j * 0.08}s"><span class="as-ki-regel-ico"><i class="fa-solid fa-shield-halved"></i></span><div><b>${esc(r.titel)}</b><p>${esc(r.text)}</p></div></div>`).join("")}</div>`;
    }
    // Fehlgeschlagen: statt der Antwort nur der Fehler und ein neuer Versuch.
    if (n.visualFehler || n.status === "fehler") {
      return `<div class="as-ki-msg as-ki-msg--ki${alt}"><span class="as-ki-ava as-ki-ava--fehler"><i class="fa-solid fa-triangle-exclamation"></i></span>
        <div class="as-ki-blase as-ki-fehler"><span>${esc(n.visualFehler || n.text)}</span>
        <button type="button" class="as-ki-nochmal-knopf" data-ki-nochmal="${i}"${state.ki?.laeuft?.[n.ziel] ? " disabled" : ""}><i class="fa-solid fa-rotate-right"></i>Erneut versuchen</button></div></div>`;
    }
    const text = n.alt ? esc(n.text) : kiWoerter(n.text);
    return `<div class="as-ki-msg as-ki-msg--ki${n.status === "abgelehnt" ? " as-ki-msg--abgelehnt" : ""}${n.status === "fehler" ? " as-ki-msg--abgelehnt" : ""}${alt}"><span class="as-ki-ava"><i class="fa-solid fa-wand-magic-sparkles"></i></span>
      <div class="as-ki-blase">${text}${extra}</div></div>`;
  }

  function kiVersionLeiste(ziel) {
    const v = state.ki.versionen?.[ziel];
    if (!v || !v.liste.length) return "";
    const aus = state.ki.laeuft[ziel] || v.laedt;
    const datum = (wert) => new Date(wert).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    const quelleText = { original: "Original", ki: "KI", manuell: "Von Hand", generiert: "Neu generiert" };
    const quelleIcon = { original: "fa-solid fa-flag", ki: "fa-solid fa-wand-magic-sparkles", manuell: "fa-solid fa-pen", generiert: "fa-solid fa-rotate-right" };
    const eintraege = v.liste.map((e, i) => ({ e, i })).reverse().map(({ e, i }) => {
      const aktiv = i === v.index;
      const fragt = v.frage === e.id;
      return `<div class="as-ki-vliste-eintrag${aktiv ? " is-aktiv" : ""}">
        <button type="button" data-ki-vwahl="${attr(e.id)}" data-ki-vart="${ziel}"${aktiv ? " disabled" : ""}>
          <span class="as-ki-mico"><i class="${quelleIcon[e.quelle] || "fa-solid fa-pen"}"></i></span>
          <span class="as-ki-vliste-text"><b>Stand ${i + 1} · ${esc(quelleText[e.quelle] || "")}${aktiv ? " · aktuell" : ""}</b><small>${esc(e.notiz ? `„${String(e.notiz).slice(0, 70)}“ · ` : "")}${esc(datum(e.created_at))}</small></span>
        </button>
        ${fragt ? `<div class="as-ki-vfrage"><span>Stand ${i + 1} laden und ab hier weiterarbeiten? Alle anderen Stände bleiben gespeichert.</span>
          <span class="as-ki-vfrage-knoepfe"><button type="button" class="as-btn" data-ki-vnein>Abbrechen</button><button type="button" class="as-btn as-btn--primary" data-ki-vja="${attr(e.id)}" data-ki-vart="${ziel}">Laden</button></span></div>` : ""}
      </div>`;
    }).join("");
    return `<span class="as-ki-versionen${v.offen ? " is-offen" : ""}" role="group" aria-label="Versionen">
      <button type="button" data-ki-zurueck="${ziel}" aria-label="Vorheriger Stand"${v.index <= 0 || aus ? " disabled" : ""}><i class="fa-solid fa-arrow-rotate-left"></i></button>
      <button type="button" data-ki-vor="${ziel}" aria-label="Nächster Stand"${v.index >= v.liste.length - 1 || aus ? " disabled" : ""}><i class="fa-solid fa-arrow-rotate-right"></i></button>
      <button type="button" class="as-ki-vmenu-knopf" data-ki-vmenu="${ziel}" aria-label="Alle Stände" aria-expanded="${v.offen ? "true" : "false"}"><i class="fa-solid fa-chevron-down"></i></button>
      <div class="as-ki-vliste" role="dialog" aria-label="Alle Stände">${eintraege}</div>
    </span>`;
  }

  /** Versionen vom Server: dauerhaft, ueber Sitzungen hinweg. */
  async function kiVersionenLaden() {
    try {
      const res = await api("versionen_liste", { asset_id: state.assetId });
      for (const art of ["caption", "bild"]) {
        const liste = Array.isArray(res?.[art]?.liste) ? res[art].liste : [];
        const index = Math.max(0, liste.findIndex((e) => e.id === res[art].aktiv));
        state.ki.versionen[art] = { liste, index: liste.length ? (index >= 0 ? index : liste.length - 1) : 0 };
      }
      state.ki.captionBasis = state.ki.entwurf;
      kiNachbarnVorladen("bild");
    } catch { /* ohne Versionen weiter */ }
    if (state.ki?.offen) kiEditorZeichne();
  }

  async function kiVersionSpeichern(art, felder) {
    const runde = (state.ki.versionRunde = (state.ki.versionRunde || 0) + 1);
    try {
      const zeile = await api("version_speichern", { asset_id: state.assetId, art, ...felder });
      const v = state.ki?.versionen?.[art];
      if (!v || !zeile?.id) return;
      // Wurde inzwischen vor/zurueck gesprungen, nur anhaengen, Position nicht verschieben.
      const aktuell = state.ki.versionRunde === runde;
      const pos = v.liste.findIndex((e) => e.id === zeile.id);
      if (pos >= 0) { if (aktuell) v.index = pos; }
      else { v.liste.push({ id: zeile.id, quelle: zeile.quelle || felder.quelle, notiz: zeile.notiz || felder.notiz || "", created_at: zeile.created_at || new Date().toISOString(), ...(art === "caption" ? { inhalt: felder.inhalt } : {}) }); if (aktuell) v.index = v.liste.length - 1; }
      if (art === "caption") state.ki.captionBasis = felder.inhalt;
      if (state.ki?.offen) kiEditorZeichne();
    } catch { /* Stand bleibt trotzdem im Entwurf gespeichert */ }
  }

  /** Handarbeit seit dem letzten Stand als eigenen Stand sichern. */
  function kiHandarbeitSichern() {
    const k = state.ki;
    if (!k?.versionen?.caption?.liste?.length) return Promise.resolve();
    if ((k.entwurf || "").trim() && k.entwurf !== k.captionBasis) return kiVersionSpeichern("caption", { inhalt: k.entwurf, quelle: "manuell" });
    return Promise.resolve();
  }

  function kiLinksHtml() {
    const k = state.ki;
    if (k.ziel === "caption") {
      const laenge = (k.entwurf || "").length;
      const feld = k.tippt
        ? `<div class="as-ki-text as-ki-text--tippt" aria-live="polite">${kiWoerter(k.entwurf, 0, 0.012)}</div>`
        : `${captionFormatLeiste("data-ki-fmt")}<textarea class="as-ki-text" data-ki-text aria-label="Caption" spellcheck="true">${esc(k.entwurf || "")}</textarea>`;
      return `<div class="as-ki-feld${k.laeuft.caption ? " is-denkt" : ""}">${feld}</div>
        <div class="as-ki-leiste">
          <span class="as-ki-zaehler${laenge > 3000 ? " is-zuviel" : ""}" data-ki-zaehler>${laenge.toLocaleString("de-DE")} / 3.000</span>
          <span class="as-ki-status" data-ki-hinweis>${esc(k.hinweis || "")}</span></div>`;
    }
    const bildSrc = privatBildSrc();
    const meta = state.slides[0]?.ki_bild_meta || {};
    // Schimmer nur, solange wirklich ein Visual entsteht, nicht beim blossen Nachdenken.
    return `<div class="as-ki-bildbox${k.erzeugtVisual ? " is-laeuft" : ""}">
        <div class="as-ki-bildrahmen">${bildSrc ? `<img src="${attr(bildSrc)}" alt="" class="${k.neuesVisual ? "is-neu" : ""}">${meta.ki_kennzeichen?.an ? '<span class="as-ki-kennmarke" aria-label="KI-Kennzeichnung"><span>\u2726</span>AI</span>' : ""}` : '<div class="as-ki-auftrag">Noch kein Visual.</div>'}
          ${k.erzeugtVisual ? '<span class="as-ki-schimmer" aria-hidden="true"></span><span class="as-ki-laeuft"><i class="fa-solid fa-wand-magic-sparkles"></i>Visual wird erzeugt</span>' : ""}</div>
        ${state.kiFortschritt?.fehler && !k.erzeugtVisual ? `<div class="as-ki-auftrag" style="color:#b91c1c">${esc(state.kiFortschritt.fehler)}</div>` : ""}
      </div>
      <div class="as-ki-leiste"><span class="as-ki-status">${esc(k.hinweisVisual || "")}</span></div>`;
  }

  function kiEditorZeichne() {
    const k = state.ki;
    if (!k?.offen) return;
    const eingabeVorher = kiEditor.querySelector("[data-ki-eingabe]")?.value || "";
    const fokusTextfeld = document.activeElement?.matches?.("[data-ki-text]");
    const auswahl = fokusTextfeld ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
    // Chat folgt dem gewaehlten Stand: was nach diesem Stand kam, ist ausgeblendet.
    const bis = kiVerlaufBis(k.ziel);
    // Was in dieser Sitzung auf dem gewaehlten Stand neu geschrieben wurde, bleibt immer sichtbar.
    const spaeter = (n) => bis && n.ziel === k.ziel && !n.zweig && kiNachStand(n, bis);
    const ausgeblendet = k.verlauf.filter(spaeter).length;
    const verlaufEigen = k.verlauf.map((n, i) => [n, i]).filter(([n]) => (n.ziel === k.ziel || n.status === "zusammenfassung") && !spaeter(n));
    const laeuft = k.laeuft[k.ziel];
    const standHinweis = ausgeblendet ? `<div class="as-ki-standhinweis"><i class="fa-solid fa-clock-rotate-left"></i>Chat auf Stand ${k.versionen[k.ziel].index + 1} von ${k.versionen[k.ziel].liste.length} · ${ausgeblendet} spätere Nachrichten ausgeblendet</div>` : "";
    const verlauf = verlaufEigen.length
      ? verlaufEigen.map(([n, i]) => kiNachrichtHtml(n, i)).join("") + standHinweis
      : laeuft || ausgeblendet ? standHinweis
      : `<div class="as-ki-start">${KI_CHIPS[k.ziel].map((t, j) => `<button type="button" class="as-ki-chip" data-ki-chip="${attr(t)}" style="animation-delay:${0.05 + j * 0.06}s${k.chipsGezeigt?.[k.ziel] ? ";animation:none" : ""}">${esc(t)}</button>`).join("")}<button type="button" class="as-ki-chip as-ki-chip--regel" data-ki-regeln style="animation-delay:.3s${k.chipsGezeigt?.[k.ziel] ? ";animation:none" : ""}"><i class="fa-solid fa-shield-halved"></i>ROOTS-Guardrails</button></div>`;
    const sichtbar = state.answers.profile === "private" && state.answers.asset_type !== "carousel";
    const erstmals = !kiEditor.firstElementChild;
    if (k.manuell) {
      kiEditor.innerHTML = `<div class="as-ki-karte as-ki-karte--manuell${erstmals ? " is-auf" : ""}" role="region" aria-label="Caption bearbeiten">
        <header class="as-ki-kopf"><button type="button" class="as-ki-zurueckseite" data-ki-zu aria-label="Zurück zum Entwurf"><i class="fa-solid fa-arrow-left"></i>Zurück</button><h3><i class="fa-solid fa-pen"></i>Caption bearbeiten</h3>${kiVersionLeiste("caption")}</header>
        <div class="as-ki-rumpf" style="grid-template-columns:1fr"><section class="as-ki-links" data-ki-links>${kiLinksHtml()}</section></div>
      </div>`;
      return;
    }
    kiEditor.innerHTML = `<div class="as-ki-karte${erstmals ? " is-auf" : ""}" role="region" aria-label="Mit KI bearbeiten">
      <header class="as-ki-kopf">
        <button type="button" class="as-ki-zurueckseite" data-ki-zu aria-label="Zurück zum Entwurf"><i class="fa-solid fa-arrow-left"></i>Zurück</button>
        <h3><i class="fa-solid fa-wand-magic-sparkles"></i>Mit KI bearbeiten</h3>
        <span class="as-ki-seg" role="group" aria-label="Ziel" style="--pos:${k.ziel === "bild" ? 1 : 0}">
          <span class="as-ki-seg-pille" aria-hidden="true"></span>
          <button type="button" data-ki-ziel="caption" aria-pressed="${k.ziel === "caption"}">Caption${k.laeuft.caption ? '<span class="as-ki-punkt"></span>' : ""}</button>
          <button type="button" data-ki-ziel="bild" aria-pressed="${k.ziel === "bild"}"${sichtbar ? "" : " disabled"}>Visual${k.laeuft.bild ? '<span class="as-ki-punkt"></span>' : ""}</button>
        </span>
        ${kiVersionLeiste(k.ziel)}
        ${(() => {
          const [, aktivName, aktivIcon] = KI_MODELLE.find(([id]) => id === k.modell) || KI_MODELLE[0];
          return `<div class="as-ki-modell${k.modellOffen ? " is-offen" : ""}">
            <button type="button" class="as-ki-modell-knopf" data-ki-modellknopf aria-haspopup="listbox" aria-expanded="${k.modellOffen ? "true" : "false"}"><span class="as-ki-mico"><i class="${aktivIcon}"></i></span>${esc(aktivName)}<i class="fa-solid fa-chevron-down as-ki-caret"></i></button>
            <div class="as-ki-modell-menu" role="listbox" aria-label="KI-Modell">${KI_MODELLE.map(([id, name, icon]) => `<button type="button" role="option" aria-selected="${id === k.modell}" data-ki-modellwahl="${attr(id)}"><span class="as-ki-mico"><i class="${icon}"></i></span>${esc(name)}${id === k.modell ? '<i class="fa-solid fa-check as-ki-haken"></i>' : ""}</button>`).join("")}</div>
          </div>`;
        })()}
        ${kiStatsHtml()}
      </header>
      <div class="as-ki-rumpf">
        <section class="as-ki-links" data-ki-links>${kiLinksHtml()}</section>
        <section class="as-ki-chat">
          <div class="as-ki-verlauf" data-ki-verlauf>${verlauf}${laeuft && !k.verlauf.some((n) => n.arbeitet && n.ziel === k.ziel) ? `<div class="as-ki-msg as-ki-msg--ki"><span class="as-ki-ava as-ki-ava--denkt"><i class="fa-solid fa-wand-magic-sparkles"></i></span><div class="as-ki-blase"><div class="as-ki-gedanke is-aktiv is-live"><div class="as-ki-gedanke-kopf"><span class="as-ki-gedanke-titel">Denkt nach</span></div><div class="as-ki-gedanke-text" data-ki-live></div></div></div></div>` : ""}</div>
          ${k.ziel === "bild" && k.stilReferenz ? `<div class="as-ki-stilref"><img src="${attr(k.stilReferenz)}" alt=""><span>Anhang</span><button type="button" data-ki-stilref-weg aria-label="Anhang entfernen"><i class="fa-solid fa-xmark"></i></button></div>` : ""}
          <form class="as-ki-eingabe" data-ki-form>
            ${k.ziel === "bild" ? `<label class="as-ki-anhang" title="Bild anhängen" aria-label="Bild anhängen"><i class="fa-solid fa-paperclip"></i><input type="file" accept="image/jpeg,image/png,image/webp" data-ki-stilref hidden></label>` : ""}
            <textarea rows="1" data-ki-eingabe placeholder="${k.ziel === "bild" ? "Was soll sich am Visual ändern?" : "Was soll sich an der Caption ändern?"}" aria-label="Nachricht an die KI">${esc(eingabeVorher)}</textarea>
            <button type="submit" class="as-ki-senden" aria-label="Senden"${laeuft ? " disabled" : ""}><i class="fa-solid fa-arrow-up"></i></button>
          </form>
        </section>
      </div>
    </div>`;
    k.verlauf.forEach((n) => { n.alt = true; });
    kiVisualVorschauLaden();
    k.chipsGezeigt = { ...(k.chipsGezeigt || {}), [k.ziel]: true };
    if (k.live) kiLiveZeichne(true);
    const liste = kiEditor.querySelector("[data-ki-verlauf]");
    if (liste) liste.scrollTop = liste.scrollHeight;
    if (auswahl) {
      const feld = kiEditor.querySelector("[data-ki-text]");
      if (feld) { feld.focus(); feld.setSelectionRange(auswahl[0], auswahl[1]); }
    }
  }

  /** Nur die linke Seite neu zeichnen (Tippen, Versionen), der Chat bleibt stehen. */
  function kiLinksZeichne() {
    const links = kiEditor.querySelector("[data-ki-links]");
    if (links && state.ki?.offen) links.innerHTML = kiLinksHtml();
  }

  function kiZahl(n) { return Math.round(Number(n) || 0).toLocaleString("de-DE"); }

  /** Kleine Leiste im Kopf: Kosten, Tokens, Fuellstand des Kontextfensters, Verdichten. */
  function kiStatsHtml() {
    const k = state.ki;
    const st = k.stats || {};
    const fenster = Number(st.kontext_fenster) || 200000;
    const anteil = Math.min(100, Math.round(((Number(st.letzter_kontext) || 0) / fenster) * 1000) / 10);
    const ton = anteil > 80 ? "#dc2626" : anteil > 50 ? "#d97706" : "#206efb";
    return `<div class="as-ki-perf${k.perfOffen ? " is-offen" : ""}">
      <button type="button" class="as-ki-perf-knopf" data-ki-perf aria-expanded="${k.perfOffen ? "true" : "false"}" title="Sitzung">
        <span class="as-ki-ring" style="--wert:${anteil}; --ton:${ton}"></span>${euro(st.kosten_eur || 0)}
      </button>
      <div class="as-ki-perf-menu">
        <div class="as-ki-perf-zeile"><span>Kosten dieser Sitzung</span><b>${euro(st.kosten_eur || 0)}</b></div>
        <div class="as-ki-perf-zeile"><span>Nachrichten</span><b>${kiZahl(st.nachrichten)}</b></div>
        <div class="as-ki-perf-zeile"><span>Davon Visuals</span><b>${kiZahl(st.visuals)} · ${euro(st.visual_kosten_eur || 0)}</b></div>
        <div class="as-ki-perf-zeile"><span>Tokens gesendet / erhalten</span><b>${kiZahl(st.input_tokens)} / ${kiZahl(st.output_tokens)}</b></div>
        <div class="as-ki-perf-zeile"><span>Kontext letzte Anfrage</span><b>${kiZahl(st.letzter_kontext)} von ${kiZahl(fenster)}</b></div>
        <div class="as-ki-balken"><span style="width:${anteil}%; background:${ton}"></span></div>
        <button type="button" class="as-btn" data-ki-verdichten${k.verlauf.length < 4 || k.laeuft.caption || k.laeuft.bild ? " disabled" : ""}><i class="fa-solid fa-compress"></i>Sitzung verdichten</button>
      </div>
    </div>`;
  }

  async function kiVerdichten() {
    const k = state.ki;
    if (!k || k.laeuft.caption || k.laeuft.bild) return;
    k.laeuft.caption = true;
    k.perfOffen = false;
    kiEditorZeichne();
    try {
      const res = await api("ki_chat_verdichten", { asset_id: state.assetId });
      k.verlauf = kiVerlaufAusPayload(res?.verlauf).map((n) => ({ ...n, alt: false }));
      if (res?.stats) k.stats = res.stats;
    } catch (err) {
      k.verlauf.push({ rolle: "ki", ziel: k.ziel, status: "fehler", text: err && err.message ? fehlerKlartext(String(err.message)) : "Verdichten fehlgeschlagen." });
    }
    k.laeuft.caption = false;
    kiEditorZeichne();
  }

  /* Versionen und Autosave */

  let kiSpeicherUhr = 0;
  function kiAutosave(sofort = false) {
    clearTimeout(kiSpeicherUhr);
    const k = state.ki;
    if (!k || k.entwurf === (state.postText || "")) return;
    const lauf = async () => {
      if (!state.ki || state.ki.entwurf === (state.postText || "")) return;
      const text = state.ki.entwurf;
      if (text.length > 3000) { state.ki.hinweis = "Zu lang, nicht gespeichert"; kiHinweis(); return; }
      state.ki.hinweis = "Speichert …";
      kiHinweis();
      try {
        await api("save_caption", { asset_id: state.assetId, post_text: sterneZuFett(text) });
        state.postText = sterneZuFett(text);
        state.toneScore = null;
        state.ki.hinweis = "Gespeichert";
        render();
      } catch (err) {
        state.ki.hinweis = err && err.message ? fehlerKlartext(String(err.message)) : "Speichern fehlgeschlagen";
      }
      kiHinweis();
    };
    if (sofort) void lauf(); else kiSpeicherUhr = setTimeout(() => void lauf(), 900);
  }
  function kiAutosaveJetzt() { kiAutosave(true); }

  function kiHinweis() {
    const h = kiEditor.querySelector("[data-ki-hinweis]");
    if (h) h.textContent = state.ki?.hinweis || "";
  }

  /** Neue Caption-Fassung: in die Versionen, sichtbar einschreiben, speichern. */
  function kiCaptionSetzen(text, notiz = "") {
    const k = state.ki;
    kiHandarbeitSichern();
    k.entwurf = text;
    k.tippt = true;
    if (k.ziel === "caption") kiLinksZeichne();
    const woerter = text.split(/\s+/).length;
    setTimeout(() => {
      if (!state.ki) return;
      state.ki.tippt = false;
      if (state.ki.ziel === "caption") kiLinksZeichne();
    }, Math.min(2600, woerter * 12 + 500));
    kiAutosave(true);
    void kiVersionSpeichern("caption", { inhalt: text, quelle: "ki", notiz });
    return (k.versionen.caption.liste.length || 0) + 1;
  }

  async function kiVersionWechseln(ziel, richtung) {
    const v = state.ki.versionen[ziel];
    const ziel2 = v.liste[v.index + richtung];
    if (ziel2) await kiVersionAnwenden(ziel, ziel2.id);
  }

  /** Stand lokal anwenden (Caption-Text oder Visual-HTML). */
  function kiStandLokal(art, stand) {
    const k = state.ki;
    if (art === "caption") {
      k.entwurf = sterneZuFett(stand.inhalt);
      k.captionBasis = k.entwurf;
      state.postText = k.entwurf;
      state.toneScore = null;
      k.hinweis = "Gespeichert";
      return;
    }
    const slide = state.slides[0];
    if (!slide) return;
    slide.ki_layout = String(stand.html || "");
    slide.ki_bild_meta = stand.meta || {};
    slide.ki_bild_stil = stand.stil_id || "";
    slide.variant = "KI";
    slide.html = {};
    k.neuesVisual = true;
    k.hinweisVisual = "Gespeichert";
  }

  /** Bilder eines Stands vorab dekodieren, damit der Wechsel ohne Ruckler sitzt. */
  function kiBilderDekodieren(stand) {
    const html = String(stand?.html || "");
    for (const m of html.matchAll(/src="([^"]+)"/g)) {
      const img = new Image();
      img.src = m[1].replace(/&amp;/g, "&");
      img.decode?.().catch(() => {});
    }
  }

  /** Versionen vorladen: beim Visual alle (wenige, teuer zu laden), bei der Caption die Nachbarn. */
  function kiNachbarnVorladen(art) {
    const k = state.ki;
    const v = k.versionen[art];
    k.vcache = k.vcache || {};
    k.vladen = k.vladen || {};
    const positionen = art === "bild" ? v.liste.map((_, i) => i) : [v.index - 1, v.index + 1];
    for (const pos of positionen) {
      const e = v.liste[pos];
      if (!e || k.vcache[e.id] || k.vladen[e.id] || (art === "caption" && e.inhalt != null)) continue;
      k.vladen[e.id] = api("version_laden", { asset_id: state.assetId, version_id: e.id, nur_lesen: true })
        .then((res) => { k.vcache[e.id] = res; if (art === "bild") kiBilderDekodieren(res); return res; })
        .finally(() => { delete k.vladen[e.id]; });
      k.vladen[e.id].catch(() => {});
    }
  }

  async function kiVersionAnwenden(art, id) {
    const k = state.ki;
    const v = k.versionen[art];
    k.vcache = k.vcache || {};
    v.offen = false; v.frage = null;
    // Ausdruecklicher Sprung: ab jetzt zaehlt wieder nur die Zeit.
    (k.verlauf || []).forEach((n) => { if (n.ziel === art) delete n.zweig; });
    if (art === "caption" && k.entwurf !== k.captionBasis) await kiHandarbeitSichern();
    // Der letzte Klick zaehlt; spaetere Antworten aelterer Klicks werden verworfen.
    const sprung = (k.sprung = (k.sprung || 0) + 1);
    k.versionRunde = (k.versionRunde || 0) + 1;
    const pos = v.liste.findIndex((e) => e.id === id);
    if (pos >= 0) v.index = pos;
    const eintrag = v.liste[pos] || {};
    const bekannt = art === "caption" && eintrag.inhalt != null ? { inhalt: eintrag.inhalt } : (typeof k.vcache[id] === "object" ? k.vcache[id] : null);
    if (bekannt) {
      kiStandLokal(art, bekannt);
      if (art === "bild") render();
      kiEditorZeichne();
      k.neuesVisual = false;
      // Auf dem Server festhalten, ohne zu warten.
      // Nacheinander speichern: so gewinnt auf dem Server immer der letzte Klick.
      k.serverKette = (k.serverKette || Promise.resolve()).then(() => sprung === k.sprung
        ? api("version_laden", { asset_id: state.assetId, version_id: id }).catch(() => {
          if (art === "caption") k.hinweis = "Nicht gespeichert"; else k.hinweisVisual = "Nicht gespeichert";
          kiEditorZeichne();
        })
        : null);
      kiNachbarnVorladen(art);
      return;
    }
    v.laedt = true;
    kiEditorZeichne();
    try {
      // Laeuft das Vorladen schon, darauf warten statt doppelt zu laden.
      const vorab = k.vladen?.[id];
      const res = await (vorab || api("version_laden", { asset_id: state.assetId, version_id: id }));
      if (sprung !== k.sprung) return;
      if (vorab) k.serverKette = (k.serverKette || Promise.resolve()).then(() => sprung === k.sprung ? api("version_laden", { asset_id: state.assetId, version_id: id }).catch(() => {}) : null);
      k.vcache[id] = res;
      kiStandLokal(art, res);
      render();
    } catch (err) {
      const text = err && err.message ? fehlerKlartext(String(err.message)) : "Stand konnte nicht geladen werden";
      if (art === "caption") k.hinweis = text; else k.hinweisVisual = text;
    }
    v.laedt = false;
    kiEditorZeichne();
    k.neuesVisual = false;
    kiNachbarnVorladen(art);
  }


  /** Nach jedem neuen Visual: als Version merken. */
  function kiVisualVersionMerken(notiz = "", quelle = "ki") {
    const slide = state.slides[0];
    const src = privatBildSrc();
    if (!state.ki?.versionen || !slide || !src) return;
    state.ki.neuesVisual = true;
    void kiVersionSpeichern("bild", { inhalt: src, quelle, notiz, stil_id: slide.ki_bild_stil || "", meta: slide.ki_bild_meta || {} });
  }

  /** Vorschaubilder der Visual-Auswahl einmal laden und merken. */
  function kiVisualVorschauLaden() {
    const k = state.ki;
    if (!k) return;
    k.visualBilder = k.visualBilder || {};
    k.visualLaedt = k.visualLaedt || {};
    kiEditor.querySelectorAll("[data-ki-visual-bild]").forEach((el) => {
      const id = el.getAttribute("data-ki-visual-bild");
      if (!id || k.visualLaedt[id]) return;
      k.visualLaedt[id] = true;
      api("visual_bild", { asset_id: id }).then(async (res) => {
        if (!res?.src) return;
        // Klein rechnen: der Chat zeigt nur Kacheln.
        k.visualBilder[id] = await alsJpegUnter(res.src, 40000).catch(() => res.src);
        kiEditor.querySelectorAll(`[data-ki-visual-bild="${CSS.escape(id)}"]`).forEach((leer) => {
          const img = document.createElement("img");
          img.src = k.visualBilder[id];
          img.alt = "";
          leer.replaceWith(img);
        });
      }).catch(() => {});
    });
  }

  /** Gedanken live: fertige Saetze blenden einzeln ein, der laufende Satz waechst mit. */
  function kiLiveZeichne(neuAufgebaut = false) {
    const k = state.ki;
    const ziel = kiEditor.querySelector("[data-ki-live]");
    if (!k?.live || !ziel) return;
    const text = k.live.text;
    const saetze = text.match(/[^.!?\n]+[.!?]+["“”]?\s*|[^.!?\n]+\n|\n/g) || [];
    const fertig = saetze.join("").length;
    const offen = text.slice(fertig);
    const da = ziel.querySelectorAll(".as-ki-gzeile:not(.as-ki-gzeile--laeuft)").length;
    saetze.map((z) => z.trim()).filter(Boolean).slice(da).forEach((z) => {
      const el = document.createElement("span");
      el.className = neuAufgebaut ? "as-ki-gzeile is-da" : "as-ki-gzeile";
      el.textContent = z;
      ziel.insertBefore(el, ziel.querySelector(".as-ki-gzeile--laeuft"));
    });
    let lauf = ziel.querySelector(".as-ki-gzeile--laeuft");
    if (!lauf) { lauf = document.createElement("span"); lauf.className = "as-ki-gzeile as-ki-gzeile--laeuft"; ziel.appendChild(lauf); }
    lauf.textContent = offen.trim();
    ziel.scrollTop = ziel.scrollHeight;
    const liste = kiEditor.querySelector("[data-ki-verlauf]");
    if (liste && liste.scrollHeight - liste.scrollTop - liste.clientHeight < 160) liste.scrollTop = liste.scrollHeight;
  }

  /** Zeitpunkt des gewaehlten Stands, wenn er nicht der neueste ist; sonst leer. */
  function kiVerlaufBis(ziel) {
    const v = state.ki?.versionen?.[ziel];
    if (!v?.liste?.length || v.index >= v.liste.length - 1) return "";
    return String(v.liste[v.index]?.created_at || "");
  }

  function kiNachStand(n, bis) {
    const t = Date.parse(n?.zeit || "");
    const grenze = Date.parse(bis);
    return Number.isFinite(t) && Number.isFinite(grenze) && t > grenze;
  }

  async function kiSenden(text, optionen = {}) {
    const k = state.ki;
    const nachricht = String(text || "").trim();
    const ziel = k?.ziel;
    if (!k?.offen || !nachricht || k.laeuft[ziel]) return;
    // Weiterschreiben auf einem aelteren Stand verwirft den spaeteren Chat dieses Bereichs.
    const verlaufBis = kiVerlaufBis(ziel);
    if (verlaufBis) k.verlauf = k.verlauf.filter((n) => !(n.ziel === ziel && kiNachStand(n, verlaufBis)));
    const nutzerEintrag = { rolle: "nutzer", ziel, text: optionen.anzeige || nachricht, zeit: new Date().toISOString(), zweig: true };
    k.verlauf.push(nutzerEintrag);
    k.laeuft[ziel] = true;
    const feld = kiEditor.querySelector("[data-ki-eingabe]");
    if (feld) { feld.value = ""; feld.style.height = "auto"; }
    kiEditorZeichne();
    try {
      k.live = { ziel, text: "", start: Date.now() };
      const res = await api("ki_chat", { asset_id: state.assetId, ziel, nachricht, modell: k.modell, caption: k.entwurf, ...(optionen.referenz_id ? { referenz_id: optionen.referenz_id } : {}), ...(optionen.referenz_caption_id ? { referenz_caption_id: optionen.referenz_caption_id } : {}), ...(ziel === "bild" && k.stilReferenz ? { stil_referenz: k.stilReferenz } : {}), ...(verlaufBis ? { verlauf_bis: verlaufBis } : {}) }, {
        onEvent: (ev) => { if (ev?.t === "gedanken" && k.live?.ziel === ziel) { k.live.text = String(ev.text || ""); kiLiveZeichne(); } },
      });
      const liveGesehen = Boolean(k.live?.text);
      const denkStart = k.live?.start || Date.now();
      k.live = null;
      if (res?.zeit) nutzerEintrag.zeit = res.zeit;
      const eintrag = { rolle: "ki", ziel, zweig: true, zeit: res?.zeit || new Date().toISOString(), liveGesehen, denkStart, gedanken: String(res?.gedanken || ""), status: res?.status || "", text: String(res?.antwort || ""), caption: res?.caption || "", bild_auftrag: res?.bild_auftrag || "", bild_text: Array.isArray(res?.bild_text) ? res.bild_text.map(String) : [], bild_modus: res?.bild_modus || "", anhang_rolle: res?.anhang_rolle || "", anhang_hinweis: res?.anhang_hinweis || "", karte: res?.karte || null, guardrail: res?.guardrail || null, regeln: Array.isArray(res?.regeln) ? res.regeln : null, referenz_id: optionen.referenz_id || "" };
      if (res?.stats) k.stats = res.stats;
      // Caption-Vorschlaege landen direkt im Editor, mit Version und Autosave.
      if (eintrag.caption) eintrag.version = kiCaptionSetzen(sterneZuFett(eintrag.caption), nachricht);
      k.verlauf.push(eintrag);
      // Visual-Vorschlaege werden sofort erzeugt, ohne zweiten Klick.
      // Text im Bild weicht von der Textregel des Stils ab: erst bestaetigen lassen.
      const freigegeben = kiTextFreigabe();
      const neueTexte = eintrag.bild_auftrag ? eintrag.bild_text.filter((t) => !freigegeben.includes(t)) : [];
      if (neueTexte.length) {
        eintrag.anfrage = nachricht;
        eintrag.textFrage = neueTexte;
        eintrag.start = denkStart;
        k.laeuft[ziel] = false;
        kiEditorZeichne();
        return;
      }
      if (eintrag.bild_auftrag) {
        eintrag.text_freigabe = eintrag.bild_text;
        eintrag.anfrage = nachricht;
        eintrag.arbeitet = true;
        eintrag.start = denkStart;
        k.laeuft[ziel] = false;
        kiEditorZeichne();
        void kiVisualErzeugen(eintrag);
        return;
      }
    } catch (err) {
      k.live = null;
      k.verlauf.push({ rolle: "ki", ziel, zweig: true, status: "fehler", anfrage: nachricht, text: err && err.message ? fehlerKlartext(String(err.message)) : "Die KI hat nicht geantwortet." });
    }
    k.laeuft[ziel] = false;
    if (!state.ki?.offen) return;
    // Nur neu zeichnen, ohne die laufende Schreib-Animation links zu stoeren.
    const tippt = k.tippt;
    k.tippt = false;
    kiEditorZeichne();
    if (tippt && k.ziel === "caption") { k.tippt = true; kiLinksZeichne(); }
    if (k.ziel === ziel) kiEditor.querySelector("[data-ki-eingabe]")?.focus();
  }

  /** Vom Nutzer bestaetigte Bildtexte des aktuellen Visuals. Der Bildstil bleibt unveraendert. */
  function kiTextFreigabe() {
    const liste = state.slides[0]?.ki_bild_meta?.text_freigabe;
    return Array.isArray(liste) ? liste.map(String) : [];
  }

  function kiTextAntwort(index, erlauben) {
    const k = state.ki;
    const n = k?.verlauf?.[index];
    if (!n?.textFrage || k.laeuft.bild) return;
    if (erlauben) n.text_freigabe = n.bild_text;
    else {
      n.text_freigabe = n.bild_text.filter((t) => !n.textFrage.includes(t));
      n.bild_auftrag = n.bild_auftrag.replace(/(Zusätzlich erlaubte Wörter im Bild:)[^\n]*/i, n.text_freigabe.length ? `$1 ${n.text_freigabe.map((t) => `"${t}"`).join(", ")}` : "$1 keine");
    }
    n.textErlaubt = erlauben;
    n.textFrage = null;
    n.arbeitet = true;
    n.start = Date.now();
    kiEditorZeichne();
    void kiVisualErzeugen(n);
  }

  async function kiVisualErzeugen(n) {
    const k = state.ki;
    if (!n?.bild_auftrag || k.laeuft.bild) return;
    k.laeuft.bild = true;
    k.erzeugtVisual = true;
    k.hinweisVisual = "";
    kiEditorZeichne();
    await bauePrivatBild({ auftrag: n.bild_auftrag, anpassen: n.bild_modus === "anpassen", notiz: n.anfrage || "", referenz_id: n.referenz_id || "", stil_referenz: n.anhang_rolle && n.anhang_rolle !== "keine" ? k.stilReferenz || "" : "", anhang_rolle: n.anhang_rolle || "", anhang_hinweis: n.anhang_hinweis || "", text_freigabe: n.text_freigabe || [] });
    k.laeuft.bild = false;
    k.erzeugtVisual = false;
    n.arbeitet = false;
    n.dauer = n.start ? Math.max(1, Math.round((Date.now() - n.start) / 1000)) : 0;
    n.alt = false;
    if (!state.kiFortschritt?.fehler) { n.visualFehler = ""; k.neuesVisual = true; await kiVersionenLaden(); n.version = k.versionen.bild.liste.length; }
    else n.visualFehler = state.kiFortschritt.fehler;
    if (!state.kiFortschritt?.fehler) k.hinweisVisual = "Gespeichert";
    else k.hinweisVisual = "";
    kiEditorZeichne();
    k.neuesVisual = false;
  }

  kiEditor.addEventListener("click", (event) => {
    event.stopPropagation();
    const k = state.ki;
    if (!k?.offen) return;
    if (event.target === kiEditor || event.target.closest("[data-ki-zu]")) { kiEditorSchliessen(); return; }
    if (event.target.closest("[data-ki-perf]")) { k.perfOffen = !k.perfOffen; k.modellOffen = false; kiEditorZeichne(); return; }
    if (event.target.closest("[data-ki-verdichten]")) { void kiVerdichten(); return; }
    const textOk = event.target.closest("[data-ki-text-ok]");
    if (textOk) { kiTextAntwort(Number(textOk.getAttribute("data-ki-text-ok")), true); return; }
    const textNein = event.target.closest("[data-ki-text-nein]");
    if (textNein) { kiTextAntwort(Number(textNein.getAttribute("data-ki-text-nein")), false); return; }
    if (k.perfOffen && !event.target.closest(".as-ki-perf-menu")) { k.perfOffen = false; kiEditorZeichne(); return; }
    if (event.target.closest("[data-ki-modellknopf]")) { k.modellOffen = !k.modellOffen; kiEditorZeichne(); return; }
    const wahl = event.target.closest("[data-ki-modellwahl]");
    if (wahl) {
      k.modell = wahl.getAttribute("data-ki-modellwahl");
      k.modellOffen = false;
      try { localStorage.setItem("sl-ki-modell", k.modell); } catch { /* egal */ }
      kiEditorZeichne();
      return;
    }
    if (k.modellOffen) { k.modellOffen = false; kiEditorZeichne(); }
    const ziel = event.target.closest("[data-ki-ziel]");
    if (ziel && !ziel.disabled) { kiAutosaveJetzt(); kiHandarbeitSichern(); k.ziel = ziel.getAttribute("data-ki-ziel"); k.tippt = false; kiEditorZeichne(); return; }
    if (event.target.closest("[data-ki-regeln]")) {
      const regeln = k.regeln || [];
      k.verlauf.push({ rolle: "nutzer", ziel: k.ziel, text: "Welche ROOTS-Guardrails gelten?" });
      k.verlauf.push({ rolle: "ki", ziel: k.ziel, status: "info", text: regeln.length ? "Diese Regeln gelten für jede Anfrage im KI-Editor:" : "Die Regeln werden gerade geladen, bitte gleich noch einmal.", regeln: regeln.length ? regeln : null });
      kiEditorZeichne();
      return;
    }
    const kiFmt = event.target.closest("[data-ki-fmt]");
    if (kiFmt) { captionFormatieren(kiEditor.querySelector("[data-ki-text]"), kiFmt.getAttribute("data-ki-fmt")); return; }
    const chip = event.target.closest("[data-ki-chip]");
    if (chip) { void kiSenden(chip.getAttribute("data-ki-chip")); return; }
    if (event.target.closest("[data-ki-stilref-weg]")) { k.stilReferenz = ""; kiEditorZeichne(); return; }
    const capWahl = event.target.closest("[data-ki-capwahl]");
    if (capWahl && !capWahl.disabled) {
      const n = k.verlauf[Number(capWahl.getAttribute("data-ki-msg"))];
      const id = capWahl.getAttribute("data-ki-capwahl");
      if (!n?.karte || !id) return;
      n.karte.gewaehlt = id;
      const t = (n.karte.treffer || []).find((x) => x.id === id);
      void kiSenden(n.karte.anfrage || "Übernimm Ton und Aufbau aus dem gewählten Beitrag.", {
        referenz_caption_id: id, anzeige: `Diesen Beitrag${t?.titel ? `: ${t.titel}` : ""}`,
      });
      return;
    }
    const visualWahl = event.target.closest("[data-ki-visual]");
    if (visualWahl && !visualWahl.disabled) {
      const n = k.verlauf[Number(visualWahl.getAttribute("data-ki-msg"))];
      const id = visualWahl.getAttribute("data-ki-visual");
      if (!n?.karte || !id) return;
      n.karte.gewaehlt = id;
      const t = (n.karte.treffer || []).find((x) => x.id === id);
      void kiSenden(n.karte.anfrage || "Übernimm das gewünschte Element aus dem gewählten Visual.", {
        referenz_id: id, anzeige: `Dieses Visual${t?.titel ? `: ${t.titel}` : ""}`,
      });
      return;
    }
    const nochmal = event.target.closest("[data-ki-nochmal]");
    if (nochmal && !nochmal.disabled) {
      const pos = Number(nochmal.getAttribute("data-ki-nochmal"));
      const n = k.verlauf[pos];
      if (n?.visualFehler) { n.visualFehler = ""; n.arbeitet = true; n.start = Date.now(); void kiVisualErzeugen(n); return; }
      if (n?.status === "fehler" && n.anfrage) {
        // Fehlversuch samt Frage raus, dann dieselbe Frage neu senden.
        k.verlauf.splice(pos - 1, 2);
        void kiSenden(n.anfrage);
      }
      return;
    }
    const vmenu = event.target.closest("[data-ki-vmenu]");
    if (vmenu) { const v = k.versionen[vmenu.getAttribute("data-ki-vmenu")]; v.offen = !v.offen; v.frage = null; kiEditorZeichne(); return; }
    const vwahl = event.target.closest("[data-ki-vwahl]");
    if (vwahl && !vwahl.disabled) { k.versionen[vwahl.getAttribute("data-ki-vart")].frage = vwahl.getAttribute("data-ki-vwahl"); kiEditorZeichne(); return; }
    if (event.target.closest("[data-ki-vnein]")) { Object.values(k.versionen).forEach((v) => { v.frage = null; }); kiEditorZeichne(); return; }
    const vja = event.target.closest("[data-ki-vja]");
    if (vja) { void kiVersionAnwenden(vja.getAttribute("data-ki-vart"), vja.getAttribute("data-ki-vja")); return; }
    if (Object.values(k.versionen || {}).some((v) => v.offen) && !event.target.closest(".as-ki-vliste")) { Object.values(k.versionen).forEach((v) => { v.offen = false; v.frage = null; }); kiEditorZeichne(); return; }
    const zurueck = event.target.closest("[data-ki-zurueck]");
    if (zurueck && !zurueck.disabled) { void kiVersionWechseln(zurueck.getAttribute("data-ki-zurueck"), -1); return; }
    const vor = event.target.closest("[data-ki-vor]");
    if (vor && !vor.disabled) { void kiVersionWechseln(vor.getAttribute("data-ki-vor"), 1); return; }
    const bild = event.target.closest("[data-ki-visual]");
    if (bild && !bild.disabled) { void kiVisualErzeugen(k.verlauf[Number(bild.getAttribute("data-ki-visual"))]); }
  });
  kiEditor.addEventListener("change", async (event) => {
    const feld = event.target.closest?.("[data-ki-stilref]");
    const datei = feld?.files?.[0];
    if (!datei || !state.ki) return;
    feld.value = "";
    if (!/^image\/(jpeg|png|webp)$/.test(datei.type)) { state.ki.hinweisVisual = "Nur JPG, PNG oder WebP."; kiEditorZeichne(); return; }
    try {
      const roh = await new Promise((ok, fehler) => { const leser = new FileReader(); leser.onload = () => ok(String(leser.result)); leser.onerror = fehler; leser.readAsDataURL(datei); });
      state.ki.stilReferenz = await alsJpegUnter(roh, 130000);
    } catch {
      state.ki.hinweisVisual = "Bild konnte nicht gelesen werden.";
    }
    kiEditorZeichne();
  });

  kiEditor.addEventListener("input", (event) => {
    const k = state.ki;
    if (!k) return;
    if (event.target.matches("[data-ki-text]")) {
      k.entwurf = event.target.value;
      k.hinweis = "";
      const z = kiEditor.querySelector("[data-ki-zaehler]");
      if (z) { z.textContent = `${k.entwurf.length.toLocaleString("de-DE")} / 3.000`; z.classList.toggle("is-zuviel", k.entwurf.length > 3000); }
      kiHinweis();
      kiAutosave();
    }
    if (event.target.matches("[data-ki-eingabe]")) {
      event.target.style.height = "auto";
      event.target.style.height = `${Math.min(160, event.target.scrollHeight)}px`;
    }
  });
  kiEditor.addEventListener("submit", (event) => {
    event.preventDefault();
    void kiSenden(kiEditor.querySelector("[data-ki-eingabe]")?.value);
  });
  kiEditor.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); kiEditorSchliessen(); return; }
    if (event.key === "Enter" && !event.shiftKey && event.target.matches("[data-ki-eingabe]")) {
      event.preventDefault();
      void kiSenden(event.target.value);
    }
    event.stopPropagation();
  });

  /* ── Formatierung der Caption: LinkedIn kennt nur Unicode-Fett und -Kursiv ── */
  const FMT_BASIS = { fett: [0x1d5d4, 0x1d5ee, 0x1d7ec], kursiv: [0x1d608, 0x1d622, null] };
  function fmtZeichen(z, art) {
    const c = z.codePointAt(0);
    const [gross, klein, ziffer] = FMT_BASIS[art];
    if (c >= 65 && c <= 90) return String.fromCodePoint(gross + c - 65);
    if (c >= 97 && c <= 122) return String.fromCodePoint(klein + c - 97);
    if (ziffer && c >= 48 && c <= 57) return String.fromCodePoint(ziffer + c - 48);
    return z;
  }
  function fmtZurueck(z) {
    const c = z.codePointAt(0);
    for (const [gross, klein, ziffer] of Object.values(FMT_BASIS)) {
      if (c >= gross && c < gross + 26) return String.fromCharCode(65 + c - gross);
      if (c >= klein && c < klein + 26) return String.fromCharCode(97 + c - klein);
      if (ziffer && c >= ziffer && c < ziffer + 10) return String.fromCharCode(48 + c - ziffer);
    }
    return z;
  }
  function fmtIst(text, art) {
    const [gross, klein] = FMT_BASIS[art];
    return [...text].some((z) => { const c = z.codePointAt(0); return (c >= gross && c < gross + 26) || (c >= klein && c < klein + 26); });
  }
  function fmtText(text, art) {
    if (art === "ohne") return [...text].map(fmtZurueck).join("").normalize("NFC");
    const roh = [...text].map(fmtZurueck).join("");
    if (fmtIst(text, art)) return roh.normalize("NFC");
    // Umlaute bleiben normale Buchstaben: LinkedIn setzt die Punkte sonst versetzt.
    return [...roh.normalize("NFC")].map((z) => fmtZeichen(z, art)).join("");
  }
  /** Markdown-Sterne aus dem Modell werden LinkedIn-Fett; Sterne erscheinen nie in der Caption. */
  function sterneZuFett(text) {
    return String(text || "")
      .replace(/\*\*([^*\n]+?)\*\*/g, (_, inhalt) => fmtText(inhalt, "fett"))
      .replace(/\*\*/g, "");
  }
  function fmtZeilen(text, art) {
    const zeilen = text.split("\n");
    return zeilen.map((z, i) => {
      const ohne = z.replace(/^(\s*)(?:•\s|\d+\.\s)/, "$1");
      if (!z.trim()) return z;
      if (art === "liste") return /^\s*•\s/.test(z) ? ohne : `• ${ohne}`;
      return /^\s*\d+\.\s/.test(z) ? ohne : `${i + 1}. ${ohne}`;
    }).join("\n");
  }
  /** Auswahl im Textfeld formatieren; ohne Auswahl die aktuelle Zeile. */
  function captionFormatieren(feld, art) {
    if (!feld) return "";
    let a = feld.selectionStart, b = feld.selectionEnd;
    const wert = feld.value;
    if (art === "liste" || art === "nummern" || a === b) {
      a = wert.lastIndexOf("\n", a - 1) + 1;
      const ende = wert.indexOf("\n", b);
      b = ende < 0 ? wert.length : ende;
    }
    const teil = wert.slice(a, b);
    const neu = art === "liste" || art === "nummern" ? fmtZeilen(teil, art) : fmtText(teil, art);
    feld.focus();
    feld.setSelectionRange(a, b);
    // execCommand haelt Rueckgaengig (Cmd+Z) am Leben; sonst direkt setzen.
    if (!document.execCommand || !document.execCommand("insertText", false, neu)) feld.setRangeText(neu, a, b, "select");
    feld.setSelectionRange(a, a + neu.length);
    feld.dispatchEvent(new Event("input", { bubbles: true }));
    return feld.value;
  }
  function captionFormatLeiste(attr = "data-fmt") {
    const k = (art, icon, titel) => `<button type="button" ${attr}="${art}" title="${titel}" aria-label="${titel}"><i class="${icon}"></i></button>`;
    return `<div class="as-capfmt" role="toolbar" aria-label="Caption formatieren">${k("fett", "fa-solid fa-bold", "Fett")}${k("kursiv", "fa-solid fa-italic", "Kursiv")}<span></span>${k("liste", "fa-solid fa-list-ul", "Aufzählung")}${k("nummern", "fa-solid fa-list-ol", "Nummerierung")}<span></span>${k("ohne", "fa-solid fa-text-slash", "Formatierung entfernen")}</div>`;
  }

  function euro(wert) {
    const n = Number(wert);
    if (wert === null || wert === undefined || wert === "" || !Number.isFinite(n)) return "-";
    if (n > 0 && n < 0.01) return "unter 1 Cent";
    return `${n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 3 })} €`;
  }

  function datumZeit(wert) {
    return wert ? new Date(wert).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";
  }

  /** Seitenleiste fuer die Caption: Modell, Kosten, Tone of Voice und wie gut er getroffen ist. */
  function oeffneCaptionInfo() {
    const c = state.captionInfo || {};
    const zeile = (titel, wert) => `<div class="as-bildinfo-feld"><span>${esc(titel)}</span><b>${esc(wert || "-")}</b></div>`;
    const tonGenutzt = state.toneGenutzt === null ? "-" : state.toneGenutzt ? "Ja" : "Nein";
    const scoreHtml = () => {
      const t = state.toneScore;
      if (!state.toneGenutzt) return '<p>Für diese Caption wurde kein Tone of Voice genutzt.</p>';
      if (!t) return '<p>Wird bewertet …</p>';
      if (t.score === null || t.score === undefined) return `<p>${esc(t.grund || "Bewertung nicht verfügbar.")}</p>`;
      return `<div class="as-bildinfo-score"><b>${esc(t.score)}</b><span>von 100</span></div><p>${esc(t.grund || "")}</p>`;
    };
    const p = state.captionPruefung;
    const pruefHtml = () => {
      if (!state.toneGenutzt || !p) return "";
      const offen = offeneCaptionBefunde();
      const geaendert = p.fingerabdruck !== captionFingerabdruck(state.postText || "");
      const urteil = geaendert ? "Caption seit der Prüfung geändert" : offen.length ? "Abweichungen" : p.geprueft === false ? "Nicht geprüft" : "Bestanden";
      const hinweise = !geaendert && Array.isArray(p.hinweise) ? p.hinweise : [];
      return `<div class="as-bildinfo-text"><span>Gegenprüfung ${esc(p.pruefmodell || "")}</span><p><b>${esc(urteil)}</b>${p.repariert ? " · vor der Ausgabe korrigiert" : ""}</p>${offen.length ? `<ul class="as-bildinfo-befunde">${offen.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}${hinweise.length ? `<p>Hinweise</p><ul class="as-bildinfo-hinweise">${hinweise.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}</div>`;
    };
    const zeichne = () => {
      bildInfo.innerHTML = `
      <header class="as-bildinfo-kopf"><h3>Caption</h3>
        <button type="button" class="as-bildinfo-zu" data-act="bild-info-zu" aria-label="Schließen"><i class="fa-solid fa-xmark"></i></button></header>
      <div class="as-bildinfo-text"><span>Tone-of-Voice-Score</span>${scoreHtml()}</div>
      ${pruefHtml()}
      <div class="as-bildinfo-raster">
        ${zeile("Tone of Voice genutzt", tonGenutzt)}${zeile("Modell", state.toneGenutzt && p?.schreibmodell ? p.schreibmodell : String(c.model || "").replace(/^[a-z]+\//, ""))}
        ${zeile("Kosten Caption", euro(c.cost_eur))}${zeile("Zeichen", String((state.postText || "").length.toLocaleString("de-DE")))}
        ${zeile("Erstellt", datumZeit(c.created_at))}
      </div>`;
      bildInfo.hidden = false;
    };
    // Nach einer Aenderung der Caption gilt der alte Score nicht mehr.
    if (state.toneScore && state.toneScore.text !== (state.postText || "")) state.toneScore = null;
    zeichne();
    if (state.toneGenutzt && !state.toneScore && state.assetId) {
      const text = state.postText || "";
      void api("tone_score", { asset_id: state.assetId, post_text: text })
        .then((res) => { state.toneScore = { ...(res || { score: null, grund: "Bewertung nicht verfügbar." }), text }; })
        .catch(() => { state.toneScore = { score: null, grund: "Bewertung nicht verfügbar." }; })
        .then(() => { if (!bildInfo.hidden && bildInfo.querySelector("h3")?.textContent === "Caption") zeichne(); });
    }
  }

  function oeffneBildInfo(slide) {
    const src = privatBildSrc();
    if (!slide || !src) return;
    const m = slide.ki_bild_meta || {};
    const datum = m.erstellt ? new Date(m.erstellt).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";
    const ci = !m.ci_geprueft ? "Nicht geprüft" : m.ci_ok ? "Bestanden" : `Auffällig: ${m.ci_grund || "ROOTS-Zeichen im Bild"}`;
    const zeile = (titel, wert) => `<div class="as-bildinfo-feld"><span>${esc(titel)}</span><b>${esc(wert || "-")}</b></div>`;
    bildInfo.innerHTML = `
      <header class="as-bildinfo-kopf"><h3>${esc(m.stil || state.privatBildStil || "Bild")}</h3>
        <button type="button" class="as-bildinfo-zu" data-act="bild-info-zu" aria-label="Schließen"><i class="fa-solid fa-xmark"></i></button></header>
      <img class="as-bildinfo-bild" src="${attr(src)}" alt="">
      <div class="as-bildinfo-text"><span>Visual-Auftrag</span><p>${esc(m.auftrag || "Nicht gespeichert")}</p></div>
      <div class="as-bildinfo-raster">
        ${zeile("Stil", m.stil || state.privatBildStil)}${zeile("Modell", m.modell)}${zeile("Format", m.format)}
        ${zeile("CI-Prüfung", ci)}${zeile("Kosten Visual", euro(m.kosten_eur))}${zeile("Erstellt", datum)}
        <div class="as-bildinfo-feld as-bildinfo-ki"><span>AI-Kennzeichnung</span>
          <b>${esc(kiKennzeichenText(m.ki_kennzeichen))}</b>
          <button type="button" class="as-ki-kenn${m.ki_kennzeichen?.an ? "" : " is-aus"}" data-act="ki-kennzeichen" aria-pressed="${m.ki_kennzeichen?.an ? "true" : "false"}"${state.nurLesen ? " disabled" : ""}><span>✦</span>AI</button></div>
      </div>
      <footer class="as-bildinfo-fuss">
        <button type="button" class="as-btn as-btn--primary" data-act="ki-visual"${state.kiLaeuft ? " disabled" : ""}><i class="fa-solid fa-rotate-right"></i>Visual neu generieren</button>
        <button type="button" class="as-btn" data-act="privat-bild-laden"><i class="fa-solid fa-download"></i>Visual herunterladen</button>
      </footer>`;
    bildInfo.hidden = false;
  }

  /** Vom Betrieb nachgezogene Bilder kommen in voller Groesse; einmal
   *  verkleinern, sonst scheitert spaeter „Entwurf speichern“ an der Grenze. */
  async function verkleinerePrivatBild() {
    const src = privatBildSrc();
    if (state.nurLesen || !src || src.length <= 470000 || !state.assetId || state.answers.profile !== "private") return;
    try {
      const bild = await alsJpegUnter(src, 470000);
      const gespeichert = await api("save_privat_bild", { asset_id: state.assetId, index: 0, bild, stil_id: state.slides[0]?.ki_bild_stil || "", version: false });
      if (gespeichert?.html && state.slides[0]) { state.slides[0].ki_layout = String(gespeichert.html); render(); }
    } catch { /* bleibt gross, Anzeige funktioniert trotzdem */ }
  }

  function kiKennzeichenText(k) {
    if (!k) return "Nicht geprüft";
    const quelle = k.quelle === "Bildstil" ? "Bildstil" : k.quelle === "KI-Prüfung" ? "KI-Prüfung" : k.quelle === "manuell" ? "Von Hand" : "Ungeprüft";
    return `${k.an ? "An" : "Aus"} · ${quelle}${k.grund && k.quelle !== "manuell" ? `: ${k.grund}` : ""}`;
  }

  /** Brennt die Kennzeichnung fuer den Download ins Bild, wie im Bildtool. */
  async function mitKiKennzeichen(src) {
    const bild = await ladeBild(src);
    try { await document.fonts?.load("700 40px 'Circular Std'"); } catch { /* Ersatzschrift */ }
    const canvas = document.createElement("canvas");
    canvas.width = bild.naturalWidth;
    canvas.height = bild.naturalHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(bild, 0, 0);
    const W = canvas.width, H = canvas.height;
    const h = Math.max(20, Math.round(Math.min(W, H) * 0.042));
    const rand = Math.round(Math.min(W, H) * 0.03);
    const schrift = Math.round(h * 0.52);
    ctx.font = `700 ${schrift}px 'Circular Std', -apple-system, 'Helvetica Neue', Arial, sans-serif`;
    const stern = "\u2726", text = "AI", luecke = schrift * 0.32;
    const bs = ctx.measureText(stern).width, bt = ctx.measureText(text).width;
    const w = Math.round(h * 0.5 + bs + luecke + bt + h * 0.5);
    const x = rand, y = H - rand - h;
    ctx.fillStyle = "rgba(0, 22, 62, 0.72)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2); else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#8FB6FD";
    ctx.fillText(stern, x + h * 0.5, y + h / 2 + 1);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, x + h * 0.5 + bs + luecke, y + h / 2 + 1);
    return canvas.toDataURL("image/jpeg", 0.92);
  }

  async function schalteKiKennzeichen() {
    const slide = state.slides[0];
    const src = privatBildSrc();
    if (!slide || !src || !state.assetId || state.nurLesen) return;
    const m = { ...(slide.ki_bild_meta || {}) };
    const vorher = m.ki_kennzeichen || {};
    m.ki_kennzeichen = { an: !vorher.an, quelle: "manuell", grund: "" };
    try {
      const gespeichert = await api("save_privat_bild", { asset_id: state.assetId, index: 0, bild: src, stil_id: slide.ki_bild_stil || "", meta: m, version: false, nur_kennzeichen: true });
      slide.ki_bild_meta = gespeichert?.meta || m;
      if (gespeichert?.html) slide.ki_layout = String(gespeichert.html);
      slide.html = {};
      render();
      oeffneBildInfo(slide);
    } catch (err) {
      notify?.(err && err.message ? fehlerKlartext(String(err.message)) : "Kennzeichnung nicht gespeichert.", "err");
    }
  }

  function privatBildSrc() {
    const layout = String(state.slides[0]?.ki_layout || "");
    if (!layout.includes("data-ki-bild")) return "";
    const treffer = /src="(data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+)"/.exec(layout);
    return treffer ? treffer[1] : "";
  }

  function kiStatusHtml() {
    if (isMemo || state.answers.profile !== "private") return "";
    const f = state.kiFortschritt;
    if (state.answers.asset_type !== "carousel") {
      const bildZeile = state.kiLaeuft ? "Visual wird generiert" : f?.fehler ? f.fehler
        : state.privatBildCi ? `CI-Prüfung: ${state.privatBildCi}` : "";
      const vorhanden = Boolean(privatBildSrc());
      const knoepfe = state.assetId
        ? `<button type="button" class="as-btn as-btn--primary" data-act="ki-editor" data-ziel="bild"><i class="fa-solid fa-wand-magic-sparkles"></i>Mit KI bearbeiten</button><button type="button" class="as-btn" data-act="ki-visual"${state.kiLaeuft ? " disabled" : ""}><i class="fa-solid fa-rotate-right"></i>${vorhanden ? "Visual neu generieren" : "Visual generieren"}</button>`
          + (vorhanden ? `<button type="button" class="as-btn" data-act="privat-bild-laden"><i class="fa-solid fa-download"></i>Visual herunterladen</button>` : "")
        : "";
      return knoepfe || bildZeile ? `<div class="as-group"><span>Visual${state.privatBildStil ? ` · ${esc(state.privatBildStil)}` : ""}</span>${knoepfe}${bildZeile ? `<p class="as-savehint">${esc(bildZeile)}</p>` : ""}</div>` : "";
    }
    const zeile = state.kiLaeuft && f ? `Visual im eigenen Stil · Folie ${f.fertig + 1} von ${f.gesamt}`
      : f?.fehler ? f.fehler
      : !state.kiVisual ? "Keine eigenen Posts hinterlegt"
      : "";
    const knopf = state.kiVisual && state.assetId
      ? `<button type="button" class="as-btn" data-act="ki-visual"${state.kiLaeuft ? " disabled" : ""}><i class="fa-solid fa-wand-magic-sparkles"></i>Visual im eigenen Stil bauen</button>`
      : "";
    return knopf || zeile ? `<div class="as-group"><span>Visual</span>${knopf}${zeile ? `<p class="as-savehint">${esc(zeile)}</p>` : ""}</div>` : "";
  }

  function emptyImage() {
    return { src: "", pos: "50% 50%" };
  }

  function imageAt(model, key) {
    if (!model) return emptyImage();
    const treffer = /^(benchmarks|potentials)\.(\d+)$/.exec(String(key || ""));
    if (treffer) {
      const liste = model[treffer[1]];
      const eintrag = Array.isArray(liste) ? liste[Number(treffer[2])] : null;
      return eintrag?.image || emptyImage();
    }
    if (["cover", "insight", "quote_portrait", "contact_portrait"].includes(key)) return model[key] || emptyImage();
    return model.image || emptyImage();
  }

  /**
   * Der Motivhinweis, den das Modell zur Folie geschrieben hat. Die Datei
   * kommt vom Nutzer, deshalb ist der Hinweis das Einzige, was den leeren
   * Platz erklaert.
   */
  function imageHintAt(model, key) {
    if (!model) return "";
    const treffer = /^(benchmarks|potentials)\.(\d+)$/.exec(String(key || ""));
    if (treffer) {
      const liste = model[treffer[1]];
      const eintrag = Array.isArray(liste) ? liste[Number(treffer[2])] : null;
      return String(eintrag?.image_hint || "");
    }
    return String(model.imageHint || model.image_hint || "");
  }

  function bildWert(bild, feld, standard) {
    const wert = Number(bild?.[feld]);
    return Number.isFinite(wert) ? wert : standard;
  }

  function setImageAt(model, key, image) {
    if (!model) return;
    const treffer = /^(benchmarks|potentials)\.(\d+)$/.exec(String(key || ""));
    if (treffer) {
      const liste = model[treffer[1]];
      const eintrag = Array.isArray(liste) ? liste[Number(treffer[2])] : null;
      if (eintrag) eintrag.image = image;
      return;
    }
    if (["cover", "insight", "quote_portrait", "contact_portrait"].includes(key)) model[key] = image;
    else if ("image" in model) model.image = image;
  }

  function padItems(list, count) {
    const out = Array.isArray(list) && list.length ? list.slice() : [];
    while (out.length < count) out.push({});
    return out.slice(0, count);
  }

  function normalizeMemo(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const kpis = padItems(toArray(src.kpis), 4);
    const benchmarks = padItems(toArray(src.benchmarks), 3);
    const potentials = padItems(toArray(src.potentials), 3);
    return {
      ...MEMO_DEFAULTS,
      ...Object.fromEntries(Object.keys(MEMO_DEFAULTS).filter((key) => !/^(kpi|bm|pot)\d/.test(key)).map((key) => [key, String(src[key] ?? MEMO_DEFAULTS[key])])),
      uid: uid(),
      document_label: String(src.document_label || company || "Executive Memo"),
      document_date: String(src.document_date || new Date().toLocaleDateString("de-DE", { month: "long", year: "numeric" })),
      // Die Felder kommen aus der Nutzlast. Die Rückfälle greifen nur für alte
      // Entwürfe, die vor der vierseitigen Vorlage erzeugt wurden; neue
      // Nutzlasten tragen sie selbst, sonst lehnt das Backend sie ab.
      summary_0: String(src.summary_0 || src.market_title || ""),
      summary_1: String(src.summary_1 || src.benchmark_title || ""),
      summary_2: String(src.summary_2 || src.potentials_title || ""),
      insight_title: String(src.insight_title || src.market_title || ""),
      quote_text: String(src.quote_text || src.potentials_lead || ""),
      cover: src.cover || emptyImage(),
      insight: src.insight || emptyImage(),
      // Das Zitat trägt dieselbe Person wie der Kontakt, also auch dasselbe
      // Porträt. Ohne Bild blendet die Vorlage den Kreis aus und die Zeile
      // rutscht an den Rand.
      quote_portrait: src.quote_portrait || { ...MEMO_EXAMPLE.images.contact_portrait },
      contact_portrait: src.contact_portrait || { ...MEMO_EXAMPLE.images.contact_portrait },
      fieldStyles: {},
      title: String(src.title || ""),
      standfirst: String(src.standfirst || ""),
      market_title: String(src.market_title || ""),
      market_p1: String(src.market_p1 || ""),
      market_lead2: String(src.market_lead2 || ""),
      market_p2: String(src.market_p2 || ""),
      kpis: kpis.map((item) => ({
        value: String(item?.value || ""),
        label: String(item?.label || ""),
        source: String(item?.source || ""),
      })),
      benchmark_title: String(src.benchmark_title || ""),
      benchmarks: benchmarks.map((item) => ({
        name: String(item?.name || ""),
        title: String(item?.title || ""),
        text: String(item?.text || ""),
        tag: String(item?.tag || ""),
        image_hint: String(item?.image_hint || ""),
        image: {
          src: String(item?.image?.src || ""),
          pos: String(item?.image?.pos || "50% 50%"),
          fit: benchmarkFit(item?.image),
          bg: String(item?.image?.bg || ""),
          quelle: String(item?.image?.quelle || ""),
          zoom: Number(item?.image?.zoom) || 1,
          opacity: Number(item?.image?.opacity) || 1,
          overlay: Number(item?.image?.overlay ?? 1),
        },
      })),
      potentials_title: String(src.potentials_title || ""),
      potentials_lead: String(src.potentials_lead || ""),
      potentials_lead2: String(src.potentials_lead2 || ""),
      potentials: potentials.map((item) => ({
        label: "",
        title: String(item?.title || ""),
        finding: "",
        potential: String(item?.potential || ""),
        image_hint: String(item?.image_hint || ""),
        image: {
          src: String(item?.image?.src || ""),
          pos: String(item?.image?.pos || "50% 50%"),
          fit: item?.image?.fit === "contain" ? "contain" : "cover",
          zoom: Number(item?.image?.zoom) || 1,
          opacity: Number(item?.image?.opacity) || 1,
          overlay: Number(item?.image?.overlay ?? 1),
        },
      })),
      cta: String(src.cta || ""),
      about_fit: String(src.about_fit || ""),
      about_fit2: String(src.about_fit2 || ""),
      sources: toArray(src.sources).map((line) => String(line || "")),
      html: {},
    };
  }

  /* ── Bühne: LinkedIn-Slide aus der echten Vorlage ── */

  /**
   * Rendert einen Slide aus dem Markup des bereits gebauten ROOTS-Assets.
   * Die Vorlagen in asset-templates.js sind unveraendert aus den Einzelposts
   * uebernommen; hier werden nur Platzhalter gefuellt. Vorschau und fertiges
   * Asset benutzen denselben Weg, deshalb kann die Vorschau nicht luegen.
   */
  function slideHtml(slide, editable = true) {
    let html = slide.variant === "KI" && slide.ki_layout
      ? kiSicher(slide.ki_layout)
      // Privat gibt es keine Tool-Layouts: bis das Visual steht, zeigt die
      // Folie das Vorbild mit KI-Hinweis.
      : !isMemo && (state.answers.profile === "private" || (!state.rootsAssets && !state.assetId)) ? kiWarteHtml()
      : (ASSET_TEMPLATES[slide.variant] || ASSET_LAYOUTS[slide.variant] || ASSET_TEMPLATES.B);
    html = expandRepeats(html, slide);
    html = fillTemplate(html, slide);
    html = ergaenzeZitatQuelle(html, slide);
    html = wrapImageSlots(html, slide, editable);
    html = wendeStilAn(html, slide);
    if (editable) {
      html = html.replace(/data-field="([a-z0-9_.]+)"/g, 'data-field="$1" contenteditable="true" spellcheck="false"');
    }
    // Kein Eingriff in die Anmutung: jedes gebaute Asset bringt seine mit, und
    // die Textfarben stehen inline im Markup. Ein Umschalten der Klasse hat
    // vorher weisse Schrift auf weissem Grund erzeugt - die Kachel sah leer aus.
    // lang="de" ist die Bedingung für hyphens:auto. Ohne sie trennt der Browser
    // lange Komposita nicht und der Titel läuft aus der Kachel.
    const nurBild = (slide.variant === "KI" && String(slide.ki_layout || "").includes("data-ki-bild"))
      || /li-ki-fehler/.test(html);
    return `<div class="as-stage as-stage--tpl${nurBild ? " as-stage--bild" : ""}" lang="de" data-stage data-uid="${attr(slide.uid)}" data-variant="${attr(slide.variant)}">${html}</div>`;
  }

  /**
   * Eigener Stil der Privatvorlage. Titel- und Endfolien (und die Einzelbilder
   * Titel, Zitat, Titel dunkel) bekommen Portraet, Anfuehrungszeichen und
   * Pinselstrich; alle Folien Verlauf, Akzent und Rahmen. Die Akzentblaus der
   * dunklen Vorlagen stehen als Farbwert im Markup und werden dort ersetzt.
   */
  function wendeStilAn(html, slide) {
    const stil = state.chrome?.custom ? state.chrome.stil : null;
    if (!stil) return html;
    const farbe = (wert) => /^#[0-9a-f]{6}$/i.test(String(wert || "")) ? String(wert) : "";
    const von = farbe(stil.verlauf_von);
    const bis = farbe(stil.verlauf_bis);
    const akzent = farbe(stil.akzent);
    const verlauf = Boolean(von && bis);
    const portraet = /^data:image\/(png|webp);base64,/.test(String(stil.portraet || "")) ? String(stil.portraet) : "";
    if (!verlauf && !akzent && !stil.rahmen && !stil.zitatzeichen && !stil.pinsel && !portraet) return html;
    const variante = String(slide.variant || "");
    const titel = ["A", "B", "M", "U1", "U2", "U5", "U6"].includes(variante);
    const ende = ["U3", "U4", "U7", "U8"].includes(variante);
    const dunkel = verlauf || LOOK[variante] === "dunkel";
    const mitPortraet = Boolean(portraet) && (titel || ende);
    const klassen = ["as-stil",
      verlauf ? "stil-verlauf" : "",
      akzent ? "mit-akzent" : "",
      mitPortraet ? "mit-portraet" : "",
      (titel || ende) && (stil.zitatzeichen || stil.pinsel) ? "ohne-linie" : "",
    ].filter(Boolean).join(" ");
    const variablen = [
      verlauf ? `--stil-von:${von};--stil-bis:${bis}` : "",
      akzent ? `--stil-akzent:${akzent}` : "",
      `--stil-rahmen:${dunkel ? "rgba(255,255,255,.85)" : (akzent || "#0f172a")}`,
    ].filter(Boolean).join(";");
    if (akzent) html = html.replace(/#5a9bff|#6ea3ff/gi, "var(--stil-akzent)");
    if (verlauf) html = html.replace(/#c3d3f0|#dbe6fb|#b9c9e8/gi, "rgba(255,255,255,.84)");
    if (mitPortraet) {
      // Neben dem Portraet ist die Spalte halb so breit; die Startgroesse
      // sinkt mit, den Rest regelt die Schriftanpassung.
      html = html.replace(/(<(?:h1|p)\b[^>]*?font-size:)(\d+)px([^>]*data-field="(?:title|quote)")/g,
        (_m, a, px, b) => `${a}${Math.round(Number(px) * 0.68)}px${b}`);
      html = html.replace(/(<p\b[^>]*?font-size:)(\d+)px([^>]*data-field="subtitle")/g,
        (_m, a, px, b) => `${a}${Math.round(Number(px) * 0.9)}px${b}`);
    }
    if (titel && stil.zitatzeichen && variante !== "A") {
      html = html.replace(/<h1\b[^>]*data-field="title"/, (treffer) => `<div class="stil-zitat" aria-hidden="true">&rdquo;</div>${treffer}`);
    }
    if (titel && stil.pinsel) {
      const feld = variante === "A" ? "quote" : "subtitle";
      html = html.replace(new RegExp(`(<p\\b[^>]*data-field="${feld}"[^>]*>[\\s\\S]*?<\\/p>)`), '$1<div class="stil-pinsel" aria-hidden="true"></div>');
    }
    const deko = `${stil.rahmen ? '<div class="stil-rahmen" aria-hidden="true"></div>' : ""}${mitPortraet ? `<img class="stil-portraet" src="${attr(portraet)}" alt="">` : ""}`;
    html = html.replace(/^(\s*<div class="li)([^"]*)"/, (_m, a, b) => `${a}${b} ${klassen}" style="${variablen}"`);
    if (deko) html = html.replace(/<\/div>\s*$/, `${deko}</div>`);
    return html;
  }

  /**
   * Zweite Sicherung fuer KI-Gestaltung (die erste laeuft auf dem Server):
   * keine Skripte, keine Ereignis-Attribute, keine Links, Bilder nur aus den
   * Platzhaltern oder als Data-URI.
   */
  function kiWarteHtml() {
    // Entwurf steht, Bild fehlt und nichts laeuft: das Bild ist gescheitert.
    // Fehlerzeichen statt Zauberstab, darunter der Weg zum neuen Versuch.
    if (!state.kiLaeuft && state.assetId && state.step !== "form" && state.answers.asset_type !== "carousel") {
      const grund = state.kiFortschritt?.fehler || "Das Visual konnte nicht erstellt werden.";
      return `<div class="li li-ki-fehler" role="img" aria-label="Bild konnte nicht generiert werden" style="width:1080px;height:1080px;position:relative;overflow:hidden;background:#f8fafc;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:44px;padding:0 120px;text-align:center;font-family:inherit">
      <span style="width:190px;height:190px;border-radius:50%;background:#fee2e2;display:grid;place-items:center"><i class="fa-solid fa-triangle-exclamation" style="font-size:84px;color:#dc2626"></i></span>
      <span style="font-weight:700;font-size:46px;line-height:1.25;font-family:inherit;color:#0f172a">Visual nicht erstellt</span>
      <span style="font-weight:400;font-size:32px;line-height:1.45;font-family:inherit;color:#475569;max-width:780px">${esc(grund)}</span>
      <button type="button" class="as-ki-nochmal" data-act="ki-visual" style="pointer-events:auto;font-weight:600;font-size:36px;line-height:1;font-family:inherit;padding:30px 60px;border:0;border-radius:999px;background:#206efb;color:#fff;box-shadow:0 14px 34px rgba(32,110,251,.32);cursor:pointer;display:inline-flex;align-items:center;gap:20px"><i class="fa-solid fa-rotate-right"></i>Erneut versuchen</button>
    </div>`;
    }
    // Sonst der Zauberstab: das Visual entsteht erst nach dem Erzeugen.
    return `<div class="li li-ki-warte" role="img" aria-label="KI-Visual im eigenen Stil" style="width:1080px;height:1350px;position:relative;overflow:hidden;background:#f1f5f9;display:flex;align-items:center;justify-content:center">
      <i class="fa-solid fa-wand-magic-sparkles" style="font-size:150px;color:#206efb${state.kiLaeuft ? ";animation:asKiPuls 1.6s ease-in-out infinite" : ""}"></i>
      ${state.kiLaeuft && state.visualSchritt ? `<span style="position:absolute;left:0;right:0;bottom:140px;text-align:center;font-weight:600;font-size:40px;line-height:1.2;font-family:inherit;color:#475569">${esc(state.visualSchritt)}</span>` : ""}
      <style>@keyframes asKiPuls{50%{opacity:.35;transform:scale(.92)}}</style>
    </div>`;
  }

  function kiSicher(html) {
    const doc = new DOMParser().parseFromString(`<body>${String(html || "")}</body>`, "text/html");
    doc.body.querySelectorAll("script,style,iframe,object,embed,link,meta,form,input,button,foreignObject").forEach((el) => el.remove());
    doc.body.querySelectorAll("*").forEach((el) => {
      [...el.attributes].forEach((a) => {
        const name = a.name.toLowerCase();
        if (name.startsWith("on") || name === "href" || name === "xlink:href" || name === "srcset") el.removeAttribute(a.name);
        if (name === "src" && !/^(\{\{(portraet|logo)\}\}|data:image\/)/.test(a.value)) el.removeAttribute(a.name);
      });
    });
    return doc.body.innerHTML.replace(/%7B%7B(portraet|logo)%7D%7D/g, "{{$1}}");
  }

  /** Ein Zitat ohne sichtbare Person wirkt wie eine unbelegte Werbeaussage.
   *  Die historischen A/J-Vorlagen hatten das Feld im Modell, aber nicht im
   *  Markup. Wir ergänzen es direkt unter dem Zitat, in beiden Varianten. */
  function ergaenzeZitatQuelle(html, slide) {
    if (!["A", "J"].includes(slide.variant) || !String(slide.attribution || "").trim()) return html;
    const quelle = `<p style="font-size:26px;line-height:1.3;font-weight:600;color:#b9c9e8;margin-top:24px;" data-field="attribution">${markiere(esc(slide.attribution))}</p>`;
    return html.replace(/(<p[^>]*data-field="quote"[^>]*>[\s\S]*?<\/p>)/, `$1${quelle}`);
  }

  /** Wiederholte Bloecke: ein Eintrag je Aufzaehlung, Kennzahl oder Schritt. */
  function expandRepeats(html, slide) {
    return html.replace(/<!--repeat:([a-z]+)-->([\s\S]*?)<!--\/repeat-->/g, (_m, feld, block) => {
      const liste = feld === "bullets" ? (slide.bullets.length ? slide.bullets : ["", "", ""])
        : feld === "stats" ? (slide.stats.length ? slide.stats : [{}, {}, {}])
        : feld === "steps" ? (slide.steps.length ? slide.steps : [{}, {}, {}])
        : [];
      return liste.map((eintrag, i) => {
        const werte = feld === "bullets"
          ? { item: String(eintrag || ""), n: String(i + 1) }
          : feld === "stats"
            ? { value: String(eintrag?.value || ""), label: String(eintrag?.label || ""), n: String(i + 1) }
            : { n: String(eintrag?.n || String(i + 1)), title: String(eintrag?.title || ""), text: String(eintrag?.text || "") };
        // Der Index wandert in data-field, damit die Werkbank den Eintrag
        // wiederfindet: bullets.0 statt nur bullets.
        return block
          .replace(/data-field="([a-z_]+)"/g, (__m, name) => `data-field="${feld}.${i}.${name}"`)
          .replace(/\{\{([a-z_]+)\}\}/g, (__m, name) => markiere(esc(werte[name] ?? "")));
      }).join("");
    });
  }

  function fillTemplate(html, slide) {
    const werte = {
      // Eigene Vorlagen bringen ihr eigenes Zeichen mit; ohne eines bleibt der
      // Platz leer statt das ROOTS-Logo unter fremdem Namen zu zeigen.
      logo: state.chrome.custom ? (state.chrome.logo || LEER_BILD) : (state.logo || LOGO_PATH),
      domain: state.chrome.domain || "",
      kicker: slide.kicker,
      title: slide.title,
      subtitle: slide.subtitle,
      quote: slide.quote,
      attribution: slide.attribution,
      stat_value: slide.stat.value,
      stat_label: slide.stat.label,
      myth: slide.myth,
      fact: slide.fact,
      takeaway: slide.takeaway,
      footer_left: slide.footerLeft,
      slot_a: slide.slot_a || "",
      slot_b: slide.slot_b || "",
      slot_c: slide.slot_c || "",
      slot_d: slide.slot_d || "",
      slot_center: slide.slot_center || "",
      // Nur bei den Datenlayouts: die Zeile ueber dem Titel. Nicht den Kicker
      // wiederholen, der steht schon oben rechts in der Kachel.
      eyebrow: "Abbildung",
      image: slide.image.src || "",
      portraet: state.meinStil?.portraet || LEER_BILD,
    };
    (slide.stats || []).forEach((eintrag, i) => {
      werte[`stat${i + 1}_value`] = eintrag?.value || "";
      werte[`stat${i + 1}_label`] = eintrag?.label || "";
    });
    (slide.steps || []).forEach((schritt, i) => {
      werte[`step${i + 1}_n`] = schritt?.n || "";
      werte[`step${i + 1}_title`] = schritt?.title || "";
      werte[`step${i + 1}_text`] = schritt?.text || "";
    });
    return html.replace(/\{\{([a-z0-9_]+)\}\}/g, (_m, name) => {
      const wert = werte[name];
      if (name === "logo" || name === "image" || name === "portraet") return attr(wert || "");
      const bearbeitet = slide.html?.[name];
      if (typeof bearbeitet === "string") return bearbeitet;
      return markiere(esc(wert || ""));
    });
  }

  /**
   * Zwei Auszeichnungen, die im Text stehen muessen, weil nur der Text weiss,
   * wo sie hingehoeren: ~~Wort~~ wird durchgestrichen, **Vorspann** wird fett.
   * Beide steckten in den gebauten Assets als inline-Markup in Ueberschrift,
   * Aufzaehlung und Kernaussage-Band und waren mit dem Platzhalter verloren.
   */
  function markiere(text) {
    return text
      .replace(/~~([^~]{1,60})~~/g,
        '<span style="color:var(--extra-muted);text-decoration:line-through;text-decoration-color:var(--brand);text-decoration-thickness:8px;">$1</span>')
      .replace(/\*\*([^*]{1,120})\*\*/g, "<b>$1</b>");
  }

  /** Fotos bekommen ein Bild-Icon. Der Zuschnitt läuft im Popup, nicht als Leiste auf der Folie. */
  /**
   * Die Knoepfe am Bild gehoeren nur in die Werkbank. In Miniatur und Vorschau
   * steckten sie als <button> in einem <button> - ungueltiges HTML, das der
   * Parser aufbricht: die Dropdown-Zeile verlor dadurch ihren Namen und ihr
   * Markup rutschte heraus.
   */
  function wrapImageSlots(html, model, editable = true) {
    const uiFor = (key) => {
      if (!editable) return "";
      const hat = Boolean(imageAt(model, key).src);
      // Ein Stift, ein Klick, ein Fenster: hochladen, zuschneiden, verschieben.
      // Werkzeuge stehen im Fenster, nicht als Leiste auf dem Motiv.
      return `<div class="as-img-ui${hat ? " is-filled" : " is-empty"}" data-as-chrome>
      <button type="button" class="as-img-edit" data-act="img-edit" data-imgkey="${attr(key)}" aria-label="${hat ? "Bild bearbeiten" : "Bild einfügen"}" title="${hat ? "Bild bearbeiten" : "Bild einfügen"}"><i class="fa-solid fa-pen"></i></button>
    </div>`;
    };
    if (html.includes("data-imgsrc")) {
      return html.replace(/(<img[^>]*data-imgsrc[^>]*>)/g, (imgTag) => {
        const key = /data-imgkey="([^"]+)"/.exec(imgTag)?.[1] || "image";
        return `<span class="as-picslot--tpl" data-imgslot data-imgkey="${attr(key)}">${imgTag}${uiFor(key)}</span>`;
      });
    }
    // Hintergrundbild (Vollbild und Zitat ueber Bild): Slot als Auflage. Ohne
    // Datei blieb dort eine weisse Flaeche unter dem Verlauf - in beiden
    // Vorschauen sah die Folie schlicht kaputt aus. Jetzt steht dort, welches
    // Motiv fehlt und dass es eingefuegt werden kann.
    if (/background-image:url\(/.test(html) && (!model?.variant || MIT_BILD.has(model.variant))) {
      const bild = imageAt(model, "image");
      const hinweis = imageHintAt(model, "image");
      // Transparenz, Groesse und Overlay stehen am Bild, nicht in der Vorlage:
      // dieselbe Vorlage traegt jedes Motiv, und der Export liest denselben Wert.
      if (bild.src) {
        const zoom = bildWert(bild, "zoom", 1);
        const deckung = bildWert(bild, "opacity", 1);
        html = html.replace(/(<div style="position:absolute;inset:0;background-image:url\([^)]*\)[^"]*)"/,
          (_m, kopf) => `${kopf};background-size:${Math.round(zoom * 100)}% auto;opacity:${deckung}"`);
        const overlay = bildWert(bild, "overlay", 1);
        if (overlay !== 1) {
          html = html.replace(/(<div class="ov" style="[^"]*)"/, (_m, kopf) => `${kopf};opacity:${overlay}"`);
        }
      }
      const leer = bild.src
        ? ""
        : `<span class="as-img-empty"><i class="fa-regular fa-image"></i><b>Motiv einfügen</b>${
          hinweis ? `<span>${esc(hinweis)}</span>` : ""
        }</span>`;
      return html.replace(/(<div style="position:absolute;inset:0;background-image:url\([^)]*\)[^"]*"><\/div>)/,
        `$1<span class="as-picslot--bg${bild.src ? "" : " is-empty"}" data-imgslot data-imgkey="image">${leer}${uiFor("image")}</span>`);
    }
    return html;
  }

  function memoHtml(memo, editable = true) {
    const werte = {
      ...MEMO_DEFAULTS,
      ...Object.fromEntries(Object.keys(MEMO_DEFAULTS).map((key) => [key, memo[key] ?? MEMO_DEFAULTS[key]])),
      uid: memo.uid,
      logo: state.logo || LOGO_PATH,
      title: memo.title,
      standfirst: memo.standfirst,
      market_title: memo.market_title,
      market_p1: memo.market_p1,
      market_p2: memo.market_p2,
      benchmark_title: memo.benchmark_title,
      potentials_title: memo.potentials_title,
      potentials_lead: memo.potentials_lead,
      market_lead2: memo.market_lead2,
      potentials_lead2: memo.potentials_lead2,
      cta: memo.cta,
      about_fit: memo.about_fit,
      about_fit2: memo.about_fit2,
      sources: memo.sources.filter(Boolean).join(" · "),
    };
    (memo.kpis || []).forEach((kpi, i) => {
      werte[`kpi${i + 1}_value`] = kpi?.value || "";
      werte[`kpi${i + 1}_label`] = kpi?.label || "";
      werte[`kpi${i + 1}_source`] = kpi?.source || "";
    });
    (memo.benchmarks || []).forEach((eintrag, i) => {
      werte[`bm${i + 1}_name`] = eintrag?.name || "";
      werte[`bm${i + 1}_title`] = eintrag?.title || "";
      werte[`benchmarks_${i}_image`] = eintrag?.image?.src || "";
      werte[`bm${i + 1}_text`] = eintrag?.text || "";
      werte[`bm${i + 1}_tag`] = eintrag?.tag || "";
      werte[`bm${i + 1}_hint`] = eintrag?.image_hint || "";
      werte[`bm${i + 1}_image`] = eintrag?.image?.src || "";
      werte[`bm${i + 1}_pos`] = eintrag?.image?.pos || "50% 50%";
    });
    (memo.potentials || []).forEach((eintrag, i) => {
      werte[`pot${i + 1}_title`] = eintrag?.title || "";
      werte[`pot${i + 1}_label`] = eintrag?.label || "";
      werte[`potentials_${i}_image`] = eintrag?.image?.src || "";
      werte[`pot${i + 1}_finding`] = eintrag?.finding || "";
      werte[`pot${i + 1}_potential`] = eintrag?.potential || "";
      werte[`pot${i + 1}_hint`] = eintrag?.image_hint || "";
      werte[`pot${i + 1}_image`] = eintrag?.image?.src || "";
      werte[`pot${i + 1}_pos`] = eintrag?.image?.pos || "50% 50%";
    });
    for (const key of ["cover", "insight", "quote_portrait", "contact_portrait"]) werte[`${key}_image`] = memo[key]?.src || "";
    werte.contact_href = ""; // Rebuilt from the edited contact field, never from arbitrary HTML.
    let html = MEMO_TEMPLATE.replace(/\{\{([a-z0-9_]+)\}\}/g, (_m, name) => {
      const wert = werte[name];
      if (name === "contact_href" || name === "logo" || name.endsWith("_image") || name.endsWith("_pos") || name === "uid") {
        return attr(wert || "");
      }
      const pfad = memoFieldPath(name);
      const bearbeitet = pfad ? memo.html?.[pfad] : undefined;
      if (typeof bearbeitet === "string") return bearbeitet;
      return markiere(esc(wert || ""));
    });
    html = html.replace(/<img[^>]*data-imgsrc[^>]*>/g, (tag) => {
      const key = /data-imgkey="([^"]+)"/.exec(tag)?.[1];
      const img = imageAt(memo, key);
      const zoom = Math.min(2.5, Math.max(1, Number(img.zoom) || 1));
      const opacity = Math.min(1, Math.max(0.2, Number(img.opacity) || 1));
      // Eine Wortmarke wird eingepasst, nicht beschnitten. Ohne das stand
      // „PUMA" quer ueber der Karte und war an beiden Seiten abgesaebelt.
      const fit = img.fit === "contain" ? "contain" : "cover";
      // Eingepasst braucht die Marke eine Flaeche unter sich, sonst schwebt
      // sie auf der Karte. box-sizing steht in der Vorlage auf border-box.
      const grund = /^(#[0-9a-f]{3,8}|rgb\([\d\s,]+\))$/i.test(String(img.bg || "")) ? img.bg : "var(--tint,#f7f9fc)";
      const flaeche = fit === "contain" ? `;background:${grund};padding:6mm` : "";
      // Gezoomt wird um den Fokuspunkt, nicht um die Mitte. So zeigt das
      // Dokument denselben Ausschnitt wie das Bildfenster.
      const pos = attr(img.pos || "50% 50%");
      return tag.replace(/ style="[^"]*"/, "").replace(/>$/, ` style="object-position:${pos};object-fit:${fit}${flaeche};transform:scale(${zoom});transform-origin:${pos};opacity:${opacity}">`);
    });
    html = wrapImageSlots(html, memo, editable);
    if (editable) {
      html = html.replace(/data-field="((?!benchmarks\.\d+\.image_hint)(?!potentials\.\d+\.image_hint)[a-z0-9_.]+)"/g, 'data-field="$1" contenteditable="true" spellcheck="false"');
    } else {
      // In der reinen Vorschau ist nichts einzufuegen. "Bild einfuegen" und das
      // Bildsymbol standen dort trotzdem mitten auf dem Titelbild.
      html = html.replace('class="as-stage as-stage--memo"', 'class="as-stage as-stage--memo is-readonly"');
    }
    return html;
  }

  /** Platzhaltername der Vorlage auf den data-field-Pfad der Werkbank. */
  function memoFieldPath(name) {
    const einfach = {
      title: "title", standfirst: "standfirst",
      market_title: "market_title", market_p1: "market_p1", market_lead2: "market_lead2",
      market_p2: "market_p2",
      benchmark_title: "benchmark_title",
      potentials_title: "potentials_title", potentials_lead: "potentials_lead",
      potentials_lead2: "potentials_lead2",
      cta: "cta", about_fit: "about_fit", about_fit2: "about_fit2", sources: "sources",
    };
    if (einfach[name]) return einfach[name];
    const kpi = /^kpi(\d+)_(value|label|source)$/.exec(name);
    if (kpi) return `kpis.${Number(kpi[1]) - 1}.${kpi[2]}`;
    const bm = /^bm(\d+)_(name|title|text|tag|hint)$/.exec(name);
    if (bm) return `benchmarks.${Number(bm[1]) - 1}.${bm[2] === "hint" ? "image_hint" : bm[2]}`;
    const pot = /^pot(\d+)_(label|title|finding|potential|hint)$/.exec(name);
    if (pot) return `potentials.${Number(pot[1]) - 1}.${pot[2] === "hint" ? "image_hint" : pot[2]}`;
    return Object.hasOwn(MEMO_DEFAULTS, name) ? name : "";
  }

  /* ── Bühnen einhängen und einpassen ── */

  function fsBtnHtml() {
    const open = overlay.classList.contains("as-fs-open");
    // Privates Visual im Entwurf: Vollbild per Klick aufs Bild, kein eigener Knopf.
    if (!open && !isMemo && state.step === "draft" && state.answers.profile === "private") return "";
    // Im Bearbeiten wird mit der Maus gezoomt (Strg/Cmd + Mausrad, Pinch), kein Vollbild.
    if (!open && state.step === "edit") return "";
    return `<button type="button" class="as-fs-btn" data-act="toggle-fs" aria-label="${open ? "Vollbild beenden" : "Vollbild"}"><i class="fa-solid fa-${open ? "compress" : "expand"}"></i></button>`;
  }

  function mountStages(editable) {
    const area = shell.querySelector("[data-stagearea]");
    if (!area) return;
    area.setAttribute("data-readonly", editable ? "false" : "true");
    if (isMemo) {
      if (!state.memo) return;
      if (state.prevIndex >= MEMO_SEITEN) state.prevIndex = 0;
      area.innerHTML = `<div class="as-frame"><div class="as-pagehost"><div class="as-scaler">${markiereMemoSeiten(memoHtml(state.memo, editable))}</div>${fsBtnHtml()}</div></div>${blaetterNavHtml()}`;
    } else {
      if (!state.slides.length) return;
      if (state.prevIndex >= state.slides.length) state.prevIndex = 0;
      area.innerHTML = state.slides.map((slide, index) => `
        <div class="as-frame${index === state.prevIndex ? "" : " is-off"}" data-uid="${attr(slide.uid)}">
          <div class="as-pagehost"><div class="as-scaler">${slideHtml(slide, editable)}</div>${fsBtnHtml()}</div>
        </div>`).join("")
        + blaetterNavHtml();
    }
    if (editable) {
      area.querySelectorAll("[data-field]").forEach((node) => {
        const pfad = String(node.getAttribute("data-field") || "");
        if (/\.image_hint$/.test(pfad)) return;
        if (isMemo && !node.textContent.trim()) node.setAttribute("data-ph", "Text eingeben");
        node.setAttribute("contenteditable", "true");
        node.setAttribute("spellcheck", "false");
      });
    } else {
      // In der Vorschau stoeren Bildknoepfe und Eingabefelder. Dort zaehlt nur
      // das Ergebnis; Bearbeiten ist der einzige schreibende Schritt.
      area.querySelectorAll("[data-as-chrome]").forEach((node) => node.remove());
      area.querySelectorAll("[contenteditable]").forEach((node) => {
        node.removeAttribute("contenteditable");
        node.removeAttribute("spellcheck");
      });
    }
    // Freie Aenderungen stehen vor jeder Messung: die Pruefung auf Ueberlauf
    // sieht das Dokument so, wie es herauskommt.
    wendeFreiAenderungenAn(area);
    if (isMemo) {
      area.querySelectorAll("[data-field]").forEach((node) => {
        const style = state.memo?.fieldStyles?.[node.dataset.field];
        if (style) Object.assign(node.style, style);
      });
      syncMemoLinks(area);
      // Eine lange Kennzahl passt erst nach der Schriftanpassung in ihren
      // Kasten. Bisher lief die nur beim Speichern, also sah der Nutzer bis
      // dahin eine Zahl, die in die Nachbarspalte ragte.
      passeUndPruefeMemo();
    }
    passeSlideTexteAn(area);
    fitStages();
    zeigeCiBadge(area);
    zeigePruefhinweise(area);
    if (editable && state.ciFrei) freiform.aktiviere(area);
    else freiform.deaktiviere();
    requestAnimationFrame(meldeUeberlauf);
  }

  function feldZeilenLimit(variant, pfad) {
    if (pfad === "title") return variant === "C" || variant === "D" ? 3 : 2;
    if (pfad === "subtitle") return variant === "B" || variant === "C" ? 3 : 2;
    if (pfad === "quote") return 4;
    if (pfad === "attribution" || pfad.endsWith(".value") || pfad === "stat_value") return 1;
    if (pfad === "myth" || pfad === "fact") return 3;
    if (pfad === "takeaway" || pfad === "stat_label") return 2;
    if (/^bullets\.\d+\./.test(pfad)) return 2;
    if (/^steps\.\d+\.title$/.test(pfad)) return 1;
    if (/^steps\.\d+\.text$/.test(pfad)) return 2;
    if (/^stats\.\d+\.label$/.test(pfad)) return 2;
    return 0;
  }

  /** Maximale Breite in SVG-Koordinaten. SVG-Text bricht nicht von selbst um;
   *  deshalb wird er innerhalb seines echten Kreises, Balkens oder Slots
   *  verkleinert statt benachbarte Beschriftungen zu überlagern. */
  function svgFeldBreite(variant, pfad) {
    if (variant === "S1") return pfad === "slot_center" ? 180 : 250;
    if (variant === "S2") return [150, 245, 355, 485][Number(/steps\.(\d+)/.exec(pfad)?.[1]) || 0];
    if (variant === "S3") {
      if (pfad === "slot_center") return 520;
      if (pfad === "slot_a" || pfad === "slot_b") return 480;
      return 150;
    }
    if (variant === "S4") return 128;
    if (variant === "T1") return pfad.endsWith(".value") ? 70 : 82;
    if (variant === "T2") return pfad.endsWith(".value") ? 130 : 145;
    if (variant === "T3") return pfad === "slot_center" ? 155 : 220;
    if (variant === "T4") return pfad.endsWith(".value") ? 100 : 260;
    if (variant === "T5") return 470;
    if (variant === "T6") {
      if (pfad.endsWith(".n")) return 120;
      if (pfad.endsWith(".title")) return 155;
      return 165;
    }
    return 0;
  }

  /** Ermittelt echte Textzeilen auch innerhalb der skalierten Vorschau.
   *  scrollHeight enthaelt bei grossen Schriften oft einige Pixel
   *  Glyphen-Ueberhang und machte zwei Zeilen dadurch faelschlich zu drei. */
  function textZeilenAnzahl(el) {
    if (!el || !String(el.textContent || "").trim()) return 0;
    const range = document.createRange();
    range.selectNodeContents(el);
    const tops = [];
    Array.from(range.getClientRects()).forEach((rect) => {
      if (!rect.width || !rect.height) return;
      if (!tops.some((top) => Math.abs(top - rect.top) < 1)) tops.push(rect.top);
    });
    return tops.length || 1;
  }

  /** Zahlen aus den sichtbaren SVG-Labels. Deutsche Dezimal- und
   * Tausenderschreibweise sowie Tsd./Mio./Mrd. werden vergleichbar. */
  function diagrammZahl(value) {
    const raw = String(value || "").replace(/\u00a0/g, " ");
    const hit = raw.match(/(?<!\d)[-+]?\s*(?:\d{1,3}(?:[.\s]\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?)(?!\d)/);
    if (!hit) return null;
    const number = Number(hit[0].replace(/\s/g, "").replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", "."));
    if (!Number.isFinite(number)) return null;
    const lower = raw.toLowerCase();
    const factor = /mrd\.?|milliard/.test(lower) ? 1e9 : /mio\.?|million/.test(lower) ? 1e6 : /tsd\.?|tausend/.test(lower) ? 1e3 : 1;
    return number * factor;
  }

  /** Die Diagramm-Geometrie folgt den gelieferten Werten. Die ursprünglichen
   * SVGs waren auf die Beispielzahlen gezeichnet; andere Werte hätten sonst
   * korrekte Labels auf falschen Balken, Säulen oder Donutsegmenten gezeigt. */
  function passeDatenDiagrammeAn(wurzel) {
    const set = (node, attrs) => {
      if (!node) return;
      Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(Math.round(Number(value) * 100) / 100)));
    };
    const valueNodes = (stage) => [...stage.querySelectorAll('svg text[data-field$=".value"]')];
    wurzel?.querySelectorAll?.('.as-stage--tpl[data-variant]').forEach((stage) => {
      const variant = stage.getAttribute('data-variant');
      const svg = stage.querySelector('svg');
      if (!svg || !['T1', 'T2', 'T3', 'T4'].includes(variant)) return;
      const valueTexts = valueNodes(stage);
      const values = valueTexts.map((node) => diagrammZahl(node.textContent));
      if (variant === 'T1') {
        const bars = [...svg.querySelectorAll('rect[fill="#206efb"]')];
        const bubbles = [...svg.querySelectorAll('rect[fill="#ffffff"]')];
        const labels = [...svg.querySelectorAll('text[data-field$=".label"]')];
        const active = values.map((value, index) => ({ value, index })).filter((item) => item.value !== null && item.value >= 0);
        if (active.length < 3) return;
        const max = Math.max(...active.map((item) => item.value), 1);
        const step = 784 / active.length;
        const width = Math.min(72, step * .5);
        active.forEach((item, order) => {
          const center = 92 + step * (order + .5);
          const height = Math.max(18, 394 * item.value / max);
          const y = 446 - height;
          const bar = bars[item.index], bubble = bubbles[item.index], valueText = valueTexts[item.index], label = labels[item.index];
          if (bar) { bar.style.display = ''; set(bar, { x: center - width / 2, y, width, height }); }
          if (bubble) { bubble.style.display = ''; set(bubble, { x: center - 40.3, y: y - 37.2 }); }
          if (valueText) { valueText.style.display = ''; set(valueText, { x: center, y: y - 12 }); }
          if (label) { label.style.display = ''; set(label, { x: center }); }
        });
        values.forEach((value, index) => {
          if (value !== null) return;
          [bars[index], bubbles[index], valueTexts[index], labels[index]].forEach((node) => { if (node) node.style.display = 'none'; });
        });
        const trend = svg.querySelector('line[stroke-dasharray]');
        if (trend) {
          const first = active[0], last = active[active.length - 1];
          set(trend, {
            x1: 92 + step * .5,
            y1: 446 - Math.max(18, 394 * first.value / max),
            x2: 92 + step * (active.length - .5),
            y2: 446 - Math.max(18, 394 * last.value / max),
          });
        }
      }
      if (variant === 'T2' && values.length >= 3 && values.slice(0, 3).every((value) => value !== null)) {
        const [start, _delta, end] = values;
        const bars = [...svg.querySelectorAll('rect')];
        const connectors = [...svg.querySelectorAll('line[stroke-dasharray]')];
        const max = Math.max(Math.abs(start), Math.abs(end), 1);
        const yFor = (value) => 440 - Math.max(0, value) / max * 374;
        const startY = yFor(start), endY = yFor(end);
        set(bars[0], { y: startY, height: 440 - startY });
        set(bars[1], { y: Math.min(startY, endY), height: Math.max(4, Math.abs(endY - startY)) });
        set(bars[2], { y: endY, height: 440 - endY });
        set(connectors[0], { y1: startY, y2: startY }); set(connectors[1], { y1: endY, y2: endY });
        set(valueTexts[0], { y: Math.max(20, startY - 12) });
        set(valueTexts[1], { y: Math.max(20, Math.min(startY, endY) - 12) });
        set(valueTexts[2], { y: Math.max(20, endY - 12) });
      }
      if (variant === 'T3' && values.length >= 3 && values.slice(0, 3).every((value) => value !== null && value >= 0)) {
        const total = values.slice(0, 3).reduce((sum, value) => sum + value, 0);
        if (total <= 0) return;
        const polar = (radius, angle) => ({ x: 300 + radius * Math.cos(angle), y: 260 + radius * Math.sin(angle) });
        let start = -Math.PI / 2;
        [...svg.querySelectorAll('path')].slice(0, 3).forEach((path, index) => {
          const end = start + (values[index] / total) * Math.PI * 2;
          const a = polar(190, start), b = polar(190, end), c = polar(112, end), d = polar(112, start);
          const large = end - start > Math.PI ? 1 : 0;
          path.setAttribute('d', `M${a.x},${a.y} A190,190 0 ${large} 1 ${b.x},${b.y} L${c.x},${c.y} A112,112 0 ${large} 0 ${d.x},${d.y} Z`);
          start = end;
        });
      }
      if (variant === 'T4') {
        const bars = [...svg.querySelectorAll('rect')];
        const labels = [...svg.querySelectorAll('text[data-field$=".label"]')];
        const active = values.map((value, index) => ({ value, index })).filter((item) => item.value !== null && item.value >= 0);
        if (active.length < 4) return;
        const max = Math.max(...active.map((item) => item.value), 1);
        const row = 462 / active.length;
        active.forEach((item, order) => {
          const y = 14 + row * order + (row - 42) / 2;
          const width = Math.max(8, 500 * item.value / max);
          const bar = bars[item.index], valueText = valueTexts[item.index], label = labels[item.index];
          if (bar) { bar.style.display = ''; set(bar, { y, width }); }
          if (valueText) { valueText.style.display = ''; set(valueText, { x: 330 + width + 14, y: y + 30 }); }
          if (label) { label.style.display = ''; set(label, { y: y + 30 }); }
        });
        values.forEach((value, index) => {
          if (value !== null) return;
          [bars[index], valueTexts[index], labels[index]].forEach((node) => { if (node) node.style.display = 'none'; });
        });
      }
    });
  }

  /** Hält normale Textfelder in ihrer vorgesehenen Zeilenzahl und passt
   *  Beschriftungen innerhalb der festen SVG-Slots an. */
  function passeSlideTexteAn(wurzel) {
    if (isMemo || !wurzel) return;
    passeDatenDiagrammeAn(wurzel);
    wurzel.querySelectorAll(".as-stage--tpl").forEach((stage) => {
      const kachel = stage.querySelector(".li");
      const variant = stage.getAttribute("data-variant") || "B";
      if (!kachel) return;
      kachel.querySelectorAll("[data-field]").forEach((el) => {
        if (el.closest("svg")) return;
        if (!String(el.textContent || "").trim()) return;
        const limit = feldZeilenLimit(variant, String(el.getAttribute("data-field") || ""));
        if (!limit) return;
        if (!el.dataset.asFont) {
          const gemessen = parseFloat(getComputedStyle(el).fontSize) || 0;
          if (!gemessen) return;
          el.dataset.asFont = String(gemessen);
        }
        const start = Number(el.dataset.asFont) || 0;
        if (!start) return;
        el.style.fontSize = `${start}px`;
        el.style.overflowWrap = "normal";
        let px = start;
        let schritte = 0;
        const passtNicht = () => {
          const zeilen = textZeilenAnzahl(el);
          return el.scrollWidth > el.clientWidth + 1 || (limit && zeilen > limit) || kachel.scrollHeight > 1352;
        };
        while (passtNicht() && px > start * 0.7 && schritte < 30) {
          px -= start * 0.02;
          el.style.fontSize = `${px}px`;
          schritte += 1;
        }
        el.style.overflowWrap = "";
      });
      kachel.querySelectorAll("svg text[data-field]").forEach((el) => {
        const pfad = String(el.getAttribute("data-field") || "");
        const breite = svgFeldBreite(variant, pfad);
        if (!breite || !String(el.textContent || "").trim() || typeof el.getComputedTextLength !== "function") return;
        if (!el.dataset.asFont) el.dataset.asFont = String(parseFloat(getComputedStyle(el).fontSize) || 0);
        const start = Number(el.dataset.asFont) || 0;
        if (!start) return;
        el.style.fontSize = `${start}px`;
        let px = start;
        let schritte = 0;
        while (el.getComputedTextLength() > breite && px > start * .55 && schritte < 36) {
          px -= start * .025;
          el.style.fontSize = `${px}px`;
          schritte += 1;
        }
      });
    });
  }

  /**
   * KPI-Wert in der Bubble halten: Schrift so weit runter, bis „328,8 Mio. €“
   * in einer Zeile bleibt. Läuft auf einer Messkopie in echter A4-Größe, nicht
   * auf der skalierten Vorschau.
   */
  /**
   * Gibt die Nummern der Kaesten zurueck, deren Zahl kleiner gesetzt werden
   * musste. Stilles Schrumpfen sieht im Export aus wie Absicht: drei Zahlen in
   * voller Groesse, eine daneben kleiner.
   */
  function passeMemoKpisAn(wurzel) {
    const geschrumpft = [];
    wurzel.querySelectorAll(".em-kpi .em-n").forEach((el, i) => {
      if (!String(el.textContent || "").trim()) return;
      el.style.fontSize = "";
      let px = parseFloat(getComputedStyle(el).fontSize) || 21;
      let schritte = 0;
      while (el.scrollWidth > el.clientWidth + 0.5 && px > 10 && schritte < 28) {
        px -= 0.5;
        el.style.fontSize = `${px}px`;
        schritte += 1;
      }
      if (schritte > 4) geschrumpft.push(i + 1);
    });
    return geschrumpft;
  }

  function memoSeiteHatUeberlauf(seite) {
    if (seite.scrollHeight > seite.clientHeight + 2 || seite.scrollWidth > seite.clientWidth + 2) return true;
    const pageBox = seite.getBoundingClientRect();
    for (const el of seite.querySelectorAll("[data-field]")) {
      if (!el.textContent.trim()) continue;
      const box = el.getBoundingClientRect();
      if (box.bottom > pageBox.bottom + 2 || box.right > pageBox.right + 2 || el.scrollWidth > el.clientWidth + 2) return true;
    }
    const footer = seite.querySelector(".em-footer");
    const cards = seite.querySelector(".em-pots");
    const cta = footer?.querySelector(".em-cta");
    if (cards && cta && cards.getBoundingClientRect().bottom > cta.getBoundingClientRect().top + 2) return true;
    return false;
  }

  function messMemoKopie() {
    const live = shell.querySelector("[data-stagearea] .as-stage--memo");
    if (!live) return null;
    const mess = live.cloneNode(true);
    mess.removeAttribute("data-uid");
    mess.setAttribute("data-memomess", "1");
    mess.querySelectorAll(".em-page.is-off").forEach((seite) => seite.classList.remove("is-off"));
    mess.querySelectorAll("[contenteditable]").forEach((node) => node.removeAttribute("contenteditable"));
    mess.style.cssText = "position:absolute;left:-99999px;top:0;width:210mm;height:auto;background:#fff;pointer-events:none;z-index:-1;";
    mess.querySelectorAll(".em-page").forEach((seite) => {
      seite.style.width = "210mm";
      seite.style.height = "297mm";
      seite.style.overflow = "hidden";
      seite.style.display = "flex";
    });
    document.body.appendChild(mess);
    return { live, mess };
  }

  /**
   * Gibt jedem eingepassten Logo dasselbe optische Gewicht. object-fit:
   * contain schneidet nichts ab, laesst aber eine Wortmarke 72 Prozent der
   * Kachelbreite fuellen und ein quadratisches Logo 28: drei Karten
   * nebeneinander sahen aus wie drei verschiedene Dokumente.
   *
   * Die Flaeche ist das Mass, nicht die Breite. Dazu zwei Deckel, damit ein
   * sehr breites oder sehr hohes Logo nicht an den Rand stoesst.
   */
  const LOGO_FLAECHE = 0.30;
  const LOGO_MAX_BREIT = 0.78;
  const LOGO_MAX_HOCH = 0.72;

  function passeMemoLogosAn(wurzel) {
    if (!wurzel) return;
    wurzel.querySelectorAll('img[data-imgkey]').forEach((el) => {
      if (el.style.objectFit !== "contain") return;
      const setzen = () => {
        const nw = el.naturalWidth;
        const nh = el.naturalHeight;
        const kachel = el.getBoundingClientRect();
        if (!nw || !nh || !kachel.width || !kachel.height) return;
        const skala = Math.sqrt((LOGO_FLAECHE * kachel.width * kachel.height) / (nw * nh));
        const breite = Math.min(nw * skala, kachel.width * LOGO_MAX_BREIT);
        const hoehe = Math.min(nh * skala, kachel.height * LOGO_MAX_HOCH);
        // Das Seitenverhaeltnis bleibt: der engere der beiden Deckel gewinnt.
        const fest = Math.min(breite / nw, hoehe / nh);
        el.style.paddingLeft = `${Math.max(0, (kachel.width - nw * fest) / 2)}px`;
        el.style.paddingRight = el.style.paddingLeft;
        el.style.paddingTop = `${Math.max(0, (kachel.height - nh * fest) / 2)}px`;
        el.style.paddingBottom = el.style.paddingTop;
      };
      if (el.complete && el.naturalWidth) setzen();
      else el.addEventListener("load", setzen, { once: true });
    });
  }

  /** Alle Seiten messen, auch die gerade nicht sichtbare. Schrift zurück ins Original. */
  function passeUndPruefeMemo() {
    const paket = messMemoKopie();
    if (!paket) return [];
    const { live, mess } = paket;
    passeMemoLogosAn(live);
    const geschrumpft = passeMemoKpisAn(mess);
    const liveKpis = live.querySelectorAll(".em-kpi .em-n");
    mess.querySelectorAll(".em-kpi .em-n").forEach((el, i) => {
      if (liveKpis[i]) liveKpis[i].style.fontSize = el.style.fontSize;
    });
    const treffer = [];
    mess.querySelectorAll(".em-page").forEach((seite, i) => {
      if (memoSeiteHatUeberlauf(seite)) treffer.push(i + 1);
    });
    mess.remove();
    treffer.kpis = geschrumpft;
    return treffer;
  }

  /**
   * Die Kachel ist 1080×1350. scrollWidth darüber heisst: Text oder Grafik
   * laufen aus dem Rahmen, wie beim Cucinelli-Titel. Vor dem Speichern ein Gate.
   * Memo: alle A4-Seiten, KPI-Umbruch und Karte auf dem Futter.
   */
  function kachelUeberlauf() {
    if (isMemo) return passeUndPruefeMemo();
    passeSlideTexteAn(shell.querySelector("[data-stagearea]"));
    const treffer = [];
    shell.querySelectorAll("[data-stagearea] .as-stage--tpl").forEach((stage, i) => {
      const kachel = stage.querySelector(".li");
      if (!kachel) return;
      const variant = stage.getAttribute("data-variant") || "B";
      const ausRahmen = kachel.scrollWidth > 1082 || kachel.scrollHeight > 1352;
      let ausFeld = false;
      const kachelBox = kachel.getBoundingClientRect();
      const fussBox = kachel.querySelector(".foot")?.getBoundingClientRect();
      kachel.querySelectorAll("[data-field]").forEach((el) => {
        if (!String(el.textContent || "").trim()) return;
        const pfad = String(el.getAttribute("data-field") || "");
        if (el.closest("svg")) {
          const breite = svgFeldBreite(variant, pfad);
          if (breite && typeof el.getComputedTextLength === "function" && el.getComputedTextLength() > breite + 1) ausFeld = true;
          return;
        }
        const box = el.getBoundingClientRect();
        const ausserhalb = box.left < kachelBox.left - 2 || box.right > kachelBox.right + 2
          || box.top < kachelBox.top - 2 || box.bottom > kachelBox.bottom + 2;
        const limit = feldZeilenLimit(variant, pfad);
        const zeilen = textZeilenAnzahl(el);
        const trifftFuss = Boolean(fussBox && !el.closest(".foot") && box.bottom > fussBox.top + 1 && box.top < fussBox.bottom - 1);
        if (ausserhalb || trifftFuss || el.scrollWidth > el.clientWidth + 4 || (limit && zeilen > limit)) ausFeld = true;
      });
      const logo = kachel.querySelector(".top .logo")?.getBoundingClientRect();
      const kicker = kachel.querySelector(".top .kick")?.getBoundingClientRect();
      const kopfKollidiert = Boolean(logo && kicker && logo.right > kicker.left && logo.bottom > kicker.top && logo.top < kicker.bottom);
      if (ausRahmen || ausFeld || kopfKollidiert) treffer.push(i + 1);
    });
    return treffer;
  }

  function meldeUeberlauf() {
    const treffer = kachelUeberlauf();
    if (!treffer.length) return;
    showSaveHint(isMemo
      ? `Seite ${treffer.join(", ")} läuft über den Rahmen. Text kürzen, bevor du speicherst.`
      : `Folie ${treffer.join(", ")} läuft über den Rahmen (1080 px). Text kürzen, bevor du speicherst.`);
  }

  function slideTools(slide, index) {
    const opts = VARIANTS_ALL.map(([value, label]) => `<option value="${attr(value)}"${slide.variant === value ? " selected" : ""}>${esc(label)}</option>`).join("");
    // Die Variante lässt sich immer wechseln, die Slide-Verwaltung nur im Carousel.
    const manage = isCarousel() ? `
      <button type="button" class="as-btn as-btn--icon" data-act="slide-up" title="Nach oben" aria-label="Nach oben"><i class="fa-solid fa-arrow-up"></i></button>
      <button type="button" class="as-btn as-btn--icon" data-act="slide-down" title="Nach unten" aria-label="Nach unten"><i class="fa-solid fa-arrow-down"></i></button>
      <button type="button" class="as-btn as-btn--icon" data-act="slide-copy" title="Duplizieren" aria-label="Duplizieren"><i class="fa-regular fa-copy"></i></button>
      <button type="button" class="as-btn as-btn--icon" data-act="slide-del" title="Löschen" aria-label="Löschen"><i class="fa-regular fa-trash-can"></i></button>
      <button type="button" class="as-btn as-btn--ghost" data-act="slide-add"><i class="fa-solid fa-plus"></i>Slide hinzufügen</button>` : "";
    return `<div class="as-slidetools" data-uid="${attr(slide.uid)}">
      <span class="as-num">Slide ${index + 1}</span>
      <select data-act="variant" aria-label="Variante">${opts}</select>
      ${manage}
    </div>`;
  }

  function isCarousel() {
    return !isMemo && (state.answers.asset_type === "carousel" || state.slides.length > 1);
  }

  // Die Bühne hat feste Maße; erst der Maßstab bringt sie in die Fläche.
  /** Innenmaß eines Hosts: clientWidth enthält Padding, das darf die Karte nicht füllen. */
  function hostInnenMass(el, minH = 40) {
    if (!el) return { breite: 1, hoehe: minH };
    const s = getComputedStyle(el);
    const padX = (parseFloat(s.paddingLeft) || 0) + (parseFloat(s.paddingRight) || 0);
    const padY = (parseFloat(s.paddingTop) || 0) + (parseFloat(s.paddingBottom) || 0);
    return {
      breite: Math.max(40, (el.clientWidth || 0) - padX),
      hoehe: Math.max(minH, (el.clientHeight || 0) - padY),
    };
  }

  /** Passt die grosse Vorschau in ihre Spalte ein. Gleiche Rechnung wie fitStages. */
  /**
   * Der Ausschnitt, den die Vorschau gerade zeigen soll. Steht im Fragebogen
   * ein Abschnitt des Memos offen, ist das dessen Bereich auf der Seite; sonst
   * die ganze Seite. Ohne den Zoom sucht man bei 12 pt Schrift in einer
   * Miniatur, wohin der eigene Text gelaufen ist.
   */
  /**
   * Der Ort im Dokument, den die gerade offene Frage betrifft. Die Vorschau
   * bleibt auf der ganzen Seite; hervorgehoben wird nur diese Stelle.
   *
   * Fuer die Abschnitte des Selbstschreibens ist es das Feld, in dem gerade
   * geschrieben wird, sonst der Abschnitt. Die uebrigen Fragen zeigen dorthin,
   * wo ihre Antwort im Dokument sichtbar wird.
   */
  const FRAGE_ZIEL = {
    company_named: { seite: 1, sel: "[data-field=\"title\"]" },
    company_mode: { seite: 1, sel: "[data-field=\"title\"]" },
    storyline: { seite: 1, sel: ".em-cover-mid" },
    benchmarks: { seite: 3, sel: ".em-cases" },
    images: { seite: 3, sel: ".em-cases" },
    cta: { seite: 4, sel: ".em-cta" },
  };

  function memoHervorhebung(stage) {
    if (!isMemo || state.step !== "form" || !stage) return null;
    // Wer in der Vorschau blaettert, verschiebt damit nicht seine Stelle im
    // Fragebogen. Steht eine andere Seite im Bild, bleibt die Markierung weg.
    const seite = state.fokusZiel?.seite || memoSeiteZurFrage();
    if (seite && state.prevIndex !== seite - 1) return null;
    const suche = (sel) => {
      const treffer = stage.querySelector(`.em-page:not(.is-off) ${sel}`);
      return treffer?.offsetWidth && treffer.offsetHeight ? treffer : null;
    };
    // Was gerade den Fokus hat, gewinnt: das Feld, der Bildplatz, die
    // Benchmark-Zeile. Erst danach das Ziel der ganzen Frage.
    if (state.fokusZiel?.sel) {
      const treffer = suche(state.fokusZiel.sel);
      if (treffer) return treffer;
    }
    const fragen = aktiveFragen();
    const offen = fragen[schrittIndex(fragen)];
    if (!offen) return null;
    const ziel = FRAGE_ZIEL[offen.key];
    return ziel ? suche(ziel.sel) : null;
  }

  /**
   * Die Vorschau auf die Stelle stellen, die zum angefassten Bedienelement
   * gehoert. Haengt an Fokus und Klick: ein Klick kommt auch dann an, wenn das
   * Fenster keinen Fokus hat, und "draufgegangen" heisst fuer einen Bildplatz
   * ohnehin klicken.
   */
  function zeigeStelleZu(el) {
    if (!isMemo || state.step !== "form") return;
    // Eine Auswahl beantwortet die Frage, sie zeigt auf kein einzelnes Feld.
    // Ohne das Zuruecksetzen blieb die Markierung am zuletzt angefassten Feld
    // haengen, auch wenn man eine Frage weiter etwas anderes gewaehlt hat.
    if (el.closest?.(".as-opt")) {
      if (state.fokusZiel) {
        state.fokusZiel = null;
        state.memoFokus = "";
        fitPreview();
      }
      return;
    }
    const ziel = fokusZielFuer(el);
    if (!ziel || ziel.key === state.fokusZiel?.key) return;
    state.fokusZiel = ziel;
    state.memoFokus = ziel.key;
    if (ziel.seite && state.prevIndex !== ziel.seite - 1) {
      state.prevIndex = ziel.seite - 1;
      const nav = shell.querySelector("[data-prevnav]");
      if (nav) nav.innerHTML = blaetterNavHtml();
    }
    fitPreview();
  }

  /**
   * Die Stelle im Dokument, die ein Bedienelement betrifft: ein Feld des
   * Selbstschreibens, ein Bildplatz oder eine Benchmark-Zeile. Ohne das sprang
   * die Vorschau beim Anklicken eines Bildplatzes nicht mit.
   */
  function fokusZielFuer(el) {
    const memofeld = el.closest?.("[data-memofeld]");
    if (memofeld) {
      const key = memofeld.getAttribute("data-memofeld") || "";
      const feld = memoFeld(key);
      const pfad = memoFieldPath(key);
      if (!feld || !pfad) return null;
      return { seite: feld.seite, sel: `[data-field="${CSS.escape(pfad)}"]`, key };
    }
    const slot = el.closest?.("[data-imgkey]");
    const bildkey = slot?.getAttribute("data-imgkey") || "";
    const gruppe = MEMO_BILDGRUPPEN[memoBildgruppe(bildkey)];
    if (gruppe) {
      return { seite: gruppe.seite, sel: `[data-imgkey="${CSS.escape(bildkey)}"]`, key: bildkey };
    }
    const bench = el.closest?.("[data-bench]");
    // Ohne diese Schranke lief jeder Klick hier hinein: Number("") ist 0, und
    // damit sprang die Vorschau bei jeder Antwort auf die erste Benchmark.
    if (!bench) return null;
    const nr = Number(String(bench.getAttribute("data-bench") || "").split("-")[0]);
    if (Number.isInteger(nr) && nr >= 0 && nr <= 2) {
      return { seite: 3, sel: `.em-case:nth-of-type(${nr + 1})`, key: `bench-${nr}` };
    }
    return null;
  }

  /** Die Seite, auf der die offene Frage sichtbar wird. */
  function memoSeiteZurFrage() {
    const fragen = aktiveFragen();
    const offen = fragen[schrittIndex(fragen)];
    if (!offen) return null;
    return FRAGE_ZIEL[offen.key]?.seite || null;
  }

  /**
   * Lage eines Elements in der Buehne, in Layoutpixeln. Ueber die
   * getBoundingClientRect zu gehen war falsch: Buehne und Skalierungsrahmen
   * tragen beide ein transform, das Ergebnis war um den Faktor daneben und der
   * Rahmen lag im Bild statt an der Stelle.
   */
  function versatzInBuehne(el, buehne) {
    let x = 0;
    let y = 0;
    let n = el;
    while (n && n !== buehne) {
      x += n.offsetLeft;
      y += n.offsetTop;
      n = n.offsetParent;
    }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }

  /**
   * Der Rahmen um den Abschnitt, an dem gerade geschrieben wird. Er liegt in
   * der skalierten Buehne, deshalb wird jede Staerke durch den Faktor geteilt:
   * sonst waere die Linie bei starkem Zoom fingerdick.
   */
  function setzeZoomRing(stage, x, y, w, h, faktor) {
    let ring = stage.querySelector("[data-zoomring]");
    if (!ring) {
      ring = document.createElement("div");
      ring.setAttribute("data-zoomring", "");
      ring.setAttribute("data-as-chrome", "");
      ring.className = "as-zoomring";
      stage.appendChild(ring);
    }
    const luft = 10;
    ring.style.left = `${Math.round(x - luft)}px`;
    ring.style.top = `${Math.round(y - luft)}px`;
    ring.style.width = `${Math.round(w + luft * 2)}px`;
    ring.style.height = `${Math.round(h + luft * 2)}px`;
    ring.style.borderWidth = `${(3 / faktor).toFixed(2)}px`;
    ring.style.borderRadius = `${(14 / faktor).toFixed(1)}px`;
  }

  function entferneZoomRing(wurzel) {
    wurzel?.querySelectorAll("[data-zoomring]").forEach((ring) => ring.remove());
  }

  function fitPreview() {
    const box = shell.querySelector("[data-livepreview]");
    const host = box?.closest(".as-prev-host");
    const inner = box?.querySelector(".as-prev-scale");
    const stage = inner?.querySelector(".as-stage");
    if (!box) return;
    const flaeche = host || box;
    const { breite, hoehe } = hostInnenMass(flaeche, 240);
    // Ohne Buehne steht dort der Platzhalter. Er bekommt trotzdem das Mass der
    // Vorlage: sonst schrumpft die LinkedIn-Vorschau auf Inhaltsgroesse,
    // waehrend die Memo-Vorschau die Spalte fuellt.
    if (!inner || !stage) {
      const leerW = isMemo ? MEMO_SEITE_PX.w : 1080;
      const leerH = isMemo ? MEMO_SEITE_PX.h : 1350;
      const leerFaktor = Math.min(breite / leerW, hoehe / leerH);
      box.style.width = `${Math.round(leerW * leerFaktor)}px`;
      box.style.height = `${Math.round(leerH * leerFaktor)}px`;
      return;
    }
    zeigeAktiveMemoSeite(box);
    passeSlideTexteAn(box);
    legeMemoSeiteMass(stage);
    inner.style.transformOrigin = "";
    const w = stage.offsetWidth || (isMemo ? MEMO_SEITE_PX.w : 1080);
    const h = stage.offsetHeight || (isMemo ? MEMO_SEITE_PX.h : 1350);
    const faktor = Math.min(breite / w, hoehe / h);
    box.style.width = `${Math.round(w * faktor)}px`;
    box.style.height = `${Math.round(h * faktor)}px`;
    inner.style.transform = `scale(${faktor})`;
    inner.style.width = `${w}px`;
    inner.style.height = `${h}px`;
    // Eine Skalierung veraendert das Bild, nicht den Platz. Ohne diese
    // Ausgleichsraender rechnet die Zentrierung mit 1080px Breite, und die
    // Kachel schiebt sich rechts aus ihrem Kasten.
    inner.style.marginRight = `${-Math.round(w * (1 - faktor))}px`;
    inner.style.marginBottom = `${-Math.round(h * (1 - faktor))}px`;
    const ziel = memoHervorhebung(stage);
    if (ziel) {
      const { x, y, w: zw, h: zh } = versatzInBuehne(ziel, stage);
      if (zw && zh) setzeZoomRing(stage, x, y, zw, zh, faktor);
      else entferneZoomRing(stage);
    } else {
      entferneZoomRing(stage);
    }
  }

  function fitStages() {
    const area = shell.querySelector("[data-stagearea]");
    if (!area) return;
    zeigeAktiveFolie();
    const { breite: availW, hoehe: availH } = hostInnenMass(area, 0);
    const safeW = Math.max(240, availW);
    area.querySelectorAll(".as-scaler").forEach((scaler) => {
      const stage = scaler.querySelector(".as-stage");
      if (!stage) return;
      legeMemoSeiteMass(stage);
      const w = stage.offsetWidth || (isMemo ? MEMO_SEITE_PX.w : 1080);
      const h = stage.offsetHeight || (isMemo ? MEMO_SEITE_PX.h : 1350);
      const zoom = Math.max(.5, Number(state.viewZoom) || 1);
      // Ohne brauchbares Hoehenmass wurde nur nach Breite skaliert: eine
      // 1350 px hohe Folie lief dann unten aus ihrem Kasten heraus.
      const gemessen = availH > 80 ? availH : Math.round(area.getBoundingClientRect().height);
      const nutzbar = gemessen > 80 ? gemessen : Math.round(window.innerHeight * 0.62);
      const base = Math.min(1, safeW / w, nutzbar / h);
      const scale = base * zoom;
      scaler.style.width = `${Math.round(w * scale)}px`;
      scaler.style.height = `${Math.round(h * scale)}px`;
      stage.style.transform = `scale(${scale})`;
      stage.style.setProperty("--as-inv", String(1 / scale));
    });
    area.classList.toggle("is-zoom", (Number(state.viewZoom) || 1) > 1.01);
    if (freiform.aktiv()) freiform.zeichne();
  }

  /* ── Bearbeiteten Zustand aus dem DOM zurücklesen ── */

  function harvest() {
    const area = shell.querySelector("[data-stagearea]");
    if (!area) return;
    area.querySelectorAll("[data-stage]").forEach((stage) => {
      const model = modelByUid(stage.getAttribute("data-uid"));
      if (!model) return;
      stage.querySelectorAll("[data-field]").forEach((node) => {
        model.html[node.getAttribute("data-field")] = sanitizeFragment(node.innerHTML);
        if (isMemo) model.fieldStyles[node.getAttribute("data-field")] = memoTextStyle(node);
      });
      // Nur wenn die Variante gerade einen Bildplatz zeigt, darf das Bild aus
      // dem DOM gelesen werden. Sonst löscht ein Variantenwechsel das Motiv.
      stage.querySelectorAll("[data-imgslot]").forEach((slot) => {
        const key = slot.getAttribute("data-imgkey") || "image";
        const vorher = imageAt(model, key);
        // Ein Hintergrundmotiv steht als CSS am Kasten, nicht als <img>. Der
        // alte Zweig las dort null und loeschte das Bild bei jedem
        // Schrittwechsel; Transparenz, Groesse und Overlay gingen mit.
        if (slot.classList.contains("as-picslot--bg")) return;
        const img = slot.querySelector("img");
        setImageAt(model, key, img
          ? { ...vorher, src: img.getAttribute("src") || "", pos: img.style.objectPosition || "50% 50%" }
          : { ...vorher, src: "" });
      });
    });
    const post = shell.querySelector("[data-post]");
    if (post) state.postText = post.value;
  }

  function modelByUid(id) {
    if (isMemo) return state.memo && state.memo.uid === id ? state.memo : null;
    return state.slides.find((slide) => slide.uid === id) || null;
  }

  function memoTextStyle(node) {
    const out = {};
    if (/^\d+(\.\d+)?px$/.test(node.style.fontSize)) out.fontSize = node.style.fontSize;
    if (["left", "center", "right"].includes(node.style.textAlign)) out.textAlign = node.style.textAlign;
    return out;
  }

  function restoreMemoEdits(savedHtml) {
    if (!state.memo || !savedHtml) return;
    const saved = new DOMParser().parseFromString(String(savedHtml), "text/html");
    const template = new DOMParser().parseFromString(MEMO_TEMPLATE, "text/html");
    const fields = new Set([...template.querySelectorAll("[data-field]")].map((el) => el.dataset.field));
    const slots = new Set([...template.querySelectorAll("[data-imgsrc]")].map((el) => el.dataset.imgkey));
    saved.querySelectorAll(".as-stage--memo [data-field]").forEach((node) => {
      if (!fields.has(node.dataset.field)) return;
      state.memo.html[node.dataset.field] = sanitizeFragment(node.innerHTML);
      state.memo.fieldStyles[node.dataset.field] = memoTextStyle(node);
    });
    saved.querySelectorAll(".as-stage--memo [data-imgsrc]").forEach((node) => {
      if (!slots.has(node.dataset.imgkey)) return;
      const src = node.getAttribute("src") || "";
      if (src && !/^(data:image\/(?:png|jpeg|webp|gif|svg\+xml)[;,]|https?:\/\/)/i.test(src)) return;
      setImageAt(state.memo, node.dataset.imgkey, { src, pos: node.style.objectPosition || "50% 50%",
        zoom: Number(/scale\(([\d.]+)\)/.exec(node.style.transform)?.[1]) || 1,
        opacity: Number(node.style.opacity) || 1,
        ...(node.style.objectFit === "contain" ? { fit: "contain" } : {}) });
    });
    // Freie Aenderungen: die Liste steht an der Buehne, ersetzte Bilder im
    // Dokument selbst. Eine kaputte Liste laesst das Memo CI-konform.
    const buehne = saved.querySelector(".as-stage--memo[data-as-frei]");
    if (buehne) {
      try {
        const daten = JSON.parse(buehne.getAttribute("data-as-frei") || "{}");
        const liste = bereinigeAenderungen(daten?.el);
        for (const [pfad, a] of Object.entries(liste)) {
          if (a.bild !== true) continue;
          const bild = bildAus(elementAmPfad(buehne, pfad));
          if (/^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,/i.test(bild)) a.bild = bild;
          else delete a.bild;
        }
        state.memo.frei = liste;
        state.ciFrei = Boolean(daten?.an) || Object.keys(liste).length > 0;
      } catch (_) { /* ohne gueltige Liste keine freien Aenderungen */ }
    }
  }

  function syncMemoLinks(root) {
    if (!root) return;
    const value = (field) => root.querySelector(`[data-field="${field}"]`)?.textContent.trim() || "";
    const email = value("contact_email");
    const cta = root.querySelector(".em-cta a");
    if (cta) {
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) cta.setAttribute("href", `mailto:${email}?subject=${encodeURIComponent(value("document_label"))}`);
      else cta.removeAttribute("href");
    }
    for (const [key, prefix] of [["email", "mailto:"], ["phone", "tel:"], ["web", "https://"], ["linkedin", "https://"]]) {
      const node = root.querySelector(`[data-field="contact_${key}"]`);
      if (!node || node.isContentEditable) continue;
      const text = node.textContent.trim();
      const target = prefix === "https://" ? text.replace(/^https?:\/\//, "") : text;
      if (!target || (prefix === "https://" && !/^[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s]*)?$/i.test(target))) continue;
      const a = document.createElement("a"); a.textContent = text; a.href = prefix + target;
      node.replaceChildren(a);
    }
  }

  /* ── Inspektor ── */

  function inspectorHtml() {
    const seg = (act, value, label, active) =>
      `<button type="button" class="as-seg" data-act="${attr(act)}" data-value="${attr(value)}" aria-pressed="${active ? "true" : "false"}">${esc(label)}</button>`;
    const post = isMemo ? "" : `
      <div class="as-group">
        <span>Caption</span>
        <span style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="as-btn as-btn--primary" data-act="ki-editor" data-ziel="caption"><i class="fa-solid fa-wand-magic-sparkles"></i>Mit KI bearbeiten</button>
          <button type="button" class="as-btn" data-act="ki-editor" data-ziel="caption" data-manuell="1"><i class="fa-solid fa-pen"></i>Manuell bearbeiten</button>
          <button type="button" class="as-btn" data-act="copy-post"><i class="fa-regular fa-copy"></i>Kopieren</button>
        </span>
      </div>`;
    return `<aside class="as-inspector">
      ${post}
      ${kiStatusHtml()}
      <div class="as-group">
        <span>Ausgabe</span>
        <button type="button" class="as-btn" data-act="download"><i class="fa-solid fa-download"></i>HTML herunterladen</button>
        <button type="button" class="as-btn" data-act="print"><i class="fa-solid fa-print"></i>Drucken / PDF</button>
        <button type="button" class="as-btn as-btn--primary" data-act="save"><i class="fa-regular fa-floppy-disk"></i>Entwurf speichern</button>
        ${state.assetId ? `<button type="button" class="as-btn${state.owned ? " as-btn--owned" : ""}" data-act="own">
          <i class="fa-solid fa-${state.owned ? "user-check" : "user-plus"}"></i>${state.owned ? "Übernommen - freigeben" : "Ownerschaft übernehmen"}
        </button>` : ""}
        ${isMemo && state.assetId ? `<button type="button" class="as-btn${state.memoSend ? " as-btn--owned" : ""}" data-act="send">
          <i class="fa-solid fa-${state.memoSend ? "circle-check" : "paper-plane"}"></i>${state.memoSend ? esc(versandText(state.memoSend)) : "Als abgeschickt markieren"}
        </button>` : ""}
        <p class="as-savehint" data-savehint></p>
      </div>
    </aside>`;
  }

  /* ── Formatierungsleiste: Ribbon für Maß, Floating für Zeichen ── */

  let fmtBar = null;
  let lastField = null;
  let lastFmtPos = { left: 0, top: 0 };

  function bindFmtHost(host) {
    host.addEventListener("mousedown", (event) => {
      if (event.target.closest("select")) return;
      event.preventDefault();
    });
    host.addEventListener("click", onFormat);
    host.addEventListener("change", onFormatChange);
  }

  function mountFormatBar() {
    const ribbon = shell.querySelector("[data-ribbon]");
    if (ribbon) {
      ribbon.innerHTML = `
      <select data-fmt="fontsize" aria-label="Schriftgröße">
        <option value="">Größe</option>
        <option value="12">12</option>
        <option value="14">14</option>
        <option value="16">16</option>
        <option value="18">18</option>
        <option value="22">22</option>
        <option value="28">28</option>
        <option value="36">36</option>
      </select>
      <button type="button" data-fmt="smaller" title="Kleiner" aria-label="Kleiner"><i class="fa-solid fa-minus"></i></button>
      <button type="button" data-fmt="larger" title="Größer" aria-label="Größer"><i class="fa-solid fa-plus"></i></button>
      <hr>
      <button type="button" data-fmt="left" title="Linksbündig" aria-label="Linksbündig"><i class="fa-solid fa-align-left"></i></button>
      <button type="button" data-fmt="center" title="Zentriert" aria-label="Zentriert"><i class="fa-solid fa-align-center"></i></button>
      <button type="button" data-fmt="right" title="Rechtsbündig" aria-label="Rechtsbündig"><i class="fa-solid fa-align-right"></i></button>
      <hr>
      <button type="button" data-fmt="color" data-color="#0f172a" title="Ink" aria-label="Ink"><span class="as-swatch" style="background:#0f172a"></span></button>
      <button type="button" data-fmt="color" data-color="#206efb" title="Brand" aria-label="Brand"><span class="as-swatch" style="background:#206efb"></span></button>
      <button type="button" data-fmt="color" data-color="#475569" title="Muted" aria-label="Muted"><span class="as-swatch" style="background:#475569"></span></button>
      <button type="button" data-fmt="color" data-color="#ffffff" title="Weiß" aria-label="Weiß"><span class="as-swatch" style="background:#ffffff"></span></button>
      <hr>
      <button type="button" data-fmt="list" title="Aufzählung" aria-label="Aufzählung"><i class="fa-solid fa-list-ul"></i></button>
      <hr>
      <button type="button" data-fmt="undo" title="Rückgängig" aria-label="Rückgängig"><i class="fa-solid fa-rotate-left"></i></button>
      <button type="button" data-fmt="redo" title="Wiederholen" aria-label="Wiederholen"><i class="fa-solid fa-rotate-right"></i></button>
      <hr>
      <span class="as-ribbon-frei" data-ribbon-frei role="group" aria-label="Anordnen"></span>`;
      ribbon.setAttribute("data-open", "1");
      bindFmtHost(ribbon);
      aktualisiereRibbonFrei();
      kiBildSperre(ribbon);
    }
    if (!fmtBar) {
      fmtBar = document.createElement("div");
      fmtBar.className = "as-fmt";
      fmtBar.innerHTML = `
      <button type="button" data-fmt="bold" title="Fett" aria-label="Fett"><i class="fa-solid fa-bold"></i></button>
      <button type="button" data-fmt="italic" title="Kursiv" aria-label="Kursiv"><i class="fa-solid fa-italic"></i></button>
      <button type="button" data-fmt="underline" title="Unterstrichen" aria-label="Unterstrichen"><i class="fa-solid fa-underline"></i></button>`;
      overlay.appendChild(fmtBar);
      bindFmtHost(fmtBar);
    }
  }

  function editableOf(node) {
    const el = node && node.nodeType === 1 ? node : node?.parentElement;
    return el ? el.closest("[data-field]") : null;
  }

  function currentField() {
    const sel = document.getSelection();
    if (sel && sel.rangeCount > 0) {
      const field = editableOf(sel.anchorNode);
      if (field) return field;
    }
    return lastField && lastField.isConnected ? lastField : null;
  }

  /** Ein voll KI-generiertes Visual wird nur ueber die KI bearbeitet. */
  function nurKiBild() {
    return !isMemo && state.slides.length > 0
      && state.slides.every((slide) => String(slide?.ki_layout || "").includes("data-ki-bild"));
  }

  function kiBildSperre(ribbon) {
    const gesperrt = nurKiBild();
    ribbon.classList.toggle("is-ki-gesperrt", gesperrt);
    ribbon.querySelectorAll("button, select").forEach((el) => {
      if (gesperrt) el.setAttribute("tabindex", "-1"); else el.removeAttribute("tabindex");
    });
    ribbon.querySelector("[data-ki-hinweis]")?.remove();
    if (!gesperrt) return;
    const info = document.createElement("span");
    info.className = "as-ribbon-info";
    info.setAttribute("data-ki-hinweis", "");
    info.setAttribute("tabindex", "0");
    info.setAttribute("aria-label", "Hinweis zur Bildbearbeitung");
    info.innerHTML = `<i class="fa-solid fa-circle-info"></i><span class="as-ribbon-tip" role="tooltip">Manuelle Bildbearbeitung ist für KI-generierte Visuals nicht vorgesehen. Nutze „Mit KI bearbeiten“.</span>`;
    const leuchten = (an) => shell.querySelectorAll('[data-act="ki-editor"][data-ziel="bild"]')
      .forEach((knopf) => knopf.classList.toggle("is-hinweis", an));
    info.addEventListener("mouseenter", () => leuchten(true));
    info.addEventListener("mouseleave", () => leuchten(false));
    info.addEventListener("focus", () => leuchten(true));
    info.addEventListener("blur", () => leuchten(false));
    ribbon.appendChild(info);
  }

  function updateFormatBar() {
    if (!fmtBar) return;
    if (state.step !== "edit" || !cropOverlay.hidden || !ownOverlay.hidden || !sendOverlay.hidden) {
      fmtBar.setAttribute("data-open", "0");
      return;
    }
    const field = currentField();
    if (!field || field.getAttribute("contenteditable") !== "true") {
      fmtBar.setAttribute("data-open", "0");
      return;
    }
    fmtBar.setAttribute("data-open", "1");
    const box = overlay.getBoundingClientRect();
    const rect = field.getBoundingClientRect();
    const barW = fmtBar.offsetWidth || 120;
    const barH = fmtBar.offsetHeight || 40;
    let left = rect.left - box.left + (rect.width - barW) / 2;
    let top = rect.top - box.top - barH - 8;
    if (top < 8) top = rect.bottom - box.top + 8;
    left = Math.max(8, Math.min(left, box.width - barW - 8));
    if (Math.abs(left - lastFmtPos.left) < 4 && Math.abs(top - lastFmtPos.top) < 4) return;
    lastFmtPos = { left, top };
    fmtBar.style.left = `${Math.round(left)}px`;
    fmtBar.style.top = `${Math.round(top)}px`;
  }

  function onFormat(event) {
    const frei = event.target.closest("[data-frei-akt]");
    if (frei) {
      event.preventDefault();
      if (!frei.disabled) ribbonFrei(frei);
      return;
    }
    const btn = event.target.closest("[data-fmt]");
    if (!btn || btn.tagName === "SELECT") return;
    event.preventDefault();
    const cmd = btn.getAttribute("data-fmt");
    // Ohne Schreibmarke im Text gilt Rueckgaengig den freien Aenderungen.
    if ((cmd === "undo" || cmd === "redo") && !document.activeElement?.isContentEditable
      && (cmd === "undo" ? freiVerlauf.length : freiZukunft.length)) {
      if (cmd === "undo") freiRueckgaengig();
      else freiWiederholen();
      return;
    }
    const target = currentField();
    if (!target) return;
    try { document.execCommand("styleWithCSS", false, true); } catch (_) { /* alte Browser kennen den Schalter nicht */ }
    if (cmd === "bold" || cmd === "italic" || cmd === "underline") document.execCommand(cmd);
    else if (cmd === "list") document.execCommand("insertUnorderedList");
    else if (cmd === "undo" || cmd === "redo") document.execCommand(cmd);
    else if (cmd === "color") document.execCommand("foreColor", false, btn.getAttribute("data-color"));
    else if (cmd === "left" || cmd === "center" || cmd === "right") target.style.textAlign = cmd;
    else if (cmd === "larger" || cmd === "smaller") {
      const size = Number.parseFloat(window.getComputedStyle(target).fontSize) || 16;
      const next = cmd === "larger" ? size * 1.08 : size / 1.08;
      target.style.fontSize = `${Math.round(Math.min(240, Math.max(8, next)) * 10) / 10}px`;
    }
  }

  function onFormatChange(event) {
    const sel = event.target.closest("select[data-fmt='fontsize']");
    if (!sel) return;
    const target = currentField();
    const px = Number(sel.value);
    if (!target || !px) return;
    target.style.fontSize = `${px}px`;
    sel.value = "";
  }

  function updateFullscreenControls() {
    fsControls.querySelector("[data-fs-zoom]").textContent = `${Math.round(state.viewZoom * 100)} %`;
    const hidden = overlay.classList.contains("as-fs-tools-hidden");
    const button = fsControls.querySelector('[data-act="toggle-fs-tools"]');
    button.setAttribute("aria-pressed", String(hidden));
    button.setAttribute("aria-label", hidden ? "Bearbeitungsleisten einblenden" : "Bearbeitungsleisten ausblenden");
    button.querySelector("i").className = `fa-solid fa-${hidden ? "eye" : "eye-slash"}`;
  }

  function setViewZoom(value) {
    state.viewZoom = Math.round(Math.min(4, Math.max(.5, value)) * 100) / 100;
    updateFullscreenControls();
    fitStages();
  }

  function leaveFullscreen() {
    if (!overlay.classList.contains("as-fs-open")) return;
    overlay.classList.remove("as-fs-open", "as-fs-tools-hidden");
    document.body.classList.remove("as-asset-fullscreen");
    fsControls.classList.remove("is-collapsed");
    fsControls.querySelector('[data-act="toggle-fs-controls"]').setAttribute("aria-expanded", "true");
    fsControls.querySelector('[data-act="toggle-fs-controls"]').setAttribute("aria-label", "Vollbildsteuerung einklappen");
    if (inHost && mount.isConnected) { mount.appendChild(overlay); overlay.classList.add("as-in-host"); }
    if (fsBodyOverflow !== undefined) { document.body.style.overflow = fsBodyOverflow; fsBodyOverflow = undefined; }
    state.viewZoom = 1;
    fitPreview(); fitStages();
  }

  function toggleFullscreen() {
    if (overlay.classList.contains("as-fs-open")) {
      leaveFullscreen();
      if (document.fullscreenElement === overlay) void document.exitFullscreen().catch(() => {});
      return;
    }
    fsBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("as-asset-fullscreen");
    // Move beyond the article modal's clipping and transformed ancestors.
    document.body.appendChild(overlay);
    overlay.classList.remove("as-in-host");
    overlay.classList.add("as-fs-open");
    updateFullscreenControls();
    fitPreview(); fitStages();
    // Embedded hosts can deny the native API; viewport fullscreen remains usable.
    if (document.fullscreenEnabled && overlay.requestFullscreen) void overlay.requestFullscreen().catch(() => {});
    requestAnimationFrame(() => { fitPreview(); fitStages(); });
  }

  /* ── Bilder ── */

  const cropState = {
    uid: "", key: "", img: null, panX: 0.5, panY: 0.5, zoom: 1, mode: "center",
    dragging: false, lastX: 0, lastY: 0,
    // Einpassung, Deckkraft und Overlay des Bildes; neu heisst: frisch hochgeladen.
    fit: "cover", opacity: 1, overlay: 1, neu: false, geaendert: false, vorher: null,
  };

  function cropDropEl() { return cropOverlay.querySelector("[data-crop-drop]"); }
  function cropEditorEl() { return cropOverlay.querySelector("[data-crop-editor]"); }
  function cropOkEl() { return cropOverlay.querySelector("[data-crop-ok]"); }

  function cropTitel(key) {
    const name = bildName(key);
    if (name === "image") return "Folienbild";
    if (/_portrait$/.test(String(key || ""))) return "Porträt";
    return name;
  }

  function setCropHint(key) {
    const spec = cropSpecFor(key);
    const titel = cropOverlay.querySelector("[data-crop-title]");
    if (titel) titel.textContent = cropTitel(key);
    const hint = cropOverlay.querySelector("[data-crop-hint]");
    if (!hint) return spec;
    hint.textContent = isMemo && spec.mm
      ? `${String(spec.mm.w).replace(".", ",")} × ${String(spec.mm.h).replace(".", ",")} mm`
      : `${spec.w} × ${spec.h} Pixel`;
    return spec;
  }

  function setCropModeButtons(mode) {
    cropOverlay.querySelectorAll("[data-crop-mode]").forEach((btn) => {
      const name = btn.getAttribute("data-crop-mode");
      btn.classList.toggle("is-on", name === "contain" ? cropState.fit === "contain" : name === mode && cropState.fit !== "contain");
    });
    const einpassen = cropOverlay.querySelector("[data-crop-einpassen]");
    if (einpassen) einpassen.hidden = !isMemo || cropState.uid === "form";
    cropOverlay.querySelector("[data-crop-frame]")?.classList.toggle("is-contain", cropState.fit === "contain");
    const zoom = cropOverlay.querySelector("[data-crop-zoom]");
    if (zoom) zoom.disabled = cropState.fit === "contain";
  }

  function zeigeCropWerte() {
    const setze = (name, wert) => {
      const out = cropOverlay.querySelector(`[data-crop-wert="${name}"]`);
      if (out) out.textContent = `${Math.round(wert * 100)} %`;
    };
    const zoom = cropOverlay.querySelector("[data-crop-zoom]");
    if (zoom) zoom.value = String(Math.round(cropState.zoom * 100));
    const deckung = cropOverlay.querySelector("[data-crop-deckung]");
    if (deckung) deckung.value = String(Math.round(cropState.opacity * 100));
    const overlayRegler = cropOverlay.querySelector("[data-crop-overlay]");
    if (overlayRegler) overlayRegler.value = String(Math.round(cropState.overlay * 100));
    setze("zoom", cropState.zoom);
    setze("deckung", cropState.opacity);
    setze("overlay", cropState.overlay);
  }

  function applyCropMode(mode) {
    const name = String(mode || "center");
    cropState.geaendert = true;
    if (name === "contain") {
      cropState.fit = "contain";
      cropState.zoom = 1;
      cropState.panX = 0.5;
      cropState.panY = 0.5;
      setCropModeButtons(cropState.mode);
      zeigeCropWerte();
      layoutCropPreview();
      return;
    }
    cropState.fit = "cover";
    cropState.mode = name;
    setCropModeButtons(name);
    if (!cropState.img) return;
    const spec = cropSpecFor(cropState.key);
    if (name === "top") {
      cropState.panX = 0.5;
      cropState.panY = 0;
    } else if (name === "bottom") {
      cropState.panX = 0.5;
      cropState.panY = 1;
    } else if (name === "smart") {
      const pan = smartCropPan(cropState.img, spec.w, spec.h);
      cropState.panX = pan.panX;
      cropState.panY = pan.panY;
    } else {
      cropState.panX = 0.5;
      cropState.panY = 0.5;
    }
    if (name === "fill") cropState.zoom = 1;
    zeigeCropWerte();
    layoutCropPreview();
  }

  function showCropEditor(on) {
    const drop = cropDropEl();
    const editor = cropEditorEl();
    const ok = cropOkEl();
    if (drop) drop.hidden = Boolean(on);
    if (editor) editor.hidden = !on;
    if (ok) ok.disabled = !on;
    const vorhanden = Boolean(cropState.vorher?.src) && cropState.uid !== "form";
    const neu = cropOverlay.querySelector("[data-crop-neu]");
    if (neu) neu.hidden = !on;
    const weg = cropOverlay.querySelector("[data-crop-weg]");
    if (weg) weg.hidden = !vorhanden;
    const overlayZeile = cropOverlay.querySelector("[data-crop-overlayzeile]");
    if (overlayZeile) overlayZeile.hidden = isMemo || cropState.uid === "form" || cropState.key !== "image";
  }

  /** "37% 60%" in Anteile; alles andere gilt als Mitte. */
  function posAnteile(pos) {
    const [x, y] = String(pos || "").split(/\s+/).map((teil) => Number.parseFloat(teil));
    const anteil = (wert) => (Number.isFinite(wert) ? Math.min(1, Math.max(0, wert / 100)) : 0.5);
    return { panX: anteil(x), panY: anteil(y) };
  }

  /** Rahmen im Format des Platzes; ein Hochformat wird schmaler statt hoeher als das Fenster. */
  function setzeCropRahmen(spec) {
    const frame = cropFrameEl();
    if (!frame) return;
    const hoehe = Math.min(460, Math.round((window.innerHeight || 900) * 0.52));
    frame.style.aspectRatio = `${spec.w} / ${spec.h}`;
    frame.style.maxWidth = `${Math.round((hoehe * spec.w) / spec.h)}px`;
  }

  function openCropSheet(uid, key) {
    cropState.uid = uid;
    cropState.key = key || "image";
    cropState.img = null;
    cropState.panX = 0.5;
    cropState.panY = 0.5;
    cropState.zoom = 1;
    cropState.mode = "center";
    cropState.fit = "cover";
    cropState.opacity = 1;
    cropState.overlay = 1;
    cropState.neu = false;
    cropState.geaendert = false;
    state.pendingImage = `${uid}::${cropState.key}`;
    const spec = setCropHint(cropState.key);
    setzeCropRahmen(spec);
    const model = uid === "form" ? null : modelByUid(uid);
    const current = model ? imageAt(model, cropState.key) : null;
    cropState.vorher = current?.src ? { ...current } : null;
    if (current?.src) {
      // Das Fenster zeigt, was im Dokument steht: Ausschnitt, Zoom, Deckkraft.
      Object.assign(cropState, posAnteile(current.pos));
      cropState.zoom = Math.min(2.5, Math.max(1, bildWert(current, "zoom", 1)));
      cropState.opacity = Math.min(1, Math.max(0.2, bildWert(current, "opacity", 1)));
      cropState.overlay = Math.min(1, Math.max(0, bildWert(current, "overlay", 1)));
      cropState.fit = current.fit === "contain" ? "contain" : "cover";
      cropState.mode = "";
    }
    setCropModeButtons(cropState.mode);
    zeigeCropWerte();
    showCropEditor(false);
    cropOverlay.hidden = false;
    if (fmtBar) fmtBar.setAttribute("data-open", "0");
    if (current?.src) {
      const openedKey = cropState.key;
      void loadHtmlImage(current.src).then((img) => {
        if (cropOverlay.hidden || cropState.uid !== uid || cropState.key !== openedKey || cropState.img) return;
        cropState.img = img;
        cropImgEl().src = img.src;
        showCropEditor(true);
        requestAnimationFrame(layoutCropPreview);
      }).catch(() => { /* Ersetzen geht trotzdem. */ });
    }
  }

  function loadHtmlImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Die Bilddatei konnte nicht gelesen werden."));
      img.src = src;
    });
  }

  function isSvgDataUri(src) {
    return /^data:image\/svg\+xml/i.test(String(src || ""));
  }

  function coverCrop(img, outW, outH, panX = 0.5, panY = 0.5, zoom = 1, opts = {}) {
    const target = outW / outH;
    const imgW = img.naturalWidth || img.width;
    const imgH = img.naturalHeight || img.height;
    if (!imgW || !imgH) return "";
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    // JPEG kennt kein Alpha. Ohne weisse Fläche werden transparente SVG/PNG-Logos
    // (Puma, Burberry) zu einem schwarzen Rechteck.
    ctx.fillStyle = opts.fill || "#fff";
    ctx.fillRect(0, 0, outW, outH);
    if (opts.fit === "contain") {
      const scale = Math.min(outW / imgW, outH / imgH);
      const dw = imgW * scale;
      const dh = imgH * scale;
      ctx.drawImage(img, 0, 0, imgW, imgH, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
      try { return canvas.toDataURL("image/png"); } catch (_) { return ""; }
    }
    const z = Math.max(1, Number(zoom) || 1);
    let cropW;
    let cropH;
    if (imgW / imgH > target) {
      cropH = imgH / z;
      cropW = cropH * target;
    } else {
      cropW = imgW / z;
      cropH = cropW / target;
    }
    cropW = Math.min(cropW, imgW);
    cropH = Math.min(cropH, imgH);
    const x = Math.max(0, (imgW - cropW) * panX);
    const y = Math.max(0, (imgH - cropH) * panY);
    ctx.drawImage(img, x, y, cropW, cropH, 0, 0, outW, outH);
    try { return canvas.toDataURL("image/jpeg", 0.62); } catch (_) { return ""; }
  }

  async function fitSlotImage(src, spec, opts = {}) {
    if (!src) return "";
    if (isSvgDataUri(src)) return src;
    try {
      const img = await loadHtmlImage(src);
      return coverCrop(img, spec.w, spec.h, 0.5, 0.5, 1, opts) || src;
    } catch (_) {
      return src;
    }
  }

  /**
   * Schneidet leere Raender aus einem Logo und merkt sich, ob es hell ist.
   * Viele Logos kommen mit breitem Weissraum oder transparentem Rand und
   * wirken dann winzig; eine weisse Wortmarke verschwand auf der hellen
   * Kachel. Das Ergebnis ist ein PNG in voller Aufloesung, ohne Rand.
   */
  async function optimiereLogo(src) {
    try {
      const img = await loadHtmlImage(src);
      const nw = img.naturalWidth || img.width;
      const nh = img.naturalHeight || img.height;
      if (!nw || !nh) return { src, bg: "" };
      const skala = Math.min(4, 1200 / Math.max(nw, nh));
      const w = Math.max(1, Math.round(nw * skala));
      const h = Math.max(1, Math.round(nh * skala));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return { src, bg: "" };
      ctx.drawImage(img, 0, 0, w, h);
      const daten = ctx.getImageData(0, 0, w, h).data;
      const px = (x, y) => { const i = (y * w + x) * 4; return [daten[i], daten[i + 1], daten[i + 2], daten[i + 3]]; };
      const ecken = [px(0, 0), px(w - 1, 0), px(0, h - 1), px(w - 1, h - 1)];
      const transparent = ecken.every((e) => e[3] < 16);
      const grund = transparent ? null : ecken.reduce((s, e) => [s[0] + e[0] / 4, s[1] + e[1] / 4, s[2] + e[2] / 4], [0, 0, 0]);
      let links = w; let rechts = -1; let oben = h; let unten = -1;
      let hell = 0; let inhalt = 0;
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const [r, g, b, a] = px(x, y);
          if (a < 16) continue;
          if (grund && Math.abs(r - grund[0]) + Math.abs(g - grund[1]) + Math.abs(b - grund[2]) < 36) continue;
          inhalt += 1;
          if ((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.82) hell += 1;
          if (x < links) links = x;
          if (x > rechts) rechts = x;
          if (y < oben) oben = y;
          if (y > unten) unten = y;
        }
      }
      if (rechts < links || unten < oben || inhalt < 20) return { src, bg: "" };
      const rand = Math.round(Math.max(rechts - links, unten - oben) * 0.04);
      const x0 = Math.max(0, links - rand);
      const y0 = Math.max(0, oben - rand);
      const cw = Math.min(w, rechts + rand + 1) - x0;
      const ch = Math.min(h, unten + rand + 1) - y0;
      const aus = document.createElement("canvas");
      aus.width = cw;
      aus.height = ch;
      aus.getContext("2d").drawImage(canvas, x0, y0, cw, ch, 0, 0, cw, ch);
      // Eine helle Marke auf durchsichtigem Grund braucht eine dunkle Kachel;
      // ein Logo mit eigener Flaeche bekommt deren Farbe, damit kein Kasten
      // im Kasten entsteht.
      const bg = transparent
        ? (hell / inhalt > 0.6 ? "#00163E" : "")
        : `rgb(${Math.round(grund[0])}, ${Math.round(grund[1])}, ${Math.round(grund[2])})`;
      return { src: aus.toDataURL("image/png"), bg };
    } catch (_) {
      return { src, bg: "" };
    }
  }

  async function compactAdoptedImages() {
    if (isMemo && state.memo) {
      await removeDuplicateMemoPhotos(state.memo);
      // Ein Logo darf nicht angeschnitten werden, also contain auf Weiss. Ein
      // Potenzial-Foto muss die Kachel füllen: contain hat weisse Ränder in das
      // Bild gebrannt, die Rundung der Kachel war damit unsichtbar (16.8.2026).
      for (const [liste, kind] of [[state.memo.benchmarks, "benchmark"], [state.memo.potentials, "potential"]]) {
        const spec = MEMO_SHOT_PIXELS[kind];
        const opts = kind === "benchmark" ? { fit: "contain" } : {};
        for (const eintrag of liste) {
          if (!eintrag?.image?.src) continue;
          if (kind === "benchmark" && eintrag.image.fit === "contain") {
            // Logo: Rand weg, Flaechenfarbe merken, nicht auf ein Raster pressen.
            const logo = await optimiereLogo(eintrag.image.src);
            eintrag.image.src = logo.src;
            if (logo.bg) eintrag.image.bg = logo.bg;
            eintrag.image.pos = "50% 50%";
            eintrag.image.zoom = 1;
            continue;
          }
          eintrag.image.src = await fitSlotImage(eintrag.image.src, spec, opts);
          eintrag.image.pos = "50% 50%";
        }
      }
      return;
    }
    for (const slide of state.slides) {
      if (slide.image?.src) {
        slide.image.src = await fitSlotImage(slide.image.src, LINKEDIN_SHOT_PIXELS);
        slide.image.pos = "50% 50%";
      }
    }
  }

  function cropFrameEl() { return cropOverlay.querySelector("[data-crop-frame]"); }
  function cropImgEl() { return cropOverlay.querySelector("[data-crop-img]"); }

  function layoutCropPreview() {
    const frame = cropFrameEl();
    const el = cropImgEl();
    const img = cropState.img;
    if (!frame || !el || !img) return;
    const fw = frame.clientWidth || 1;
    const fh = frame.clientHeight || 1;
    el.style.opacity = String(cropState.opacity);
    if (cropState.fit === "contain") {
      const passt = Math.min(fw / img.naturalWidth, fh / img.naturalHeight) * 0.86;
      el.style.width = `${img.naturalWidth * passt}px`;
      el.style.height = `${img.naturalHeight * passt}px`;
      el.style.transform = "translate(-50%, -50%)";
      return;
    }
    const cover = Math.max(fw / img.naturalWidth, fh / img.naturalHeight) * cropState.zoom;
    const dw = img.naturalWidth * cover;
    const dh = img.naturalHeight * cover;
    const maxX = Math.max(0, dw - fw);
    const maxY = Math.max(0, dh - fh);
    const x = (0.5 - cropState.panX) * maxX;
    const y = (0.5 - cropState.panY) * maxY;
    el.style.width = `${dw}px`;
    el.style.height = `${dh}px`;
    el.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
  }

  function openCropper(file, uid, key) {
    if (uid && uid !== cropState.uid) {
      cropState.uid = uid;
      const model = uid === "form" ? null : modelByUid(uid);
      const current = model ? imageAt(model, key || cropState.key) : null;
      cropState.vorher = current?.src ? { ...current } : null;
    }
    if (key) cropState.key = key;
    state.pendingImage = `${cropState.uid}::${cropState.key}`;
    const spec = setCropHint(cropState.key);
    const reader = new FileReader();
    reader.onerror = () => showSaveHint("Die Bilddatei konnte nicht gelesen werden.");
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => showSaveHint("Die Bilddatei konnte nicht gelesen werden.");
      img.onload = () => {
        cropState.img = img;
        cropState.panX = 0.5;
        cropState.panY = 0.5;
        cropState.zoom = 1;
        cropState.mode = "center";
        cropState.neu = true;
        cropState.geaendert = true;
        // Ein Logo gehoert eingepasst, ein Foto gefuellt.
        cropState.fit = isMemo && cropState.uid !== "form" && /^benchmarks\./.test(cropState.key) ? "contain" : "cover";
        setzeCropRahmen(spec);
        const el = cropImgEl();
        if (el) el.src = img.src;
        setCropModeButtons("center");
        zeigeCropWerte();
        showCropEditor(true);
        cropOverlay.hidden = false;
        requestAnimationFrame(layoutCropPreview);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  /**
   * Ein hochgeladenes Bild fuers Memo: so gross, dass es den Platz mit
   * Reserve zum Zoomen deckt, nicht beschnitten. Ausschnitt und Zoom stehen
   * am Bild; spaeter verschieben verliert nichts.
   */
  function bereiteBildVor(img, spec) {
    if (isSvgDataUri(img.src)) return img.src;
    const nw = img.naturalWidth || img.width;
    const nh = img.naturalHeight || img.height;
    if (!nw || !nh) return "";
    const f = Math.min(1, Math.max(spec.w / nw, spec.h / nh) * 1.25);
    const w = Math.max(1, Math.round(nw * f));
    const h = Math.max(1, Math.round(nh * f));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    ctx.drawImage(img, 0, 0, w, h);
    let durchsichtig = false;
    try {
      const probe = ctx.getImageData(0, 0, w, h).data;
      const schritt = Math.max(4, Math.floor(probe.length / 4 / 4000) * 4);
      for (let i = 3; i < probe.length; i += schritt) {
        if (probe[i] < 250) { durchsichtig = true; break; }
      }
    } catch (_) { /* fremde Quelle: dann als JPEG */ }
    try {
      return durchsichtig ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.8);
    } catch (_) {
      return "";
    }
  }

  function confirmCrop() {
    if (!cropState.img || !cropState.uid) {
      cropOverlay.hidden = true;
      return;
    }
    const spec = cropSpecFor(cropState.key);
    const pos = `${Math.round(cropState.panX * 1000) / 10}% ${Math.round(cropState.panY * 1000) / 10}%`;
    if (cropState.uid === "form") {
      const src = coverCrop(cropState.img, spec.w, spec.h, cropState.panX, cropState.panY, cropState.zoom);
      cropOverlay.hidden = true;
      if (!src) {
        showSaveHint("Der Ausschnitt konnte nicht erzeugt werden.");
        return;
      }
      state.formImages[cropState.key] = { src, pos: "50% 50%" };
      if (state.memo) setImageAt(state.memo, cropState.key, state.formImages[cropState.key]);
      if (state.step === "form") zeichneForm();
      else mountStages(state.step === "edit");
      return;
    }
    harvest();
    const model = modelByUid(cropState.uid);
    const vorher = cropState.vorher || {};
    if (isMemo) {
      // Im Memo bleibt das Bild ganz; Ausschnitt, Zoom und Einpassung sind
      // Werte am Bild. Nur ein neues Bild wird aufbereitet.
      const src = cropState.neu ? bereiteBildVor(cropState.img, spec) : vorher.src;
      cropOverlay.hidden = true;
      if (!src) {
        showSaveHint("Das Bild konnte nicht übernommen werden.");
        return;
      }
      const bild = {
        ...(cropState.neu ? {} : vorher),
        src,
        pos: cropState.fit === "contain" ? "50% 50%" : pos,
        zoom: cropState.fit === "contain" ? 1 : Math.round(cropState.zoom * 100) / 100,
        opacity: cropState.opacity,
        fit: cropState.fit,
      };
      if (cropState.fit !== "contain") delete bild.bg;
      setImageAt(model, cropState.key, bild);
      mountStages(state.step === "edit");
      return;
    }
    // Folien: das Bild wird auf den Platz zugeschnitten, sobald sich Ausschnitt
    // oder Datei aendern. Deckkraft und Overlay bleiben Werte am Bild.
    const src = cropState.geaendert || !vorher.src
      ? coverCrop(cropState.img, spec.w, spec.h, cropState.panX, cropState.panY, cropState.zoom)
      : vorher.src;
    cropOverlay.hidden = true;
    if (!src) {
      showSaveHint("Der Ausschnitt konnte nicht erzeugt werden.");
      return;
    }
    setImageAt(model, cropState.key, {
      ...(cropState.neu ? {} : vorher),
      src,
      pos: "50% 50%",
      opacity: cropState.opacity,
      overlay: cropState.overlay,
    });
    mountStages(state.step === "edit");
  }

  function entferneCropBild() {
    if (!cropState.uid || cropState.uid === "form") return;
    harvest();
    setImageAt(modelByUid(cropState.uid), cropState.key, { src: "", pos: "50% 50%" });
    cropOverlay.hidden = true;
    showCropEditor(false);
    mountStages(state.step === "edit");
  }

  async function cancelGenerate() {
    state.cancelRequested = true;
    state.leftRunning = false;
    const id = state.assetId;
    state.busy = false;
    ladeTaktStop();
    state.step = "form";
    state.error = "";
    render();
    if (id) {
      try { await api("cancel_asset", { asset_id: id }); } catch { /* der Auftrag endet serverseitig */ }
    }
    if (state.formTab === "drafts") draftsTaktStart();
  }

  function pickFormImage(key) {
    openCropSheet("form", key || "image");
  }

  function pickImage(stageEl, key) {
    const uid = stageEl?.getAttribute("data-uid") || "";
    if (!uid) return;
    openCropSheet(uid, key || "image");
  }

  function browseCropFile() {
    if (!cropState.uid) return;
    state.pendingImage = `${cropState.uid}::${cropState.key || "image"}`;
    fileInput.value = "";
    fileInput.click();
  }

  fileInput.addEventListener("change", () => {
    const file = fileInput.files && fileInput.files[0];
    const pending = String(state.pendingImage || `${cropState.uid}::${cropState.key}`);
    const [targetUid, imgKey = "image"] = pending.split("::");
    if (!file || !targetUid) return;
    openCropper(file, targetUid, imgKey);
  });

  cropOverlay.addEventListener("pointerdown", (event) => {
    if (!event.target.closest("[data-crop-frame]")) return;
    cropState.dragging = true;
    cropState.lastX = event.clientX;
    cropState.lastY = event.clientY;
    event.target.setPointerCapture?.(event.pointerId);
  });
  cropOverlay.addEventListener("pointermove", (event) => {
    if (!cropState.dragging || !cropState.img || cropState.fit === "contain") return;
    const frame = cropFrameEl();
    if (!frame) return;
    const dx = event.clientX - cropState.lastX;
    const dy = event.clientY - cropState.lastY;
    cropState.lastX = event.clientX;
    cropState.lastY = event.clientY;
    const fw = frame.clientWidth || 1;
    const fh = frame.clientHeight || 1;
    const cover = Math.max(fw / cropState.img.naturalWidth, fh / cropState.img.naturalHeight) * cropState.zoom;
    const maxX = Math.max(1, cropState.img.naturalWidth * cover - fw);
    const maxY = Math.max(1, cropState.img.naturalHeight * cover - fh);
    cropState.panX = Math.min(1, Math.max(0, cropState.panX - dx / maxX));
    cropState.panY = Math.min(1, Math.max(0, cropState.panY - dy / maxY));
    cropState.geaendert = true;
    if (cropState.mode) { cropState.mode = ""; setCropModeButtons(""); }
    layoutCropPreview();
  });
  cropOverlay.addEventListener("pointerup", () => { cropState.dragging = false; });
  cropOverlay.addEventListener("pointercancel", () => { cropState.dragging = false; });
  cropOverlay.addEventListener("input", (event) => {
    const ziel = event.target;
    if (ziel?.hasAttribute?.("data-crop-zoom")) {
      cropState.zoom = Math.max(1, Number(ziel.value || 100) / 100);
      cropState.geaendert = true;
    } else if (ziel?.hasAttribute?.("data-crop-deckung")) {
      cropState.opacity = Math.min(1, Math.max(0.2, Number(ziel.value || 100) / 100));
    } else if (ziel?.hasAttribute?.("data-crop-overlay")) {
      cropState.overlay = Math.min(1, Math.max(0, Number(ziel.value || 100) / 100));
    } else {
      return;
    }
    zeigeCropWerte();
    layoutCropPreview();
  });
  cropOverlay.addEventListener("dragover", (event) => {
    event.preventDefault();
    cropDropEl()?.classList.add("is-over");
  });
  cropOverlay.addEventListener("dragleave", (event) => {
    if (event.target === cropDropEl() || event.target === cropOverlay) {
      cropDropEl()?.classList.remove("is-over");
    }
  });
  cropOverlay.addEventListener("drop", (event) => {
    event.preventDefault();
    cropDropEl()?.classList.remove("is-over");
    const file = [...(event.dataTransfer?.files || [])].find((item) => /^image\//.test(item.type));
    if (!file || !cropState.uid) return;
    openCropper(file, cropState.uid, cropState.key);
  });

  /** Laufenden Auftrag unten rechts anheften, mit Balken und Restzeit. */
  function inDenHintergrund() {
    if (!state.busy || !state.assetId) return;
    hintergrundMerken({
      id: state.assetId, kind: assetKind, answers: state.answers, optionen: startOptionen,
      start: state.ladeStart, forecastMs: state.forecastMs, stage: state.ladeAbschnitt, log: state.laufLog,
    });
  }

  /**
   * Wer das Studio aus der Entwurfsliste schliesst, hat keinen eigenen Lauf
   * offen. Laeuft dort trotzdem ein Entwurf, bekommt er dieselbe Meldung.
   */
  function laufendeEntwuerfeAnheften() {
    const liste = Array.isArray(state.drafts) ? state.drafts : [];
    for (const row of liste) {
      if (!row || row.status !== "running" || !row.id || hintergrundLaeufe.has(String(row.id))) continue;
      const start = Date.parse(String(row.created_at || ""));
      hintergrundMerken({
        id: row.id, kind: row.kind === "memo" ? "memo" : assetKind, answers: row.answers || {}, optionen: startOptionen,
        start: Number.isFinite(start) ? start : Date.now(), forecastMs: Number(row.forecast_ms) || 0, stage: row.stage || "lesen", log: [],
      });
    }
  }

  /* ── CI-Sperre und freie Bearbeitung ── */

  const MAC = /Mac|iPhone|iPad/.test(String(navigator.platform || navigator.userAgent || ""));
  const kurz = (taste, shift = false) => `${shift ? "⇧" : ""}${MAC ? "⌘" : "Strg+"}${taste}`;

  /** Kleine Zeichen im Stil der Ausrichten-Knoepfe aus PowerPoint. */
  const AUSRICHT_SVG = {
    links: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="1" y="1" width="1.6" height="14" rx=".8"/><rect x="4" y="3" width="10" height="3.6" rx="1"/><rect x="4" y="9.4" width="6.5" height="3.6" rx="1"/></svg>',
    "mitte-h": '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="7.2" y="1" width="1.6" height="14" rx=".8"/><rect x="2" y="3" width="12" height="3.6" rx="1"/><rect x="4.25" y="9.4" width="7.5" height="3.6" rx="1"/></svg>',
    rechts: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="13.4" y="1" width="1.6" height="14" rx=".8"/><rect x="2" y="3" width="10" height="3.6" rx="1"/><rect x="5.5" y="9.4" width="6.5" height="3.6" rx="1"/></svg>',
    oben: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="1" y="1" width="14" height="1.6" rx=".8"/><rect x="3" y="4" width="3.6" height="10" rx="1"/><rect x="9.4" y="4" width="3.6" height="6.5" rx="1"/></svg>',
    "mitte-v": '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="1" y="7.2" width="14" height="1.6" rx=".8"/><rect x="3" y="2" width="3.6" height="12" rx="1"/><rect x="9.4" y="4.25" width="3.6" height="7.5" rx="1"/></svg>',
    unten: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="1" y="13.4" width="14" height="1.6" rx=".8"/><rect x="3" y="2" width="3.6" height="10" rx="1"/><rect x="9.4" y="5.5" width="3.6" height="6.5" rx="1"/></svg>',
    "verteilen-x": '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="1" y="1" width="1.4" height="14" rx=".7"/><rect x="13.6" y="1" width="1.4" height="14" rx=".7"/><rect x="6" y="4" width="4" height="8" rx="1"/></svg>',
    "verteilen-y": '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="1" y="1" width="14" height="1.4" rx=".7"/><rect x="1" y="13.6" width="14" height="1.4" rx=".7"/><rect x="4" y="6" width="8" height="4" rx="1"/></svg>',
  };

  function freiModelle() {
    return isMemo ? (state.memo ? [state.memo] : []) : state.slides;
  }

  function freiAnzahl() {
    return zaehleAenderungen(freiModelle().map((model) => model.frei));
  }

  function freiStand() {
    return JSON.stringify({
      an: state.ciFrei,
      listen: Object.fromEntries(freiModelle().map((model) => [model.uid, model.frei || {}])),
    });
  }

  function merkeFrei() {
    freiVerlauf.push(freiStand());
    if (freiVerlauf.length > 80) freiVerlauf.shift();
    freiZukunft.length = 0;
  }

  function setzeFreiStand(json) {
    let stand;
    try { stand = JSON.parse(json); } catch (_) { return; }
    const gemerkt = freiform.merkeAuswahl();
    harvest();
    state.ciFrei = Boolean(stand?.an);
    freiModelle().forEach((model) => { model.frei = stand?.listen?.[model.uid] || {}; });
    mountStages(state.step === "edit");
    freiform.stelleAuswahlHer(gemerkt);
    aktualisiereRibbonFrei();
  }

  function freiRueckgaengig() {
    if (!freiVerlauf.length) return false;
    freiZukunft.push(freiStand());
    setzeFreiStand(freiVerlauf.pop());
    return true;
  }

  function freiWiederholen() {
    if (!freiZukunft.length) return false;
    freiVerlauf.push(freiStand());
    setzeFreiStand(freiZukunft.pop());
    return true;
  }

  function freiGeaendert(art) {
    if (art === "neu") {
      const gemerkt = freiform.merkeAuswahl();
      harvest();
      mountStages(state.step === "edit");
      freiform.stelleAuswahlHer(gemerkt);
    }
    if (art !== "auswahl") zeigeCiBadge(shell.querySelector("[data-stagearea]"));
    aktualisiereRibbonFrei();
  }

  /** Aenderungen auf die frisch gezeichneten Buehnen legen. */
  function wendeFreiAenderungenAn(area) {
    area?.querySelectorAll("[data-stage]").forEach((stage) => {
      const model = modelByUid(stage.getAttribute("data-uid"));
      if (model?.frei && Object.keys(model.frei).length) wendeAenderungenAn(stage, model.frei, { saeubern: sanitizeFragment });
    });
  }

  function zeigeCiBadge(area) {
    if (!area) return;
    let badge = area.querySelector(":scope > .as-ci-badge");
    if (!state.ciFrei) { badge?.remove(); return; }
    const n = freiAnzahl();
    // Neben der Seite, nicht auf ihr: oben links lag es auf dem Kicker.
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "as-ci-badge";
      badge.setAttribute("data-as-chrome", "");
      badge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i>Nicht CI-konform`;
      area.appendChild(badge);
    }
    badge.title = n ? `${n} ${n === 1 ? "Abweichung" : "Abweichungen"} von der ROOTS CI` : "Freie Bearbeitung freigegeben";
  }

  /** Was nach der Kritik offen blieb. Der Lauf ist fertig, der Nutzer entscheidet. */
  /** Pruefhinweise des Laufs: { feld, text }. Aeltere Laeufe lieferten nur Text. */
  function pruefHinweise() {
    const roh = isMemo && Array.isArray(state.payload?.pruefhinweise) ? state.payload.pruefhinweise : [];
    return roh.map((h) => (typeof h === "string" ? { feld: "", text: h } : { feld: String(h?.feld || ""), text: String(h?.text || "") }))
      .filter((h) => h.text.trim()).slice(0, 12);
  }

  function zeigePruefhinweise(area) {
    if (!area) return;
    area.querySelector(":scope > .as-pruef")?.remove();
    const hinweise = pruefHinweise();
    // Die Stellen selbst markieren; wer das Feld bearbeitet, loescht die Markierung.
    area.querySelectorAll(".as-pruef-feld").forEach((el) => el.classList.remove("as-pruef-feld"));
    for (const h of hinweise) {
      if (!h.feld || state.pruefErledigt?.has(h.feld)) continue;
      const el = area.querySelector(`[data-field="${CSS.escape(h.feld)}"]`);
      if (!el) continue;
      el.classList.add("as-pruef-feld");
      el.setAttribute("title", h.text);
    }
    const offen = hinweise.filter((h) => !h.feld || !state.pruefErledigt?.has(h.feld));
    if (!offen.length || state.pruefZu) return;
    const box = document.createElement("div");
    box.className = "as-pruef";
    box.setAttribute("data-as-chrome", "");
    box.setAttribute("role", "note");
    box.innerHTML = `<div class="as-pruef-kopf"><i class="fa-solid fa-circle-exclamation"></i><b>Bitte prüfen: ${offen.length} ${offen.length === 1 ? "Stelle" : "Stellen"}</b>
      <button type="button" class="as-pruef-zu" data-act="pruef-zu" aria-label="Hinweise ausblenden" title="Ausblenden"><i class="fa-solid fa-xmark"></i></button></div>
      <ul>${offen.map((h) => (h.feld
        ? `<li><button type="button" class="as-pruef-geh" data-act="pruef-geh" data-feld="${attr(h.feld)}">${esc(h.text)}</button></li>`
        : `<li>${esc(h.text)}</li>`)).join("")}</ul>`;
    area.appendChild(box);
  }

  /** Zur markierten Stelle: Seite umschalten, Feld fokussieren. */
  function gehZuPruefstelle(feld) {
    const area = shell.querySelector("[data-stagearea]");
    const el = area?.querySelector(`[data-field="${CSS.escape(feld)}"]`);
    if (!el) return;
    const seiten = [...area.querySelectorAll(".em-page")];
    const index = seiten.findIndex((seite) => seite.contains(el));
    if (index >= 0 && index !== state.prevIndex) {
      state.prevIndex = index;
      zeigeAktiveMemoSeite(area);
      aktualisiereBlaetterLabel();
      fitStages();
    }
    el.focus?.();
    el.classList.add("is-angesprungen");
    setTimeout(() => el.classList.remove("is-angesprungen"), 1200);
  }

  /** Ein CI-Element: gesperrt markiert, Bild, Grafik, fester Text, Flaeche oder Linie. */
  function istCiElement(el) {
    if (!el || el.closest("[data-field], [data-imgslot], [data-as-chrome]")) return false;
    if (el.closest('[data-ci="locked"]')) return true;
    if (/^(img|svg|hr)$/i.test(el.tagName)) return true;
    if ([...el.childNodes].some((knoten) => knoten.nodeType === 3 && knoten.textContent.trim())) return true;
    const stil = getComputedStyle(el);
    const flaeche = !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(stil.backgroundColor);
    const bild = Boolean(stil.backgroundImage) && stil.backgroundImage !== "none";
    const rand = ["Top", "Right", "Bottom", "Left"].some((seite) =>
      Number.parseFloat(stil[`border${seite}Width`]) > 0 && stil[`border${seite}Style`] !== "none");
    return flaeche || bild || rand;
  }

  function oeffneCiDialog(nachher) {
    ciNachFreigabe = typeof nachher === "function" ? nachher : null;
    const haken = ciOverlay.querySelector("[data-ci-check]");
    if (haken) haken.checked = false;
    const knopf = ciOverlay.querySelector("[data-ci-ok]");
    if (knopf) knopf.disabled = true;
    kontextmenue.schliesse();
    if (fmtBar) fmtBar.setAttribute("data-open", "0");
    ciOverlay.hidden = false;
    haken?.focus();
  }

  function schliesseCiDialog(freigeben) {
    const nach = ciNachFreigabe;
    ciNachFreigabe = null;
    ciOverlay.hidden = true;
    if (!freigeben || !ciOverlay.querySelector("[data-ci-check]")?.checked) return;
    harvest();
    state.ciFrei = true;
    mountStages(state.step === "edit");
    aktualisiereRibbonFrei();
    nach?.();
  }

  /** Alle Aenderungen zurueck, Sperre wieder an. Rueckgaengig bleibt moeglich. */
  function ciWiederherstellen() {
    merkeFrei();
    harvest();
    freiModelle().forEach((model) => { model.frei = {}; });
    state.ciFrei = false;
    freiform.deaktiviere();
    mountStages(state.step === "edit");
    aktualisiereRibbonFrei();
  }

  function versteckteDa() {
    return freiModelle().some((model) => Object.values(model.frei || {}).some((a) => a.aus));
  }

  function alleEinblenden() {
    merkeFrei();
    freiModelle().forEach((model) => {
      for (const [pfad, a] of Object.entries(model.frei || {})) {
        delete a.aus;
        if (!Object.keys(a).some((feld) => feld !== "t")) delete model.frei[pfad];
      }
    });
    freiGeaendert("neu");
  }

  /** Vor Download und Druck: ausdruecklich bestaetigen, dass das Dokument von der CI abweicht. */
  function mitCiBestaetigung(art, weiter) {
    if (!state.ciFrei) { weiter(); return; }
    const n = freiAnzahl();
    const drucken = art === "print";
    const titel = ciDlOverlay.querySelector("[data-cidl-titel]");
    if (titel) titel.textContent = drucken ? "Nicht CI-konform drucken?" : "Nicht CI-konform herunterladen?";
    const text = ciDlOverlay.querySelector("[data-cidl-text]");
    if (text) {
      text.textContent = n
        ? `Das Dokument weicht an ${n} ${n === 1 ? "Stelle" : "Stellen"} von der ROOTS CI ab.`
        : "Die Bearbeitung außerhalb der CI ist freigegeben, bisher ohne Änderung.";
    }
    const label = ciDlOverlay.querySelector("[data-cidl-label]");
    if (label) label.textContent = drucken ? "Trotzdem drucken" : "Trotzdem herunterladen";
    const icon = ciDlOverlay.querySelector("[data-cidl-ok] i");
    if (icon) icon.className = drucken ? "fa-solid fa-print" : "fa-solid fa-download";
    const haken = ciDlOverlay.querySelector("[data-cidl-check]");
    if (haken) haken.checked = false;
    const knopf = ciDlOverlay.querySelector("[data-cidl-ok]");
    if (knopf) knopf.disabled = true;
    ciDlNach = weiter;
    kontextmenue.schliesse();
    ciDlOverlay.hidden = false;
    haken?.focus();
  }

  function waehleFreiBild() {
    freiDatei.value = "";
    freiDatei.click();
  }

  freiDatei.addEventListener("change", () => {
    const datei = freiDatei.files && freiDatei.files[0];
    if (!datei) return;
    const leser = new FileReader();
    leser.onload = async () => {
      let src = String(leser.result || "");
      if (!/^data:image\//.test(src)) return;
      // Ein Logo braucht keine 4000 Pixel; grosse Fotos werden verkleinert.
      if (!isSvgDataUri(src)) {
        try { src = bereiteBildVor(await loadHtmlImage(src), { w: 900, h: 900 }) || src; } catch (_) { /* dann das Original */ }
      }
      freiform.bildErsetzen(src);
    };
    leser.readAsDataURL(datei);
  });

  function freiWert(feld) {
    const el = freiform.auswahl()[0];
    const stage = el?.closest("[data-stage]");
    const model = stage ? modelByUid(stage.getAttribute("data-uid")) : null;
    return model?.frei?.[pfadVon(el, stage)]?.[feld] || "";
  }

  function farbMenue() {
    return [
      { titel: "Text" },
      { label: "Textfarbe", farben: { werte: FREI_FARBEN, aktuell: freiWert("farbe"), aktion: (farbe) => freiform.setze("farbe", farbe) } },
      { titel: "Fläche" },
      { label: "Flächenfarbe", farben: { werte: FREI_FARBEN, aktuell: freiWert("flaeche"), aktion: (farbe) => freiform.setze("flaeche", farbe) } },
      { titel: "Linie" },
      { label: "Linienfarbe", farben: { werte: FREI_FARBEN, aktuell: freiWert("linie"), aktion: (farbe) => freiform.setze("linie", farbe) } },
    ];
  }

  function ausrichtMenue(anzahl) {
    const richte = (art, label) => ({ label, svg: AUSRICHT_SVG[art], aktion: () => freiform.ausrichten(art) });
    return [
      { titel: anzahl > 1 ? "An der Auswahl" : "An der Seite" },
      richte("links", "Links"),
      richte("mitte-h", "Horizontal zentriert"),
      richte("rechts", "Rechts"),
      "-",
      richte("oben", "Oben"),
      richte("mitte-v", "Vertikal zentriert"),
      richte("unten", "Unten"),
      "-",
      { label: "Horizontal verteilen", svg: AUSRICHT_SVG["verteilen-x"], deaktiviert: anzahl < 3, aktion: () => freiform.verteilen("x") },
      { label: "Vertikal verteilen", svg: AUSRICHT_SVG["verteilen-y"], deaktiviert: anzahl < 3, aktion: () => freiform.verteilen("y") },
    ];
  }

  function fuegeTextEin(feld) {
    feld.focus();
    if (!navigator.clipboard?.readText) {
      showSaveHint(`Einfügen mit ${kurz("V")}.`);
      return;
    }
    navigator.clipboard.readText()
      .then((text) => { feld.focus(); document.execCommand("insertText", false, text); })
      .catch(() => showSaveHint(`Einfügen mit ${kurz("V")}.`));
  }

  function gesperrtMenue(ziel, stage) {
    const uid = stage.getAttribute("data-uid") || "";
    const feld = ziel.closest?.("[data-field]");
    const slot = ziel.closest?.("[data-imgslot]");
    const liste = [];
    if (feld && feld.isContentEditable) {
      const befehl = (name) => () => { feld.focus(); document.execCommand(name); };
      liste.push(
        { label: "Ausschneiden", icon: "fa-solid fa-scissors", kurz: kurz("X"), aktion: befehl("cut") },
        { label: "Kopieren", icon: "fa-regular fa-copy", kurz: kurz("C"), aktion: befehl("copy") },
        { label: "Einfügen", icon: "fa-regular fa-paste", kurz: kurz("V"), aktion: () => fuegeTextEin(feld) },
        "-",
        { label: "Fett", icon: "fa-solid fa-bold", kurz: kurz("B"), aktion: befehl("bold") },
        { label: "Kursiv", icon: "fa-solid fa-italic", kurz: kurz("I"), aktion: befehl("italic") },
        { label: "Unterstrichen", icon: "fa-solid fa-underline", kurz: kurz("U"), aktion: befehl("underline") },
      );
    } else if (slot) {
      const key = slot.getAttribute("data-imgkey") || "image";
      const hat = Boolean(imageAt(modelByUid(uid), key).src);
      liste.push({ label: hat ? "Bild bearbeiten" : "Bild einfügen", icon: "fa-solid fa-pen", aktion: () => pickImage(stage, key) });
      if (hat) {
        liste.push({
          label: "Bild entfernen", icon: "fa-regular fa-trash-can", gefahr: true,
          aktion: () => { harvest(); setImageAt(modelByUid(uid), key, { src: "", pos: "50% 50%" }); mountStages(true); },
        });
      }
    } else {
      const el = freiform.waehlbar(ziel, stage);
      if (istCiElement(el)) {
        const merkePfad = { uid, pfad: pfadVon(el, stage) };
        liste.push({ label: "CI-Element bearbeiten", icon: "fa-solid fa-lock-open", aktion: () => oeffneCiDialog(() => freiform.stelleAuswahlHer([merkePfad])) });
      }
    }
    if (liste.length) liste.push("-");
    liste.push(
      { label: "Rückgängig", icon: "fa-solid fa-rotate-left", kurz: kurz("Z"), aktion: () => document.execCommand("undo") },
      { label: "Wiederholen", icon: "fa-solid fa-rotate-right", kurz: kurz("Z", true), aktion: () => document.execCommand("redo") },
      "-",
      { label: "Freie Bearbeitung freigeben", icon: "fa-solid fa-unlock", aktion: () => oeffneCiDialog() },
    );
    return liste;
  }

  function freiMenue(el, stage) {
    const auswahl = freiform.auswahl();
    const eins = auswahl.length === 1 ? auswahl[0] : null;
    const liste = [];
    if (eins?.hasAttribute("data-imgslot")) {
      const key = eins.getAttribute("data-imgkey") || "image";
      liste.push({ label: "Bild bearbeiten", icon: "fa-solid fa-pen", aktion: () => pickImage(stage, key) });
    } else if (eins && /^(img|svg)$/i.test(eins.tagName)) {
      liste.push({ label: "Bild ersetzen", icon: "fa-regular fa-image", aktion: waehleFreiBild });
    } else if (eins && istTextElement(eins)) {
      liste.push({ label: "Text bearbeiten", icon: "fa-solid fa-i-cursor", aktion: () => freiform.textBearbeiten(eins) });
    }
    if (auswahl.length) {
      liste.push(
        { label: "Farbe", icon: "fa-solid fa-palette", unter: farbMenue() },
        { label: "Ausrichten", icon: "fa-solid fa-ruler-combined", unter: ausrichtMenue(auswahl.length) },
        {
          label: "Anordnen", icon: "fa-solid fa-layer-group", unter: [
            { label: "In den Vordergrund", icon: "fa-solid fa-angles-up", aktion: () => freiform.nachVorne() },
            { label: "Ebene zurücksetzen", icon: "fa-solid fa-angles-down", aktion: () => freiform.entferne(["z"]) },
          ],
        },
      );
      if (eins) liste.push({ label: "Übergeordnetes Element", icon: "fa-solid fa-arrow-turn-up", aktion: () => freiform.elternWaehlen() });
      liste.push(
        "-",
        {
          label: "Zurücksetzen", icon: "fa-solid fa-clock-rotate-left", unter: [
            { label: "Position", icon: "fa-solid fa-up-down-left-right", aktion: () => freiform.entferne(["dx", "dy"]) },
            { label: "Größe", icon: "fa-solid fa-up-right-and-down-left-from-center", aktion: () => freiform.entferne(["sx", "sy", "w", "h"]) },
            { label: "Farben", icon: "fa-solid fa-droplet", aktion: () => freiform.entferne(["farbe", "flaeche", "linie"]) },
            "-",
            { label: "Ganzes Element", icon: "fa-solid fa-rotate", aktion: () => freiform.entferne(["dx", "dy", "sx", "sy", "w", "h", "farbe", "flaeche", "linie", "z", "aus", "text", "bild"]) },
          ],
        },
        { label: "Ausblenden", icon: "fa-regular fa-eye-slash", kurz: "Entf", aktion: () => freiform.ausblenden() },
        "-",
      );
    }
    liste.push(
      { label: "Rückgängig", icon: "fa-solid fa-rotate-left", kurz: kurz("Z"), deaktiviert: !freiVerlauf.length, aktion: freiRueckgaengig },
      { label: "Wiederholen", icon: "fa-solid fa-rotate-right", kurz: kurz("Z", true), deaktiviert: !freiZukunft.length, aktion: freiWiederholen },
    );
    if (versteckteDa()) liste.push({ label: "Ausgeblendete zeigen", icon: "fa-regular fa-eye", aktion: alleEinblenden });
    liste.push("-", { label: "CI wiederherstellen", icon: "fa-solid fa-lock", gefahr: true, aktion: ciWiederherstellen });
    return liste;
  }

  function zeigeKontextmenue(event, el, stage) {
    const eintraege = state.ciFrei ? freiMenue(el, stage) : gesperrtMenue(event.target, stage);
    kontextmenue.zeige({ x: event.clientX, y: event.clientY, eintraege });
  }

  function aktualisiereRibbonFrei() {
    const platz = shell.querySelector("[data-ribbon-frei]");
    if (!platz) return;
    if (!state.ciFrei) {
      platz.innerHTML = `<button type="button" class="as-ribbon-ci" data-frei-akt="freigeben" title="CI-Elemente freigeben" aria-label="CI-Elemente freigeben"><i class="fa-solid fa-lock"></i><span>CI-Sperre</span></button>`;
      return;
    }
    const n = freiform.auswahl().length;
    const knopf = (akt, titel, inhalt, aus) =>
      `<button type="button" data-frei-akt="${akt}" title="${titel}" aria-label="${titel}"${aus ? " disabled" : ""}>${inhalt}</button>`;
    platz.innerHTML = [
      knopf("richte-links", "Links ausrichten", AUSRICHT_SVG.links, !n),
      knopf("richte-mitte-h", "Horizontal zentrieren", AUSRICHT_SVG["mitte-h"], !n),
      knopf("richte-rechts", "Rechts ausrichten", AUSRICHT_SVG.rechts, !n),
      knopf("richte-oben", "Oben ausrichten", AUSRICHT_SVG.oben, !n),
      knopf("richte-mitte-v", "Vertikal zentrieren", AUSRICHT_SVG["mitte-v"], !n),
      knopf("richte-unten", "Unten ausrichten", AUSRICHT_SVG.unten, !n),
      knopf("verteile-x", "Horizontal verteilen", AUSRICHT_SVG["verteilen-x"], n < 3),
      knopf("verteile-y", "Vertikal verteilen", AUSRICHT_SVG["verteilen-y"], n < 3),
      "<hr>",
      knopf("vorne", "In den Vordergrund", '<i class="fa-solid fa-layer-group"></i>', !n),
      knopf("farbe", "Farbe", '<i class="fa-solid fa-palette"></i>', !n),
      knopf("aus", "Ausblenden", '<i class="fa-regular fa-eye-slash"></i>', !n),
      "<hr>",
      `<button type="button" class="as-ribbon-ci is-frei" data-frei-akt="ci-menue" title="Freie Bearbeitung" aria-label="Freie Bearbeitung"><i class="fa-solid fa-lock-open"></i><span>Frei</span></button>`,
    ].join("");
  }

  function ribbonFrei(knopf) {
    const akt = knopf.getAttribute("data-frei-akt") || "";
    const unter = () => {
      const r = knopf.getBoundingClientRect();
      return { x: r.left, y: r.bottom + 6 };
    };
    if (akt === "freigeben") { oeffneCiDialog(); return; }
    if (akt === "ci-menue") {
      kontextmenue.zeige({
        ...unter(),
        eintraege: [
          { label: "Rückgängig", icon: "fa-solid fa-rotate-left", kurz: kurz("Z"), deaktiviert: !freiVerlauf.length, aktion: freiRueckgaengig },
          { label: "Wiederholen", icon: "fa-solid fa-rotate-right", kurz: kurz("Z", true), deaktiviert: !freiZukunft.length, aktion: freiWiederholen },
          ...(versteckteDa() ? [{ label: "Ausgeblendete zeigen", icon: "fa-regular fa-eye", aktion: alleEinblenden }] : []),
          "-",
          { label: "CI wiederherstellen", icon: "fa-solid fa-lock", gefahr: true, aktion: ciWiederherstellen },
        ],
      });
      return;
    }
    if (akt === "farbe") { kontextmenue.zeige({ ...unter(), eintraege: farbMenue() }); return; }
    if (akt.startsWith("richte-")) freiform.ausrichten(akt.slice(7));
    else if (akt === "verteile-x") freiform.verteilen("x");
    else if (akt === "verteile-y") freiform.verteilen("y");
    else if (akt === "vorne") freiform.nachVorne();
    else if (akt === "aus") freiform.ausblenden();
  }

  /* ── Ausgabe ── */

  function printCss(memoKind) {
    const page = memoKind ? "size:A4; margin:0;" : "size:1080px 1350px; margin:0;";
    const bruch = memoKind
      ? `#as-overlay .as-stage--memo{height:auto !important; background:#eef2f7 !important; break-after:auto; page-break-after:auto;}
  #as-overlay .as-stage--memo .em-page{display:flex !important; break-after:page; page-break-after:always;}
  #as-overlay .as-stage--memo .em-page:last-child{break-after:auto; page-break-after:auto;}`
      : `#as-overlay .as-stage{break-after:page; page-break-after:always;}
  #as-overlay .as-stagearea > .as-frame:last-of-type .as-stage{break-after:auto; page-break-after:auto;}`;
    return `
@page{${page}}
@media print{
  body > *:not(#as-overlay){display:none !important;}
  #as-overlay{position:static !important; display:block !important; background:#fff !important; overflow:visible !important;}
  #as-overlay .as-rail, #as-overlay .as-topbar, #as-overlay .as-inspector,
  #as-overlay .as-slidetools, #as-overlay .as-fmt, #as-overlay .as-ribbon, #as-overlay .as-fs-btn, #as-overlay .as-fs-exit, #as-overlay .as-fs-controls, #as-overlay .as-prev-nav, #as-overlay [data-as-chrome]{display:none !important;}
  #as-overlay .as-main, #as-overlay .as-content{overflow:visible !important; padding:0 !important; border:0 !important;}
  #as-overlay .as-work{display:block !important;}
  #as-overlay .as-stagearea{overflow:visible !important; height:auto !important;}
  #as-overlay .as-frame.is-off{display:flex !important;}
  #as-overlay .as-scaler{width:auto !important; height:auto !important; box-shadow:none !important; overflow:visible !important; border-radius:0 !important;}
  #as-overlay .as-scaler > .as-stage{position:static !important; transform:none !important;}
  ${bruch}
}`;
  }

  // Der Download liest den bearbeiteten Zustand aus dem DOM, nicht aus dem Modell.
  function exportStages(opts = {}) {
    const area = shell.querySelector("[data-stagearea]");
    if (!area) return [];
    return [...area.querySelectorAll("[data-stage]")].map((stage) => {
      const clone = stage.cloneNode(true);
      clone.querySelectorAll(".as-frei-tippt").forEach((node) => node.classList.remove("as-frei-tippt"));
      clone.querySelectorAll(".as-pruef-feld, .is-angesprungen").forEach((node) => {
        node.classList.remove("as-pruef-feld", "is-angesprungen");
        node.removeAttribute("title");
      });
      // Der gespeicherte Stand traegt die freien Aenderungen als Liste mit,
      // damit das naechste Oeffnen sie wieder anwendet. Die Datei fuer den
      // Kunden bekommt keinen Vermerk.
      const model = modelByUid(stage.getAttribute("data-uid"));
      const liste = model?.frei || {};
      if (!opts.fuerDatei && (state.ciFrei || Object.keys(liste).length)) {
        clone.setAttribute("data-as-frei", JSON.stringify({ v: 1, an: state.ciFrei, el: serialisiereAenderungen(liste) }));
      }
      if (isMemo) syncMemoLinks(clone);
      clone.removeAttribute("style");
      clone.removeAttribute("data-stage");
      clone.querySelectorAll("[data-as-chrome]").forEach((node) => node.remove());
      clone.querySelectorAll("[contenteditable]").forEach((node) => {
        node.removeAttribute("contenteditable");
        node.removeAttribute("spellcheck");
      });
      clone.querySelectorAll("[data-ph]").forEach((node) => node.removeAttribute("data-ph"));
      // Die gemessene Ausgangsgröße ist Werkzeug, nicht Inhalt. Die daraus
      // errechnete Schriftgröße bleibt als style am Element.
      clone.querySelectorAll("[data-as-font]").forEach((node) => node.removeAttribute("data-as-font"));
      clone.querySelectorAll(".em-page.is-off").forEach((node) => node.classList.remove("is-off"));
      if (clone.classList.contains("as-stage--memo")) clone.style.height = "auto";
      return clone.outerHTML;
    });
  }

  function exportDocument(opts = {}) {
    const stages = exportStages(opts).join("\n");
    const title = isMemo ? "Ansprache" : "LinkedIn-Asset";
    const post = !isMemo && state.postText.trim()
      ? `\n<!-- Caption\n${state.postText.replace(/--+>/g, "-->")}\n-->`
      : "";
    const css = isMemo
      ? `${MEMO_TEMPLATE_CSS}\n${STAGE_CSS}`
      : `${ASSET_TEMPLATE_CSS}\n${ASSET_LAYOUT_CSS}\n${STIL_CSS}\n${STAGE_CSS}`;
    const printBreak = isMemo
      ? `.as-stage--memo{break-after:auto; page-break-after:auto;} .as-stage--memo .em-page{break-after:page; page-break-after:always;} .as-stage--memo .em-page:last-child{break-after:auto; page-break-after:auto;}`
      : `.as-stage{break-after:page; page-break-after:always;} .as-stage:last-of-type{break-after:auto; page-break-after:auto;}`;
    return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
<style>
html,body{margin:0;padding:0;}
body{background:#eef2f7; padding:24px;}
#as-overlay{display:flex; flex-direction:column; align-items:center; gap:24px;}
@media print{body{background:#fff; padding:0;} #as-overlay{gap:0;}}
@page{${isMemo ? "size:A4; margin:0;" : "size:1080px 1350px; margin:0;"}}
@media print{${printBreak}}
${css}
</style>
</head>
<body>
<main id="as-overlay">
${stages}${post}
</main>
</body>
</html>`;
  }

  function memoOutputReady() {
    if (!isMemo) return true;
    const pages = passeUndPruefeMemo();
    if (pages.length) {
      showSaveHint(`Seite ${pages.join(", ")} läuft über den Rahmen. Text kürzen, dann exportieren.`);
      return false;
    }
    const kpis = pages.kpis || [];
    if (kpis.length) {
      showSaveHint(`Kennzahl ${kpis.join(", ")} ist zu breit und steht kleiner als die daneben. Kürzer schreiben, sonst fällt es im Dokument auf.`);
    }
    return true;
  }

  /**
   * data:-Bild als Datei speichern. Dekodiert selbst statt per fetch: die CSP
   * des Signal Layer erlaubt connect-src data: nicht. Gespeichert wird ueber
   * eine Blob-Adresse wie beim HTML-Download, denn Chrome verwirft
   * data:-Downloads im Intranet-iframe. In der Mac-App reicht der Wrapper
   * Blob-Downloads ueber denselben Weg wie das HTML.
   */
  function ladeBildHerunter(src, name) {
    const treffer = /^data:(image\/[a-z+]+);base64,(.+)$/.exec(src);
    if (!treffer) throw new Error("kein Bild");
    const roh = atob(treffer[2]);
    const bytes = new Uint8Array(roh.length);
    for (let i = 0; i < roh.length; i += 1) bytes[i] = roh.charCodeAt(i);
    const blob = new Blob([bytes], { type: treffer[1] });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${name}.${treffer[1] === "image/png" ? "png" : "jpg"}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function download(bestaetigt = false) {
    harvest();
    if (!memoOutputReady()) return;
    if (state.ciFrei && !bestaetigt) {
      mitCiBestaetigung("download", () => download(true));
      return;
    }
    const doc = exportDocument({ fuerDatei: true });
    const blob = new Blob([doc], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `${isMemo ? "executive-memo" : "linkedin-asset"}-${stamp}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function showSaveHint(text) {
    const hint = shell.querySelector("[data-savehint]");
    if (hint) hint.textContent = text;
  }

  /** Vor dem Speichern einmal nach der Ownerschaft fragen. */
  function onSaveClick() {
    if (state.assetId && !state.owned) {
      ownOverlay.hidden = false;
      return;
    }
    void save();
  }

  async function save() {
    if (state.nurLesen) return;
    harvest();
    if (!state.assetId) {
      showSaveHint("Kein gespeicherter Entwurf vorhanden. Bitte den Entwurf neu erzeugen.");
      return;
    }
    const ueber = kachelUeberlauf();
    if (ueber.length) {
      showSaveHint(isMemo
        ? `Seite ${ueber.join(", ")} läuft über den Rahmen. Text kürzen, dann speichern.`
        : `Folie ${ueber.join(", ")} läuft über den Rahmen (1080 px). Text kürzen, dann speichern.`);
      return;
    }
    const doc = exportDocument();
    if (doc.length > SAVE_LIMIT) {
      showSaveHint(`Der Entwurf ist mit ${doc.length.toLocaleString("de-DE")} Zeichen zu groß. Grenze: ${SAVE_LIMIT.toLocaleString("de-DE")} Zeichen. Bitte Bilder entfernen oder verkleinern.`);
      return;
    }
    const button = shell.querySelector('[data-act="save"]');
    if (button) button.disabled = true;
    showSaveHint("Wird gespeichert.");
    try {
      await api("save_asset", { asset_id: state.assetId, edited_html: doc });
      // Die Caption steht sonst nur im HTML-Kommentar und waere beim naechsten Oeffnen weg.
      if (!isMemo) await api("save_caption", { asset_id: state.assetId, post_text: state.postText || "" }).catch(() => {});
      showSaveHint(`Gespeichert um ${new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr.`);
    } catch (err) {
      showSaveHint(err && err.message ? String(err.message) : "Speichern fehlgeschlagen.");
    } finally {
      if (button) button.disabled = false;
    }
  }

  const KANAL_NAMEN = { mail: "Mail", linkedin: "LinkedIn" };

  function versandText(versand) {
    const kanal = versand.channel === "sonstiges" ? String(versand.channel_other || "Sonstiges") : (KANAL_NAMEN[versand.channel] || "");
    const [jahr, monat, tag] = String(versand.sent_on || "").split("-");
    return `Abgeschickt · ${kanal} · ${tag}.${monat}.${jahr}`;
  }

  function heuteIso() {
    return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
  }

  let absenderListe = null;
  const sendWahl = { kanal: "mail", datum: "", von: "", monat: "" };
  const KANAELE = [["mail", "Mail", "fa-regular fa-envelope"], ["linkedin", "LinkedIn", "fa-brands fa-linkedin"], ["sonstiges", "Sonstiges", "fa-solid fa-ellipsis"]];
  const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

  function avatarHtml(person) {
    const initialen = String(person?.name || "R").split(/\s+/).filter(Boolean).slice(0, 2).map((teil) => teil[0]).join("").toLocaleUpperCase("de");
    return person?.avatar_url
      ? `<img class="as-send-ava" src="${esc(person.avatar_url)}" alt="" referrerpolicy="no-referrer">`
      : `<span class="as-send-ava" aria-hidden="true">${esc(initialen)}</span>`;
  }

  function datumDe(iso) {
    const [jahr, monat, tag] = String(iso || "").split("-");
    return tag ? `${tag}.${monat}.${jahr}` : "";
  }

  /** Kalender im ROOTS-Stil: Monatsraster, Zukunft gesperrt. */
  function kalenderHtml() {
    const [jahr, monat] = sendWahl.monat.split("-").map(Number);
    const heute = heuteIso();
    const ersterWochentag = (new Date(jahr, monat - 1, 1).getDay() + 6) % 7;
    const tage = new Date(jahr, monat, 0).getDate();
    const zellen = [];
    for (let i = 0; i < ersterWochentag; i++) zellen.push("<span></span>");
    for (let tag = 1; tag <= tage; tag++) {
      const iso = `${jahr}-${String(monat).padStart(2, "0")}-${String(tag).padStart(2, "0")}`;
      const klasse = [iso === sendWahl.datum ? "is-active" : "", iso === heute ? "is-heute" : ""].filter(Boolean).join(" ");
      zellen.push(`<button type="button" data-send-tag="${iso}" class="${klasse}"${iso > heute ? " disabled" : ""}>${tag}</button>`);
    }
    const naechsterGesperrt = `${jahr}-${String(monat).padStart(2, "0")}` >= heute.slice(0, 7);
    return `<div class="as-kal-kopf"><button type="button" data-send-monat="-1" aria-label="Voriger Monat"><i class="fa-solid fa-chevron-left"></i></button><span>${MONATE[monat - 1]} ${jahr}</span><button type="button" data-send-monat="1" aria-label="Nächster Monat"${naechsterGesperrt ? " disabled" : ""}><i class="fa-solid fa-chevron-right"></i></button></div>
      <div class="as-kal-raster">${["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((t) => `<small>${t}</small>`).join("")}${zellen.join("")}</div>`;
  }

  function zeichneVersand() {
    const q = (sel) => sendOverlay.querySelector(sel);
    const kanal = KANAELE.find(([wert]) => wert === sendWahl.kanal) || KANAELE[0];
    q('[data-send-wert="kanal"]').innerHTML = `<i class="${kanal[2]}"></i>${esc(kanal[1])}`;
    q('[data-send-liste="kanal"]').innerHTML = KANAELE.map(([wert, name, icon]) =>
      `<button type="button" class="as-ddrow${wert === sendWahl.kanal ? " is-active" : ""}" data-send-kanal="${wert}"><i class="${icon}"></i>${esc(name)}</button>`).join("");
    q("[data-send-frei-feld]").hidden = sendWahl.kanal !== "sonstiges";
    q('[data-send-wert="datum"]').textContent = datumDe(sendWahl.datum);
    q('[data-send-liste="datum"]').innerHTML = kalenderHtml();
    const personen = absenderListe?.senders || [];
    const gewaehlt = personen.find((person) => person.id === sendWahl.von);
    q('[data-send-wert="von"]').innerHTML = gewaehlt ? `${avatarHtml(gewaehlt)}${esc(gewaehlt.name)}` : "Bitte wählen";
    q('[data-send-liste="von"]').innerHTML = personen.map((person) =>
      `<button type="button" class="as-ddrow${person.id === sendWahl.von ? " is-active" : ""}" data-send-von="${esc(person.id)}">${avatarHtml(person)}${esc(person.name)}</button>`).join("");
  }

  function schliesseVersandListen(ausser = "") {
    sendOverlay.querySelectorAll("[data-send-dd]").forEach((dd) => {
      const offen = dd.getAttribute("data-send-dd") === ausser && !dd.classList.contains("is-open");
      dd.classList.toggle("is-open", offen);
      dd.querySelector(".as-ddhead").setAttribute("aria-expanded", String(offen));
    });
  }

  on(sendOverlay, "click", (event) => {
    const ziel = event.target.closest("[data-send-toggle],[data-send-kanal],[data-send-von],[data-send-tag],[data-send-monat]");
    if (!ziel) {
      if (!event.target.closest("[data-send-dd]")) schliesseVersandListen();
      return;
    }
    if (ziel.hasAttribute("data-send-toggle")) { schliesseVersandListen(ziel.getAttribute("data-send-toggle")); return; }
    if (ziel.hasAttribute("data-send-monat")) {
      const [jahr, monat] = sendWahl.monat.split("-").map(Number);
      const neu = new Date(jahr, monat - 1 + Number(ziel.getAttribute("data-send-monat")), 1);
      sendWahl.monat = `${neu.getFullYear()}-${String(neu.getMonth() + 1).padStart(2, "0")}`;
      sendOverlay.querySelector('[data-send-liste="datum"]').innerHTML = kalenderHtml();
      return;
    }
    if (ziel.hasAttribute("data-send-kanal")) sendWahl.kanal = ziel.getAttribute("data-send-kanal");
    if (ziel.hasAttribute("data-send-von")) sendWahl.von = ziel.getAttribute("data-send-von");
    if (ziel.hasAttribute("data-send-tag")) sendWahl.datum = ziel.getAttribute("data-send-tag");
    schliesseVersandListen();
    zeichneVersand();
    if (sendWahl.kanal === "sonstiges" && ziel.hasAttribute("data-send-kanal")) sendOverlay.querySelector("[data-send-frei]").focus();
  });

  /** Dialog oeffnen, vorhandene Angaben oder Vorbelegung eintragen. */
  async function oeffneVersand() {
    if (!state.assetId) return;
    const q = (sel) => sendOverlay.querySelector(sel);
    q("[data-send-fehler]").textContent = "";
    if (!absenderListe) {
      try {
        absenderListe = await api("list_memo_senders", {});
      } catch (err) {
        showSaveHint(err && err.message ? String(err.message) : "Nutzerliste konnte nicht geladen werden.");
        return;
      }
    }
    const v = state.memoSend;
    sendWahl.kanal = v ? v.channel : "mail";
    sendWahl.datum = v ? v.sent_on : heuteIso();
    sendWahl.monat = sendWahl.datum.slice(0, 7);
    sendWahl.von = v ? v.sent_by : (absenderListe.default_sender_id || "");
    q("[data-send-frei]").value = v && v.channel === "sonstiges" ? String(v.channel_other || "") : "";
    q("[data-send-empfaenger]").value = v ? String(v.recipient || "") : "";
    q("[data-send-weg]").hidden = !v;
    schliesseVersandListen();
    zeichneVersand();
    sendOverlay.hidden = false;
    q("[data-send-empfaenger]").focus();
  }

  async function speichereVersand() {
    const q = (sel) => sendOverlay.querySelector(sel);
    const angaben = {
      asset_id: state.assetId,
      channel: sendWahl.kanal,
      channel_other: q("[data-send-frei]").value.trim(),
      sent_on: sendWahl.datum,
      recipient: q("[data-send-empfaenger]").value.trim(),
      sent_by: sendWahl.von,
    };
    const fehlt = angaben.channel === "sonstiges" && !angaben.channel_other ? "Bitte den Kanal angeben."
      : !angaben.sent_on ? "Bitte das Datum angeben."
      : angaben.sent_on > heuteIso() ? "Das Datum liegt in der Zukunft."
      : !angaben.recipient ? "Bitte den Empfänger angeben."
      : !angaben.sent_by ? "Bitte angeben, wer es abgeschickt hat."
      : "";
    if (fehlt) { q("[data-send-fehler]").textContent = fehlt; return; }
    const knopf = q('[data-act="send-ok"]');
    knopf.disabled = true;
    try {
      const antwort = await api("mark_memo_sent", angaben);
      state.memoSend = antwort?.memo_send || null;
      sendOverlay.hidden = true;
      render();
    } catch (err) {
      q("[data-send-fehler]").textContent = err && err.message ? String(err.message) : "Speichern fehlgeschlagen.";
    } finally {
      knopf.disabled = false;
    }
  }

  async function entferneVersand() {
    const q = (sel) => sendOverlay.querySelector(sel);
    try {
      await api("unmark_memo_sent", { asset_id: state.assetId });
      state.memoSend = null;
      sendOverlay.hidden = true;
      render();
    } catch (err) {
      q("[data-send-fehler]").textContent = err && err.message ? String(err.message) : "Entfernen fehlgeschlagen.";
    }
  }

  /** Entwurf uebernehmen oder wieder freigeben. */
  async function uebernehmen() {
    if (!state.assetId) return;
    const knopf = shell.querySelector('[data-act="own"]');
    if (knopf) knopf.disabled = true;
    try {
      const antwort = await api("set_asset_owner", { asset_id: state.assetId, owned: !state.owned });
      state.owned = Boolean(antwort?.asset?.owner_id);
      showSaveHint(state.owned ? "Der Entwurf laeuft jetzt auf deinen Namen." : "Der Entwurf hat keinen Verantwortlichen mehr.");
      render();
    } catch (err) {
      showSaveHint(err && err.message ? String(err.message) : "Übernehmen fehlgeschlagen.");
    } finally {
      if (knopf) knopf.disabled = false;
    }
  }

  /**
   * Caption so, wie LinkedIn sie braucht: reiner Text, Fett als Unicode,
   * keine Markdown-Reste, Absaetze mit genau einer Leerzeile, keine
   * unsichtbaren Zeichen und kein Leerraum am Zeilenende.
   */
  function linkedinFertig(roh) {
    let text = sterneZuFett(String(roh || ""))
      .replace(/\r\n?/g, "\n")
      .replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")
      .replace(/\u00A0/g, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/?(?:b|strong|i|em|u|p|div|span)[^>]*>/gi, "")
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/^\s*[-*]\s+/gm, "• ")
      .replace(/__([^_\n]+)__/g, (_, inhalt) => fmtText(inhalt, "fett"))
      .replace(/[ \t]+$/gm, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    return text.normalize("NFC").slice(0, 3000);
  }

  async function copyPost() {
    const text = linkedinFertig(state.postText);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      showSaveHint("Caption kopiert.");
      notify?.("Caption für LinkedIn kopiert.");
    } catch (_) {
      // Ohne Zwischenablage-Recht ueber ein kurzes, unsichtbares Feld.
      const feld = document.createElement("textarea");
      feld.value = text; feld.style.position = "fixed"; feld.style.opacity = "0";
      document.body.appendChild(feld); feld.select();
      try { document.execCommand("copy"); showSaveHint("Caption kopiert."); } catch (__) { /* nichts weiter */ }
      feld.remove();
    }
  }

  /* ── Slides umbauen ── */

  function addSlide(after = state.slides.length - 1) {
    harvest();
    const fresh = normalizeSlide({
      variant: state.stage.theme === "dark" ? "A" : "B",
      footer_left: state.slides[0]?.footerLeft || state.chrome.footer_left || (state.chrome.custom ? "" : "ROOTS Consultants"),
    });
    state.slides.splice(after + 1, 0, fresh);
    state.prevIndex = after + 1;
    mountStages(true);
  }

  function duplicateSlide(id) {
    harvest();
    const index = state.slides.findIndex((slide) => slide.uid === id);
    if (index < 0) return;
    const copy = JSON.parse(JSON.stringify(state.slides[index]));
    copy.uid = uid();
    state.slides.splice(index + 1, 0, copy);
    state.prevIndex = index + 1;
    mountStages(true);
  }

  function removeSlide(id) {
    harvest();
    if (state.slides.length <= 1) return;
    state.slides = state.slides.filter((slide) => slide.uid !== id);
    mountStages(true);
  }

  function moveSlide(id, delta) {
    harvest();
    const index = state.slides.findIndex((slide) => slide.uid === id);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= state.slides.length) return;
    const [moved] = state.slides.splice(index, 1);
    state.slides.splice(target, 0, moved);
    mountStages(true);
  }

  function setVariant(id, variant) {
    harvest();
    const slide = state.slides.find((item) => item.uid === id);
    if (!slide || !VARIANT_KEYS.includes(variant)) return;
    slide.variant = variant;
    mountStages(true);
  }

  /* ── Ereignisse ── */

  function onClick(event) {
    zeigeStelleZu(event.target);
    const stageEl = event.target.closest("[data-stage]");
    const modeBtn = event.target.closest("[data-crop-mode]");
    if (modeBtn) {
      applyCropMode(modeBtn.getAttribute("data-crop-mode"));
      return;
    }
    const fmtFrei = event.target.closest("[data-fmt-free]");
    if (fmtFrei) {
      const feld = shell.querySelector('[data-free="caption_text"]');
      captionFormatieren(feld, fmtFrei.getAttribute("data-fmt-free"));
      if (feld) { state.answers.caption_text = feld.value; zeichneCaption(); aktualisiereSchreibhilfe("caption_text"); }
      return;
    }
    const fmtKnopf = event.target.closest("[data-fmt]");
    if (fmtKnopf) {
      if (state.nurLesen) return;
      state.postText = captionFormatieren(shell.querySelector("[data-post]"), fmtKnopf.getAttribute("data-fmt"));
      return;
    }
    const hit = event.target.closest("[data-act]");
    // Klick aufs Visual: Vollbild statt Seitenleiste (die oeffnet das i).
    if (!hit && stageEl && state.step !== "edit" && event.target.closest("[data-ki-bild]")) {
      toggleFullscreen();
      return;
    }
    // Ein leerer Bildplatz nimmt den Klick selbst: dort gibt es nur eines zu tun.
    // Im freien Modus waehlt der Klick den Platz aus, das Fenster oeffnet der Stift.
    if (!hit && stageEl && state.step === "edit" && !state.ciFrei) {
      const slot = event.target.closest("[data-imgslot]");
      const key = slot?.getAttribute("data-imgkey") || "";
      if (slot && !imageAt(modelByUid(stageEl.getAttribute("data-uid")), key).src) {
        pickImage(stageEl, key);
        return;
      }
    }
    if (!hit) return;
    const act = hit.getAttribute("data-act");
    if (state.nurLesen && !NUR_LESEN_ERLAUBT.has(act)) {
      return;
    }
    const frame = hit.closest("[data-uid]");
    const id = frame ? frame.getAttribute("data-uid") : null;

    if (act === "close") {
      // Direkt geoeffneter Entwurf (Content, Hintergrund-Meldung): zurueck
      // heisst zurueck dorthin, nicht in den Fragebogen.
      if (state.busy || state.direkt) { close(); return; }
      if (state.step !== "form") {
        state.step = "form";
        state.formTab = "form";
        state.error = "";
        render();
        return;
      }
      if (state.formTab === "drafts") {
        state.formTab = "form";
        render();
        draftsTaktStop();
        return;
      }
      close();
      return;
    }
    if (act === "generate") { void generate(); return; }
    if (act === "close-popup") {
      close();
      return;
    }
    if (act === "toggle-fs") { toggleFullscreen(); return; }
    if (act === "toggle-fs-tools") {
      overlay.classList.toggle("as-fs-tools-hidden"); updateFullscreenControls(); fitStages(); fitPreview(); return;
    }
    if (act === "toggle-fs-controls") {
      const collapsed = fsControls.classList.toggle("is-collapsed");
      hit.setAttribute("aria-expanded", String(!collapsed));
      hit.setAttribute("aria-label", collapsed ? "Vollbildleiste einblenden" : "Vollbildleiste einklappen"); return;
    }
    if (act === "fs-zoom-in") { setViewZoom(state.viewZoom * 1.2); return; }
    if (act === "fs-zoom-out") { setViewZoom(state.viewZoom / 1.2); return; }
    if (act === "fs-zoom-fit") { setViewZoom(1); return; }
    if (act === "leave-generate") { close(); return; }
    if (act === "cancel-generate") { void cancelGenerate(); return; }
    if (act === "to-form") {
      if (state.busy) {
        inDenHintergrund();
        state.leftRunning = true;
        state.cancelRequested = true;
        ladeTaktStop();
      }
      state.busy = false;
      state.step = "form";
      state.formTab = "form";
      state.error = "";
      render();
      draftsTaktStop();
      return;
    }
    if (act === "show-drafts") {
      if (state.busy) {
        inDenHintergrund();
        state.leftRunning = true;
        state.cancelRequested = true;
        ladeTaktStop();
      }
      state.busy = false;
      state.step = "form";
      state.formTab = "drafts";
      state.error = "";
      render();
      draftsTaktStart();
      return;
    }
    if (act === "open-draft") {
      const id = hit.getAttribute("data-id");
      if (id) void openDraft(id);
      return;
    }
    if (act === "ki-visual") { schliesseBildInfo(); void baueKiVisuals(); return; }
    if (act === "bild-info-zu") { schliesseBildInfo(); return; }
    if (act === "bildstil-wahl") {
      const id = hit.getAttribute("data-id");
      if (id === BILDSTIL_START || state.bildStilFrei?.has(id)) { state.answers.bild_stil = id; state.bildStilFrage = null; }
      else state.bildStilFrage = id;
      zeichneForm();
      return;
    }
    if (act === "bildstil-nein") { state.bildStilFrage = null; zeichneForm(); return; }
    if (act === "bildstil-ja") {
      const id = hit.getAttribute("data-id");
      state.bildStilFrei = new Set([...(state.bildStilFrei || []), id]);
      state.answers.bild_stil = id;
      state.bildStilFrage = null;
      zeichneForm();
      return;
    }
    if (act === "caption-mehr") { state.captionAuf = !state.captionAuf; zeichneCaption(); return; }
    if (act === "hilfe-toggle") {
      const key = hit.getAttribute("data-key");
      state.hilfeOffen = { ...(state.hilfeOffen || {}), [key]: !state.hilfeOffen?.[key] };
      hit.setAttribute("aria-expanded", String(state.hilfeOffen[key]));
      hit.nextElementSibling?.classList.toggle("is-offen", state.hilfeOffen[key]);
      return;
    }
    if (act === "caption-info") { oeffneCaptionInfo(); return; }
    if (act === "post-gross") { harvest(); state.postGross = !state.postGross; render(); return; }
    if (act === "ki-editor") { schliesseBildInfo(); kiEditorOeffnen(hit.getAttribute("data-ziel"), hit.hasAttribute("data-manuell")); return; }
    if (act === "bild-info") { oeffneBildInfo(state.slides[0]); return; }
    if (act === "ki-kennzeichen") { void schalteKiKennzeichen(); return; }
    if (act === "privat-bild-laden") {
      const src = privatBildSrc();
      if (!src) return;
      const name = `linkedin-bild-${new Date().toISOString().slice(0, 10)}`;
      const mitKennzeichen = state.slides[0]?.ki_bild_meta?.ki_kennzeichen?.an === true;
      (mitKennzeichen ? mitKiKennzeichen(src) : Promise.resolve(src))
        .then((fertig) => ladeBildHerunter(fertig, name))
        .catch(() => notify?.("Das Visual konnte nicht heruntergeladen werden.", "err"));
      return;
    }
    if (act === "own") {
      void uebernehmen();
      return;
    }
    if (act === "send") { void oeffneVersand(); return; }
    if (act === "send-abbrechen") { sendOverlay.hidden = true; return; }
    if (act === "send-ok") { void speichereVersand(); return; }
    if (act === "send-weg") { void entferneVersand(); return; }
    if (act === "form-img-pick") {
      pickFormImage(hit.getAttribute("data-imgkey") || "image");
      return;
    }
    if (act === "to-draft") { harvest(); state.step = "draft"; render(); return; }
    if (act === "to-edit") { state.step = "edit"; render(); return; }
    if (act === "slide-add") { addSlide(); return; }
    if (act === "slide-copy") { duplicateSlide(id); return; }
    if (act === "slide-del") { removeSlide(id); return; }
    if (act === "slide-up") { moveSlide(id, -1); return; }
    if (act === "slide-down") { moveSlide(id, 1); return; }
    if (act === "step-open") {
      readForm();
      setzeSchritt(hit.getAttribute("data-key") || "");
      zeichneForm();
      return;
    }
    if (act === "memo-schaerfen") {
      void schaerfeMemoFeld(hit.getAttribute("data-key") || "", hit);
      return;
    }
    if (act === "memo-abschnitt") {
      void schreibeMemoAbschnitt(hit.getAttribute("data-key") || "", hit);
      return;
    }
    if (act === "memo-vorschlag-an" || act === "memo-vorschlag-weg") {
      const kasten = hit.closest("[data-memovorschlag]");
      const key = kasten?.getAttribute("data-memovorschlag") || "";
      if (act === "memo-vorschlag-an") {
        const box = shell.querySelector(`[data-memofeld="${CSS.escape(key)}"]`);
        const text = kasten?.querySelector("[data-memovs]")?.textContent || "";
        if (box && text) {
          box.value = text;
          memoFeldGetippt(box);
        }
      }
      if (kasten) kasten.innerHTML = "";
      return;
    }
    if (act === "memo-luecken-ok") {
      state.memoLueckenOk = true;
      readForm();
      setzeSchritt(naechsterSchritt());
      zeichneForm();
      return;
    }
    if (act === "memo-luecken-zurueck") {
      shell.querySelector("[data-memoluecken]")?.remove();
      shell.querySelector("[data-memofeld].is-missing")?.focus();
      return;
    }
    if (act === "step-next") {
      readForm();
      const fragen = aktiveFragen();
      const offen = fragen[schrittIndex(fragen)];
      if (offen && !frageErledigt(offen)) return;
      if (offen?.art === "memo-pages" && !state.memoLueckenOk && zeigeMemoLuecken(offen)) return;
      state.memoLueckenOk = false;
      setzeSchritt(naechsterSchritt());
      zeichneForm();
      return;
    }
    if (act === "step-back") {
      readForm();
      setzeSchritt(vorherigerSchritt());
      zeichneForm();
      return;
    }
    if (act === "pick-design") {
      state.answers.design = hit.getAttribute("data-value") || "";
      synchronisiereDesign();
      zeichneForm();
      return;
    }
    if (act === "open-tone") { oeffneEinstellungen("tone"); return; }
    if (act === "open-designs") { oeffneEinstellungen("design"); return; }
    if (act === "toggle-layout") { state.ddOffen = !state.ddOffen; zeichneForm(); return; }
    if (act === "toggle-frame") { state.ddOffen = !state.ddOffen; zeichneForm(); return; }
    if (act === "toggle-arten") { state.multiOffen = !state.multiOffen; zeichneForm(); return; }
    if (act === "prev-back" || act === "prev-fwd") {
      const anzahl = blaetterAnzahl();
      const richtung = act === "prev-fwd" ? 1 : -1;
      state.prevIndex = (state.prevIndex + richtung + anzahl) % anzahl;
      const box = shell.querySelector("[data-livepreview]");
      if (box) {
        erneuereVorschau();
        fitPreview();
        return;
      }
      zeigeAktiveFolie();
      aktualisiereBlaetterLabel();
      fitStages();
      return;
    }
    if (act === "frame-pick") {
      const wert = hit.getAttribute("data-value");
      const rolle = SLIDE_ROLE[wert];
      if (!wert || !rolle || LOOK[wert] !== state.answers.look) return;
      const cover = rolle === "cover" ? wert : state.answers.slide_cover;
      const ende = rolle === "end" ? wert : state.answers.slide_end;
      setzeManuelleFolien(cover, inhaltsArten(), ende);
      state.prevIndex = rolle === "cover" ? 0 : Math.max(0, gewaehlteArten().length - 1);
      state.ddOffen = false;
      const fragen = aktiveFragen();
      const offen = fragen[schrittIndex(fragen)];
      if (offen?.art === "frame" && frageErledigt(offen)) setzeSchritt(naechsterSchritt());
      zeichneForm();
      return;
    }
    if (act === "content-add") {
      const wert = hit.getAttribute("data-value");
      const inhalte = inhaltsArten();
      if (!wert || SLIDE_ROLE[wert] || LOOK[wert] !== state.answers.look || inhalte.length >= LINKEDIN_DOCUMENT_PAGE_MAX - 2) return;
      inhalte.push(wert);
      setzeManuelleFolien(state.answers.slide_cover, inhalte, state.answers.slide_end);
      state.prevIndex = inhalte.length;
      zeichneForm();
      return;
    }
    if (act === "content-remove" || act === "content-up" || act === "content-down") {
      const liste = inhaltsArten();
      const index = Number(hit.getAttribute("data-index"));
      if (!Number.isInteger(index) || index < 0 || index >= liste.length) return;
      if (act === "content-remove") liste.splice(index, 1);
      else {
        const delta = act === "content-up" ? -1 : 1;
        const ziel = index + delta;
        if (ziel < 0 || ziel >= liste.length) return;
        [liste[index], liste[ziel]] = [liste[ziel], liste[index]];
        state.prevIndex = ziel + 1;
      }
      setzeManuelleFolien(state.answers.slide_cover, liste, state.answers.slide_end);
      if (state.prevIndex >= gewaehlteArten().length) state.prevIndex = Math.max(0, gewaehlteArten().length - 1);
      zeichneForm();
      return;
    }
    if (act === "pick-layout") {
      state.answers.variant = hit.getAttribute("data-value");
      state.ddOffen = false;
      // Ein Layout beantwortet die Frage genauso wie eine Auswahl per Klick.
      if (state.stepKey === "variant") setzeSchritt(naechsterSchritt());
      zeichneForm();
      return;
    }
    if (act === "download") { download(); return; }
    if (act === "print") {
      harvest();
      if (memoOutputReady()) mitCiBestaetigung("print", () => { freiform.leere(); window.print(); });
      return;
    }
    if (act === "save") { onSaveClick(); return; }
    if (act === "own-skip") { ownOverlay.hidden = true; void save(); return; }
    if (act === "own-confirm") {
      ownOverlay.hidden = true;
      void (async () => { await uebernehmen(); await save(); })();
      return;
    }
    if (act === "copy-post") { copyPost(); return; }
    if (act === "crop-cancel") {
      cropOverlay.hidden = true;
      showCropEditor(false);
      return;
    }
    if (act === "crop-ok") { confirmCrop(); return; }
    if (act === "crop-browse") { browseCropFile(); return; }
    if (act === "crop-remove") { entferneCropBild(); return; }
    if (act === "pruef-geh") { gehZuPruefstelle(hit.getAttribute("data-feld") || ""); return; }
    if (act === "pruef-zu") {
      state.pruefZu = true;
      shell.querySelector("[data-stagearea] > .as-pruef")?.remove();
      return;
    }
    if ((act === "img-edit" || act === "img-pick") && stageEl) {
      pickImage(stageEl, hit.getAttribute("data-imgkey") || "image");
      return;
    }
    if (act === "ci-abbrechen") { schliesseCiDialog(false); return; }
    if (act === "ci-freigeben") { schliesseCiDialog(true); return; }
    if (act === "cidl-abbrechen") { ciDlOverlay.hidden = true; ciDlNach = null; return; }
    if (act === "cidl-ok") {
      const nach = ciDlNach;
      ciDlOverlay.hidden = true;
      ciDlNach = null;
      nach?.();
      return;
    }
  }

  function onChange(event) {
    const hit = event.target.closest("[data-act]");
    if (hit && hit.getAttribute("data-act") === "variant") {
      const frame = hit.closest("[data-uid]");
      setVariant(frame ? frame.getAttribute("data-uid") : null, hit.value);
      return;
    }
    // Der Fragebogen blendet Freitextfelder erst bei passender Wahl ein und
    // zeichnet die Vorschau neu, damit die Wahl sofort zu sehen ist.
    if (state.step === "form" && event.target.matches('input[type="radio"]')) {
      if (event.target.name === "as-caption") state.captionGewaehlt = true;
      readForm();
      const fragen = aktiveFragen();
      const offen = fragen[schrittIndex(fragen)];
      // Profilwechsel zieht die Vorlagenliste nach, sonst bliebe ein
      // ROOTS-Design im Privatprofil stehen.
      if (event.target.name === "as-profile") synchronisiereDesign();
      // Eine reine Auswahl beantwortet die Frage. Steht kein Freitext und keine
      // Mehrfachauswahl aus, ruecken wir von selbst eine Frage weiter.
      if (offen && event.target.name === `as-${offen.key}` && springtWeiter(offen)) {
        setzeSchritt(naechsterSchritt());
      }
      zeichneForm();
    }
  }

  function onInput(event) {
    // Wer eine markierte Stelle bearbeitet, hat den Hinweis gesehen.
    const markiert = event.target.closest?.(".as-pruef-feld");
    if (markiert) {
      state.pruefErledigt.add(markiert.getAttribute("data-field") || "");
      markiert.classList.remove("as-pruef-feld");
      markiert.removeAttribute("title");
      zeigePruefhinweise(shell.querySelector("[data-stagearea]"));
    }
    const ciHaken = event.target.closest?.("[data-ci-check], [data-cidl-check]");
    if (ciHaken) {
      const knopf = ciHaken.hasAttribute("data-ci-check")
        ? ciOverlay.querySelector("[data-ci-ok]")
        : ciDlOverlay.querySelector("[data-cidl-ok]");
      if (knopf) knopf.disabled = !ciHaken.checked;
      return;
    }
    const edited = event.target.closest?.('[data-field][contenteditable="true"]');
    if (isMemo && edited) {
      const path = edited.dataset.field;
      shell.querySelectorAll(`[data-stagearea] [data-field="${CSS.escape(path)}"]`).forEach((node) => {
        if (node !== edited) node.innerHTML = sanitizeFragment(edited.innerHTML);
      });
      syncMemoLinks(shell.querySelector("[data-stagearea]"));
      return;
    }
    if (state.step !== "form") return;
    const memofeld = event.target.closest?.("[data-memofeld]");
    if (memofeld) {
      memoFeldGetippt(memofeld);
      return;
    }
    const bench = event.target.closest?.("[data-bench]");
    if (bench) {
      const key = bench.getAttribute("data-bench") || "";
      const [i, teil] = key.split("-");
      if (teil) state.answers[`bench_${i}_${teil}`] = bench.value;
      const weiterBench = shell.querySelector('[data-act="step-next"]');
      const fragenB = aktiveFragen();
      const offenB = fragenB[schrittIndex(fragenB)];
      if (weiterBench && offenB) weiterBench.disabled = !frageErledigt(offenB);
      clearTimeout(memoVorschauTimer);
      memoVorschauTimer = setTimeout(() => { erneuereVorschau(); fitPreview(); }, 450);
      return;
    }
    const free = event.target.closest?.("[data-free]");
    if (!free) return;
    // Nur die Vorschau, nicht das Formular: sonst verliert das Feld den Fokus.
    readForm();
    const fragen = aktiveFragen();
    const offen = fragen[schrittIndex(fragen)];
    const weiter = shell.querySelector('[data-act="step-next"]');
    if (weiter && offen) weiter.disabled = !frageErledigt(offen);
    if (free.getAttribute("data-free") === "slide_count_text") {
      const host = shell.querySelector("[data-carousel-guidance-host]");
      if (host) host.innerHTML = carouselEmpfehlungHtml(carouselRequestedSlides(state.answers));
    }
    if (free.getAttribute("data-free") === "company_text") {
      const node = shell.querySelector('[data-livepreview] [data-field="title"]');
      if (node) node.textContent = previewMemoTitle(state.answers, company);
    }
    if (free.getAttribute("data-free") === "caption_text") zeichneCaption();
    aktualisiereSchreibhilfe(free.getAttribute("data-free"));
  }

  /**
   * Einen ganzen Abschnitt vom Modell schreiben lassen. Fuer den Fall, dass
   * jemand den Inhalt selbst vorgibt und eine Seite trotzdem von der KI will:
   * dasselbe Ergebnis wie beim vollen Entwurf, nur fuer diese eine Seite.
   * Was schon dasteht, wird nicht heimlich ersetzt, sondern erst auf Zuruf.
   */
  async function schreibeMemoAbschnitt(id, knopf) {
    const abschnitt = memoAbschnitt(id);
    const kasten = shell.querySelector(`[data-memovorschlag="${CSS.escape(id)}"]`);
    if (!abschnitt || !kasten || knopf.disabled) return;
    knopf.disabled = true;
    kasten.innerHTML = `<div class="as-mf-vorschlag is-laedt"><span class="as-mf-vs-balken"></span></div>`;
    try {
      const antwort = await api("draft_memo_section", {
        section: id,
        company: state.answers.company || signal?.company || "",
        signal: [signal?.headline_de, signal?.why_de].filter(Boolean).join(" "),
        fields: memoFelderRoh(),
      });
      const felder = antwort && typeof antwort.fields === "object" ? antwort.fields : {};
      const geschrieben = [];
      for (const feld of abschnitt.fields) {
        const wert = String(felder[feld.key] || "").trim();
        if (!wert) continue;
        const box = shell.querySelector(`[data-memofeld="${CSS.escape(feld.key)}"]`);
        if (!box) continue;
        box.value = wert;
        memoFeldGetippt(box);
        geschrieben.push(feld.key);
      }
      if (!geschrieben.length) throw new Error("Das Modell hat nichts zurückgegeben.");
      kasten.innerHTML = "";
    } catch (fehler) {
      kasten.innerHTML = `<div class="as-mf-vorschlag">${esc(String(fehler?.message || fehler))}
        <span class="as-mf-vs-tasten"><button type="button" data-act="memo-vorschlag-weg">Schliessen</button></span>
      </div>`;
    } finally {
      knopf.disabled = false;
    }
  }

  /**
   * Ein einzelnes Feld gegen den Vertrag schaerfen lassen. Der Fragebogen
   * zaehlt Woerter und faerbt den Rahmen rot, konnte aber bisher nichts daran
   * aendern; dieselbe Arbeit macht das Modell auf dem anderen Weg laengst.
   * Das Ergebnis steht als Vorschlag darunter, ersetzt wird nichts von selbst.
   */
  async function schaerfeMemoFeld(key, knopf) {
    const box = shell.querySelector(`[data-memofeld="${CSS.escape(key)}"]`);
    const kasten = shell.querySelector(`[data-memovorschlag="${CSS.escape(key)}"]`);
    if (!box || !kasten || knopf.disabled) return;
    knopf.disabled = true;
    kasten.innerHTML = `<div class="as-mf-vorschlag is-laedt"><span class="as-mf-vs-balken"></span></div>`;
    try {
      const abschnitt = MEMO_SECTIONS.find((s) => s.fields.some((f) => f.key === key));
      const nachbarn = {};
      for (const feld of abschnitt?.fields || []) {
        if (feld.key === key) continue;
        const wert = memoFeldWert(feld.key);
        if (wert) nachbarn[feld.key] = wert;
      }
      const antwort = await api("sharpen_memo_field", {
        key,
        value: box.value,
        company: state.answers.company || signal?.company || "",
        signal: [signal?.headline_de, signal?.why_de].filter(Boolean).join(" "),
        neighbours: nachbarn,
      });
      const text = String(antwort?.text || "").trim();
      if (!text) throw new Error("Das Modell hat nichts zurückgegeben.");
      kasten.innerHTML = `<div class="as-mf-vorschlag">
        <span data-memovs>${esc(text)}</span>
        <span class="as-mf-vs-tasten">
          <button type="button" data-act="memo-vorschlag-an">Übernehmen</button>
          <button type="button" data-act="memo-vorschlag-weg">Verwerfen</button>
        </span>
      </div>`;
    } catch (fehler) {
      kasten.innerHTML = `<div class="as-mf-vorschlag">${esc(String(fehler?.message || fehler))}
        <span class="as-mf-vs-tasten"><button type="button" data-act="memo-vorschlag-weg">Schliessen</button></span>
      </div>`;
    } finally {
      knopf.disabled = false;
    }
  }

  /**
   * Ein Memo-Feld wurde getippt. Drei Dinge zugleich, ohne das Formular neu zu
   * zeichnen: der Text landet in der Vorschau, die Schreibhilfe rechnet mit,
   * und der Abschnitt meldet, ob er noch gegen seinen Vertrag laeuft. Ein
   * Neuzeichnen wuerde die Schreibmarke aus dem Feld werfen.
   */
  function memoFeldGetippt(box) {
    const key = box.getAttribute("data-memofeld") || "";
    state.answers[`memo_${key}`] = box.value;
    const pfad = memoFieldPath(key);
    const ziel = pfad ? shell.querySelector(`[data-livepreview] [data-field="${CSS.escape(pfad)}"]`) : null;
    if (ziel && box.value.trim()) {
      ziel.textContent = box.value;
      ziel.classList.remove("as-mf-ziel");
      // Neu anstossen: ohne den Reflow startet dieselbe Animation nicht erneut.
      void ziel.offsetWidth;
      ziel.classList.add("as-mf-ziel");
    }
    const hilfe = shell.querySelector(`[data-memoguide="${CSS.escape(key)}"]`);
    if (hilfe) hilfe.innerHTML = guideMarkup(memoFeldHinweise(key, box.value), esc);
    const rest = shell.querySelector(`[data-memorest="${CSS.escape(key)}"]`);
    if (rest) rest.innerHTML = restMarkup(memoFeld(key) || {}, box.value);
    const fragen = aktiveFragen();
    const offen = fragen[schrittIndex(fragen)];
    const weiter = shell.querySelector('[data-act="step-next"]');
    if (weiter && offen) weiter.disabled = !frageErledigt(offen);
    // Ein rot markiertes Feld wird wieder normal, sobald es passt.
    if (box.classList.contains("is-missing") && !memoFeldFehler(key, box.value)) {
      box.classList.remove("is-missing");
      const rest = memoLuecken(offen);
      const panel = shell.querySelector("[data-memoluecken]");
      if (panel && !rest.length) panel.remove();
    }
    // Ein geleertes Feld faellt auf den Platzhaltertext zurueck. Das sieht man
    // erst nach einem vollstaendigen Aufbau, deshalb hier verzoegert.
    clearTimeout(memoVorschauTimer);
    memoVorschauTimer = setTimeout(() => {
      if (state.step === "form") erneuereVorschau();
      fitPreview();
    }, 500);
  }
  let memoVorschauTimer = 0;

  function onKeyDown(event) {
    if (state.ki?.offen) return;
    const budgetDialog = overlay.querySelector(".as-budget-dialog[open]");
    if (budgetDialog) {
      if (event.key === "Escape") {
        event.preventDefault(); event.stopImmediatePropagation();
        budgetDialog.dispatchEvent(new Event("cancel", { cancelable: true }));
      }
      return;
    }
    if (event.key !== "Escape") {
      if (state.step !== "edit" || kontextmenue.offen()) return;
      if (!cropOverlay.hidden || !ownOverlay.hidden || !sendOverlay.hidden || !ciOverlay.hidden || !ciDlOverlay.hidden) return;
      const tippt = event.target?.isContentEditable || /^(input|textarea|select)$/i.test(event.target?.tagName || "");
      const mod = event.metaKey || event.ctrlKey;
      if (mod && !tippt && /^[zy]$/i.test(event.key)) {
        const wieder = event.key.toLowerCase() === "y" || event.shiftKey;
        if (wieder ? freiWiederholen() : freiRueckgaengig()) {
          event.preventDefault();
          event.stopPropagation();
        }
        return;
      }
      if (state.ciFrei && !mod && freiform.taste(event)) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }
    if (draftUsage.closeOpenPopover()) {
      event.stopPropagation();
      event.preventDefault();
      return;
    }
    // Ohne Stopp würde der Backdrop-Zweig der App das Artikel-Popup mitschließen.
    event.stopPropagation();
    event.preventDefault();
    // Das Menue schliesst sich selbst.
    if (kontextmenue.offen()) return;
    if (!ciDlOverlay.hidden) {
      ciDlOverlay.hidden = true;
      ciDlNach = null;
      return;
    }
    if (!ciOverlay.hidden) {
      schliesseCiDialog(false);
      return;
    }
    if (!ownOverlay.hidden) {
      ownOverlay.hidden = true;
      return;
    }
    if (!cropOverlay.hidden) {
      cropOverlay.hidden = true;
      return;
    }
    if (state.step === "edit" && state.ciFrei && freiform.taste(event)) return;
    if (overlay.classList.contains("as-fs-open")) {
      toggleFullscreen();
      return;
    }
    close();
  }

  let selectionFrame = 0;
  function onSelectionChange() {
    if (selectionFrame) return;
    selectionFrame = window.requestAnimationFrame(() => {
      selectionFrame = 0;
      updateFormatBar();
    });
  }

  function onDocMouseDown(event) {
    if (!fmtBar) return;
    if (fmtBar.contains(event.target)) return;
    if (event.target.closest?.("[data-ribbon]")) return;
    if (!editableOf(event.target)) fmtBar.setAttribute("data-open", "0");
  }

  function onStageWheel(event) {
    if (state.step !== "edit" && state.step !== "draft") return;
    if (!(event.ctrlKey || event.metaKey)) return;
    if (!event.target.closest?.("[data-stagearea]")) return;
    if (!cropOverlay.hidden) return;
    event.preventDefault();
    const faktor = event.deltaY < 0 ? 1.08 : 1 / 1.08;
    setViewZoom((state.viewZoom || 1) * faktor);
  }

  function on(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  }

  on(overlay, "click", onClick);
  // Nach der eigenen Auswertung darf das Ereignis die App nicht mehr erreichen.
  on(overlay, "click", (event) => event.stopPropagation());
  on(overlay, "change", onChange);
  // Wer ein gesperrtes CI-Element anfasst, bekommt den Hinweis und kann die
  // Bearbeitung freigeben. Felder und Bildplaetze bleiben wie sie sind.
  on(overlay, "pointerdown", (event) => {
    if (state.step !== "edit" || state.ciFrei || event.button !== 0) return;
    const stage = event.target.closest?.("[data-stage]");
    if (!stage || event.target.closest("[data-as-chrome], [data-field], [data-imgslot]")) return;
    const el = freiform.waehlbar(event.target, stage);
    if (!istCiElement(el)) return;
    event.preventDefault();
    const ziel = { uid: stage.getAttribute("data-uid") || "", pfad: pfadVon(el, stage) };
    oeffneCiDialog(() => freiform.stelleAuswahlHer([ziel]));
  }, true);
  on(overlay, "contextmenu", (event) => {
    if (state.step !== "edit" || state.ciFrei) return;
    const stage = event.target.closest?.("[data-stage]");
    if (!stage || event.target.closest("[data-as-chrome]")) return;
    event.preventDefault();
    zeigeKontextmenue(event, null, stage);
  });
  on(overlay, "input", onInput);
  // Zeigen genuegt: wer mit der Maus ueber einen Bildplatz faehrt, sieht in der
  // Vorschau sofort, welche Stelle gemeint ist.
  on(overlay, "pointerover", (event) => {
    if (event.target.closest?.("[data-imgkey], [data-bench], [data-memofeld]")) zeigeStelleZu(event.target);
  });
  on(overlay, "focusin", (event) => {
    const field = event.target.closest?.("[data-field]");
    if (field && field.getAttribute("contenteditable") === "true") lastField = field;
    zeigeStelleZu(event.target);
  });
  on(document, "keydown", onKeyDown, true);
  on(document, "selectionchange", onSelectionChange);
  on(document, "fullscreenchange", () => {
    if (!document.fullscreenElement) leaveFullscreen();
    else if (document.fullscreenElement === overlay) { fitPreview(); fitStages(); }
  });
  on(overlay, "wheel", onStageWheel, { passive: false });
  on(window, "resize", () => { fitStages(); fitPreview(); });
  // Ein Groessenwaechter statt einer einmaligen Messung: die Spalte kennt ihre
  // Breite erst nach dem Umbruch, und Schrift laedt spaeter nach.
  if (typeof ResizeObserver === "function") {
    const wachhund = new ResizeObserver(() => { fitPreview(); fitStages(); });
    wachhund.observe(overlay);
    cleanups.push(() => wachhund.disconnect());
  }
  on(document, "mousedown", onDocMouseDown, true);
  on(window, "resize", fitStages);

  /* ── Logo als Data-URI, damit der Download eigenständig bleibt ── */

  (async () => {
    try {
      const res = await fetch(new URL(LOGO_PATH, document.baseURI).href, { cache: "force-cache" });
      if (!res.ok) return;
      const blob = await res.blob();
      const dataUri = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Logo nicht lesbar"));
        reader.readAsDataURL(blob);
      });
      if (!dataUri) return;
      state.logo = dataUri;
      overlay.querySelectorAll(".as-lockup img").forEach((img) => { img.src = dataUri; });
    } catch (_) {
      // Bleibt der Pfad, funktioniert die Bühne in der App weiterhin.
    }
  })();

  /* ── Abbau ── */

  function close() {
    leaveFullscreen();
    if (document.fullscreenElement === overlay) void document.exitFullscreen().catch(() => {});
    if (state.busy) {
      state.leftRunning = true;
      inDenHintergrund();
    }
    laufendeEntwuerfeAnheften();
    state.cancelRequested = true;
    while (cleanups.length) {
      const off = cleanups.pop();
      try { off(); } catch (_) { /* ein gescheitertes Abmelden darf den Abbau nicht stoppen */ }
    }
    ladeTaktStop();
    draftsTaktStop();
    kontextmenue.schliesse();
    freiform.deaktiviere();
    if (selectionFrame) window.cancelAnimationFrame(selectionFrame);
    if (fmtBar) fmtBar.remove();
    fmtBar = null;
    sperrBeobachter?.disconnect();
    overlay.remove();
    if (!inHost) document.body.style.overflow = prevOverflow;
    openInstance = null;
  }

  render();
  // Mit assetId wird ein bestehender Entwurf geoeffnet - der Weg von einem
  // Gesicht auf der Artikelkarte zu genau dem Entwurf dieser Person.
  if (assetId) void openDraft(String(assetId));
  // Aus dem Artikel heraus interessiert zuerst, was es schon gibt - nicht ein
  // neuer Fragebogen.
  else if (showDrafts) { state.formTab = "drafts"; render(); }
  void ladeDrafts();
  void ladeToneOfVoice();
  void ladeDesignVorlagen();
  void ladeBildStile();
  void ladeToneBeispiel();
  openInstance = { close, lebt: () => overlay.isConnected };
  return openInstance;
}
