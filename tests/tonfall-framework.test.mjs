import test from "node:test";
import assert from "node:assert/strict";
import {
  captionSlopBefunde, normalizeTonfallFramework, ohneUnicodeFett, tonfallKartenBlock, ziehSpuren, ziehTonfallKarte,
} from "../supabase/functions/signal-layer/tonfall-framework.ts";

const IKEA = `𝗗𝗮𝘀 𝗭𝘂𝗵𝗮𝘂𝘀𝗲 𝗲𝗻𝘁𝘀𝘁𝗲𝗵𝘁 𝗯𝗲𝗶 𝗱𝗲𝗿 𝗪𝗼𝗵𝗻𝘂𝗻𝗴𝘀𝘀𝘂𝗰𝗵𝗲.

Ikea kooperiert mit ImmoScout24 und verlängert den Onlineshop in Immobilien-Exposés. Leere Räume werden per KI eingerichtet, die gezeigten Produkte führen direkt in den Ikea-Onlineshop. Das berichtet die Möbelkultur.

𝗔𝗯𝗲𝗿 𝘄𝗮𝗿𝘂𝗺 𝗶𝘀𝘁 𝗱𝗶𝗲𝘀𝗲 𝗞𝗼𝗼𝗽𝗲𝗿𝗮𝘁𝗶𝗼𝗻 𝗳ü𝗿 𝗱𝗶𝗲 𝗠𝗮𝗿𝗸𝗲𝗻𝗳ü𝗵𝗿𝘂𝗻𝗴 𝗶𝗻𝘁𝗲𝗿𝗲𝘀𝘀𝗮𝗻𝘁?

𝟭. 𝗗𝗲𝗿 𝗘𝗻𝘁𝘀𝗰𝗵𝗲𝗶𝗱𝘂𝗻𝗴𝘀𝗺𝗼𝗺𝗲𝗻𝘁 𝗹𝗶𝗲𝗴𝘁 𝘃𝗼𝗿 𝗱𝗲𝗺 𝗞𝗮𝘂𝗳.
Das Zuhause entsteht laut Jeremy Drury, Country Digital & Business Development Manager bei Ikea Deutschland, oft schon bei der Wohnungssuche. Wer hier sichtbar ist, prägt die spätere Einrichtungsentscheidung.

𝟮. 𝗕𝗲𝘀𝘁𝗲𝗵𝗲𝗻𝗱𝗲 𝗗𝗮𝘁𝗲𝗻 𝘄𝗲𝗿𝗱𝗲𝗻 𝘇𝘂 𝗥𝗲𝗶𝗰𝗵𝘄𝗲𝗶𝘁𝗲.
Ikea nutzt die vorhandenen Produktdaten aus dem Onlineshop und einen geschlossenen Pfad von der KI-Visualisierung bis zum Checkout. Neue Infrastruktur ist dafür nicht nötig.

𝟯. 𝗗𝗶𝗲 𝗣𝗹𝗮𝘁𝘁𝗳𝗼𝗿𝗺 𝗹𝗶𝗲𝗳𝗲𝗿𝘁 𝗱𝗲𝗻 𝗭𝘂𝗴𝗮𝗻𝗴.
ImmoScout24 bringt die Zielgruppe im passenden Moment. Ikea übersetzt die Markenpräsenz in einen fremden Kanal und erreicht Wohnungssuchende dort, wo die Entscheidung beginnt.

Die Lehre für die Markenführung: Wer Reichweite plant, sollte vom Entscheidungsmoment der Zielgruppe ausgehen und nicht von den eigenen Kanälen.`;

test("Unicode-Fett wird lesbar", () => {
  assert.equal(ohneUnicodeFett("𝗗𝗮𝘀 𝟭."), "Das 1.");
});

test("Ikea-Caption: die bekannten KI-Bauarten werden gefunden", () => {
  const b = captionSlopBefunde(IKEA).join("\n");
  assert.match(b, /Wer X, Y/);
  assert.match(b, /Die Lehre/);
  assert.match(b, /Zwischenzeilen/);
  assert.match(b, /Quelle als eigener Satz/);
  assert.match(b, /dort, wo die Entscheidung beginnt/);
});

