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
