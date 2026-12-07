import test from "node:test";
import assert from "node:assert/strict";
import { suchWoerter, visualPunkte, visualSrc, sucheVisuals, ladeVisual } from "../supabase/functions/signal-layer/visual-suche.ts";
import { kiChatErgebnis, kiChatPrompt } from "../supabase/functions/signal-layer/ki-editor.ts";

test("Suchwoerter ohne Fuellwoerter, Treffer im Auftrag zaehlen doppelt", () => {
  assert.deepEqual(suchWoerter("Pfeil wie beim JYSK-Visual mit Tasche"), ["pfeil", "jysk", "tasche"]);
  assert.equal(visualPunkte(["jysk", "pfeil"], "JYSK Tasche mit Pfeil", "jysk"), 5);
});

test("Bild nur aus dem KI-Layout", () => {
  assert.equal(visualSrc('<img data-ki-bild src="data:image/jpeg;base64,QUJD">'), "data:image/jpeg;base64,QUJD");
  assert.equal(visualSrc('<img src="data:image/jpeg;base64,QUJD">'), "");
});

function client(zeilen, einzel) {
  const kette = { select: () => kette, eq: () => kette, neq: () => kette, not: () => kette, order: () => kette,
    limit: async () => ({ data: zeilen }), maybeSingle: async () => ({ data: einzel }) };
  return { schema: () => ({ from: () => kette }) };
}

test("Suche liefert passende Visuals, sonst die neuesten", async () => {
  const zeilen = [
    { id: "a", created_at: "2026-12-01", meta: { auftrag: "Beitrag oder Thema: Almdudler", kosten_eur: 0.1 }, caption: "" },
    { id: "b", created_at: "2026-11-20", meta: { auftrag: "Beitrag oder Thema: JYSK Tasche mit Pfeil", kosten_eur: 0.2 }, caption: "" },
  ];
  const r = await sucheVisuals(client(zeilen), "u", "x", "JYSK Pfeil");
  assert.equal(r.passend, true);
  assert.deepEqual(r.treffer.map((t) => t.id), ["b"]);
  const leer = await sucheVisuals(client(zeilen), "u", "x", "Nichtda");
  assert.equal(leer.passend, false);
  assert.equal(leer.treffer.length, 2);
});

test("Fremde Visuals laden nicht", async () => {
  const id = "11111111-1111-1111-1111-111111111111";
  const daten = { created_by: "andere", layout: '<img data-ki-bild src="data:image/jpeg;base64,QUJD">', meta: { auftrag: "x" } };
  assert.equal(await ladeVisual(client([], daten), "ich", id), null);
  assert.equal((await ladeVisual(client([], { ...daten, created_by: "ich" }), "ich", id)).src, "data:image/jpeg;base64,QUJD");
});

test("Visual-Suche haelt den Bildauftrag zurueck, Referenz steht im Prompt", () => {
  const e = kiChatErgebnis({ status: "vorschlag", bild_auftrag: "Pfeil", bild_modus: "anpassen", visual_suche: "JYSK Pfeil" }, "bild");
  assert.equal(e.status, "rueckfrage");
  assert.equal(e.bild_auftrag, "");
  assert.equal(e.visual_suche, "JYSK Pfeil");
  assert.equal(kiChatErgebnis({ visual_suche: "x" }, "caption").visual_suche, "");
  const { prompt } = kiChatPrompt({ ziel: "bild", signal: {}, artikel: {}, antworten: {}, toneOfVoice: "", caption: "", captionOriginal: "",
    bildAuftrag: "", bildStil: "", bildVorhanden: true, verlauf: [], nachricht: "Pfeil", referenzAuftrag: "JYSK Tasche mit Pfeil" });
  assert.match(prompt, /REFERENZ-VISUAL[\s\S]*JYSK Tasche mit Pfeil/);
});