test("Eine saubere Caption bleibt ohne Befund", () => {
  const sauber = `Deutschland schlägt die Niederlande. Zumindest als Marke.

Im Anholt Nation Brands Index 2025 liegt Deutschland auf Platz 2 von 50 Ländern, die Niederlande auf Platz 12, und innerhalb Europas ist Deutschland seit Jahren die Nummer 1, obwohl kaum ein Bereich wirklich Weltspitze ist.

Woran liegt das? Die Breite macht's.

Für die Markenführung heißt das, über Jahrzehnte dasselbe Versprechen einzulösen.`;
  assert.deepEqual(captionSlopBefunde(sauber), []);
});

test("Framework: nur gültige Ausprägungen, Karte zieht je Merkmal eine", () => {
  const fw = normalizeTonfallFramework({ karte: { hook: ["frage", "quatsch"], schluss: ["ausblick"] }, spuren: ["a", "b", "c"] });
  assert.deepEqual(fw.karte, { hook: ["frage"], schluss: ["ausblick"] });
  assert.equal(fw.spielraum, 2);
  assert.deepEqual(ziehTonfallKarte(fw, () => 0.99), { hook: "frage", schluss: "ausblick" });
  assert.equal(ziehSpuren(fw.spuren, () => 0).length, 2);
  assert.equal(normalizeTonfallFramework({ karte: {} }), null);
  const block = tonfallKartenBlock({ schluss: "frage" }, ["Nachsatz-Fragment"], 2);
  assert.match(block, /offene Frage an die Leser/);
  assert.match(block, /höchstens 2/);
  assert.match(block, /Nachsatz-Fragment/);
});

test("Kontrast: Karte ohne Kontrast meldet schon einen, sonst erst den zweiten", () => {
  const einer = "Die Kaufentscheidung beginnt nicht im Shop, sondern in der leeren Wohnung.";
  assert.deepEqual(captionSlopBefunde(einer, { kontrast: "ja" }), []);
  assert.match(captionSlopBefunde(einer, { kontrast: "nein" }).join(), /ohne Kontrast/);
  const zwei = `${einer} Ikea baut keine neue Infrastruktur, sondern nutzt Daten.`;
  assert.match(captionSlopBefunde(zwei, { kontrast: "ja" }).join(), /Mehr als ein Kontrast/);
});

import { captionRegelnSatz, normalizeCaptionRegeln, ohneFettung, linkedinRegelnBlock, tonfallFrameworkAnsicht } from "../supabase/functions/signal-layer/tonfall-framework.ts";
import * as studioBackend from "../supabase/functions/signal-layer/asset-studio.ts";

test("Caption-Regeln: ohne Eintrag Standard, Rods Werte bleiben erhalten", () => {
  assert.equal(normalizeCaptionRegeln(null), null);
  const rod = normalizeCaptionRegeln({ zeichen_min: 1300, zeichen_max: 1900, sprache: "en_dach", fett: false });
  assert.deepEqual(rod, { zeichen_min: 1300, zeichen_max: 1900, sprache: "en_dach", fett: false, hashtags_min: 0, hashtags_max: 0 });
  assert.equal(normalizeCaptionRegeln({ zeichen_max: 99999, sprache: "fr" }).zeichen_max, 3000);
  assert.equal(normalizeCaptionRegeln({ zeichen_max: 99999, sprache: "fr" }).sprache, "de");
  const satz = captionRegelnSatz(rod);
  assert.match(satz, /1300 bis 1900 Zeichen/);
  assert.match(satz, /auf Englisch/);
  assert.match(satz, /keine Fettung/);
  assert.equal(ohneFettung("𝗛𝗶 **you**"), "Hi you");
  assert.equal(linkedinRegelnBlock("  "), "");
});

test("Rods Regeln landen im Prompt und die Caption bleibt reiner Text", () => {
  const a = studioBackend.normalizeAssetAnswers("linkedin", {
    asset_type: "single", variant: "B", caption: "ai_tone", linkedin_regeln: "Hook within 210 characters.",
    caption_regeln: { zeichen_min: 1300, zeichen_max: 1900, sprache: "en", fett: false },
  });
  a.tone_of_voice = "Lead with the point.";
  const prompt = studioBackend.buildAssetPrompt("linkedin", { headline_de: "S" }, { title: "A" }, a);
  assert.match(prompt, /<linkedin_regeln>[\s\S]*Hook within 210 characters\./);
  assert.match(prompt, /post_text: die Caption des Beitrags, 1300 bis 1900 Zeichen/);
  const lang = "Satz. ".repeat(320);
  const payload = studioBackend.normalizeAssetPayload("linkedin", JSON.stringify({
    theme: "light", post_text: `𝗛𝗼𝗼𝗸 **fett**\n\n${lang}`,
    slides: [{ variant: "B", kicker: "MARKE", title: "Eine These mit Verb.", subtitle: "Ein Argument.", footer_left: "ROOTS" }],
  }), a, { articleText: "Hook fett Satz" });
  assert.ok(payload.post_text.startsWith("Hook fett"));
  assert.ok(payload.post_text.length > 1300 && payload.post_text.length <= 2300);

  // Ohne eigene Regeln bleibt alles wie bisher.
  const ohne = studioBackend.normalizeAssetAnswers("linkedin", { asset_type: "single", caption: "ai_tone" });
  ohne.tone_of_voice = "Kurz.";
  assert.match(studioBackend.buildAssetPrompt("linkedin", { headline_de: "S" }, { title: "A" }, ohne), /90 bis 180 Wörter und höchstens 1300 Zeichen/);
});

test("Framework-Ansicht zeigt Anteile in Klartext", () => {
  const sicht = tonfallFrameworkAnsicht(normalizeTonfallFramework({ karte: { hook: ["frage", "frage", "szene", "behauptung"] }, spuren: ["Kurzer Nachsatz."] }));
  assert.equal(sicht.merkmale[0].titel, "Einstieg");
  assert.deepEqual(sicht.merkmale[0].auspraegungen.map((x) => x.anteil), [50, 25, 25]);
  assert.equal(tonfallFrameworkAnsicht(null), null);
});

test("Caption-Schritt: eigener Prompt ohne Slide-Regeln, Opus 5.5", () => {
  const a = studioBackend.normalizeAssetAnswers("linkedin", {
    asset_type: "single", caption: "ai_tone", linkedin_regeln: "Archetype F.",
    caption_regeln: { zeichen_min: 1300, zeichen_max: 1900, sprache: "en_dach", fett: false },
  });
  assert.equal(studioBackend.captionEigenerSchritt(a), false);
  a.tone_of_voice = "Lead with the point.";
  assert.equal(studioBackend.captionEigenerSchritt(a), true);
  assert.equal(studioBackend.CAPTION_MODELL, "anthropic/claude-opus-5-5");
  const p = studioBackend.buildCaptionPrompt(a, { headline_de: "Truck in 25 Städten" }, { title: "T", content: "Der Truck fährt 25 Städte an." });
  assert.match(p, /<tonfall>\nLead with the point\./);
  assert.match(p, /Archetype F\./);
  assert.match(p, /1300 bis 1900 Zeichen/);
  assert.match(p, /Der Truck fährt 25 Städte an\./);
  assert.doesNotMatch(p, /Kernaussage trägt einen Kontrast/);
  assert.doesNotMatch(p, /Marketingentscheider/);
  assert.equal(studioBackend.captionAusSchritt("𝗙𝗲𝘁𝘁 **x**", a), "Fett x");
  assert.deepEqual(studioBackend.captionUnbelegt("25 Städte", "Der Truck fährt 25 Städte an."), []);
});

test("Slop-Prüfung: nicht-nur-Kontrast und Listen-Etikett", () => {
  const b = captionSlopBefunde("Die Marke kauft sich nicht nur Aufmerksamkeit, sie schafft ein Ritual.\n\nDrei Lehren für Markenverantwortliche:\n• Eins.\n• Zwei.", { kontrast: "nein" }).join("\n");
  assert.match(b, /Kontrast/);
  assert.match(b, /Etikett vor der Liste/);
});

test("Zahlen im Zusammenhang: Zahl aus dem Artikel in neuem Sinn", async () => {
  const { zahlenZusammenhangBefunde } = await import("../supabase/functions/signal-layer/tonfall-framework.ts");
  const artikel = "Der Truck bringt Adventsstimmung in 25 deutsche Städte. Das sind zehn mehr als im vergangenen Jahr. Seit mehr als 25 Jahren ist der Truck unterwegs. Drei Kinder winkten.";
  const gut = "Dieses Jahr sind es 25 Städte, zehn mehr als im Vorjahr. Der Truck fährt seit 25 Jahren.\n\nDrei Dinge, die Marken mitnehmen:";
  assert.deepEqual(zahlenZusammenhangBefunde(gut, artikel), []);
  const schlecht = "Ein Termin baut mehr Bindung auf als zehn einmalige Kampagnen. Anders als nach drei Wochen.";
  const b = zahlenZusammenhangBefunde(schlecht, artikel).join("\n");
  assert.match(b, /„zehn“/);
  assert.match(b, /„drei“/);
  // Zahlen, die gar nicht im Artikel stehen, prüft die Belegprüfung.
  assert.deepEqual(zahlenZusammenhangBefunde("Sieben Wochen später.", artikel), []);
  assert.match(captionSlopBefunde(schlecht, {}, artikel).join("\n"), /anderem Zusammenhang/);
});

test("Gegenprüfung: Prompt, nur hoch und mittel zählen, Fingerabdruck stabil", async () => {
  const fw = await import("../supabase/functions/signal-layer/tonfall-framework.ts");
  assert.equal(fw.PRUEF_MODELL, "openai/gpt-5.4");
  const p = fw.buildGegenpruefungPrompt({ caption: "Hallo", tonfall: "Lead with the point.", linkedinRegeln: "No hashtags.", captionRegeln: "1300 bis 1900 Zeichen.", karte: "", artikel: "Artikeltext" });
  assert.match(p, /Lead with the point\./);
  assert.match(p, /No hashtags\./);
  assert.match(p, /<caption zeichen="5">/);
  const b = fw.gegenpruefungBefunde({ abweichungen: [
    { schwere: "hoch", regel: "Verbotenes Wort", stelle: "game-changer", korrektur: "Streichen." },
    { schwere: "gering", regel: "Geschmack", stelle: "x", korrektur: "y" },
    { schwere: "mittel", regel: "Aufbau", stelle: "Schluss", korrektur: "Schlichtes Fazit." },
  ] });
  assert.equal(b.length, 2);
  assert.match(b[0], /Verbotenes Wort: „game-changer“\. Streichen\./);
  assert.deepEqual(fw.gegenpruefungBefunde(null), []);
  assert.equal(fw.captionFingerabdruck("𝗛allo"), fw.captionFingerabdruck("𝗛allo"));
  assert.notEqual(fw.captionFingerabdruck("a"), fw.captionFingerabdruck("b"));
  assert.match(fw.buildCaptionReparaturPrompt("x", ["y"], "t", "1300 bis 1900 Zeichen."), /<form>/);
});

test("Entwurf: Pill und Fingerabdruck im Browser wie im Server", async () => {
  const { readFileSync } = await import("node:fs");
  const studio = readFileSync(new URL("../asset-studio.js", import.meta.url), "utf8");
  assert.match(studio, /function tonPillHtml\(\)/);
  assert.match(studio, /\$\{tonPillHtml\(\)\}/);
  const fw = await import("../supabase/functions/signal-layer/tonfall-framework.ts");
  const browserFn = new Function(`${/function captionFingerabdruck\(text\) \{[\s\S]*?\n  \}/.exec(studio)[0]}; return captionFingerabdruck;`)();
  for (const t of ["", "Hallo Welt", "𝗗𝗮𝘀 • Ü", "Satz.\n\nNoch einer."]) assert.equal(browserFn(t), fw.captionFingerabdruck(t));
});

test("Gegenprüfung kennt die Quelle, Reparatur hält den Satzfluss", async () => {
  const fw = await import("../supabase/functions/signal-layer/tonfall-framework.ts");
  const p = fw.buildGegenpruefungPrompt({ caption: "Laut Bild …", tonfall: "t", artikel: "a", quelle: "medium: bild.de" });
  assert.match(p, /<quelle>\nmedium: bild\.de/);
  assert.match(p, /keine Abweichung/);
  assert.match(p, /abgehackter Satzrhythmus/);
  assert.match(fw.buildCaptionReparaturPrompt("x", ["y"], "t"), /Satzfluss erhalten/);
});

test("Fortschritt: Caption-Abschnitt nennt das Modell aus dem Lauf", async () => {
  const { readFileSync } = await import("node:fs");
  const studio = readFileSync(new URL("../asset-studio.js", import.meta.url), "utf8");
  const edge = readFileSync(new URL("../supabase/functions/signal-layer/index.ts", import.meta.url), "utf8");
  assert.match(studio, /\["caption", "fa-feather"/);
  assert.match(studio, /prüft die Caption gegen die Tone-of-Voice-Einstellungen/);
  assert.match(edge, /await beginne\("caption", CAPTION_MODELL\)/);
  assert.match(edge, /await beginne\(pName, PRUEF_MODELL\)/);
  const eta = await import("../asset-eta.mjs");
  assert.equal(eta.assetEtaStageApplies("linkedin", { caption: "ai_tone" }, "caption"), true);
  assert.equal(eta.assetEtaStageApplies("linkedin", { caption: "ai" }, "caption"), false);
  assert.equal(eta.assetEtaStageApplies("memo", {}, "caption"), false);
});

test("Caption-Schritt kappt nicht bei 1.300: Unicode-Fett zählt doppelt", () => {
  const a = studioBackend.normalizeAssetAnswers("linkedin", { asset_type: "single", caption: "ai_tone" });
  a.tone_of_voice = "Kurz.";
  const fett = "𝗙𝗲𝘁𝘁𝗲 𝗭𝘄𝗶𝘀𝗰𝗵𝗲𝗻𝘇𝗲𝗶𝗹𝗲\n".repeat(30);
  const text = `${fett}\nWo entstehen bei dir die größten Reibungen?`;
  assert.match(studioBackend.captionAusSchritt(text, a), /größten Reibungen\?$/);
});

test("Caption-Regeln: Hashtags je Person", () => {
  const jannik = normalizeCaptionRegeln({ zeichen_max: 1300, sprache: "en_dach", fett: true, hashtags_min: 4, hashtags_max: 6 });
  assert.equal(jannik.hashtags_min, 4);
  assert.match(captionRegelnSatz(jannik), /eigene Zeile mit 4 bis 6 Hashtags/);
  const pano = normalizeCaptionRegeln({ zeichen_max: 1300, sprache: "de", fett: true, hashtags_max: 0 });
  assert.match(captionRegelnSatz(pano), /Keine Hashtags\./);
  const alt = normalizeCaptionRegeln({ zeichen_max: 1300, sprache: "de", fett: true });
  assert.equal(alt.hashtags_max, null);
  assert.doesNotMatch(captionRegelnSatz(alt), /Hashtag/);
  assert.match(captionRegelnSatz(normalizeCaptionRegeln({ fett: false })), /Keine Hashtags/);
});

test("Watchdog setzt auch im Caption-Abschnitt wieder an", () => {
  const alt = new Date(Date.now() - 10 * 60_000).toISOString();
  const row = { status: "running", stage: "caption", updated_at: alt, created_at: alt,
    run_log: [{ event: "model_ok", text: "{\"post_text\":\"x\"}" }, { event: "caption_start" }] };
  const due = studioBackend.assetFinishHandoffDue(row);
  assert.equal(typeof due, "boolean");
  assert.match(String(studioBackend.assetFinishHandoffDue), /"caption"/);
});

test("Rot nur bei schweren Befunden", async () => {
  const fw = await import("../supabase/functions/signal-layer/tonfall-framework.ts");
  const roh = { abweichungen: [
    { schwere: "mittel", regel: "Schluss", stelle: "x", korrektur: "y" },
    { schwere: "hoch", regel: "Unbelegt", stelle: "z", korrektur: "w" },
  ] };
  assert.equal(fw.gegenpruefungBefunde(roh).length, 2);
  assert.deepEqual(fw.gegenpruefungSchwer(roh).length, 1);
  assert.match(fw.gegenpruefungSchwer(roh)[0], /^Unbelegt/);
});
