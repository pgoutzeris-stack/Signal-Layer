// Fruehere Visuals einer Person finden, damit der KI-Editor sich auf sie
// beziehen kann ("Pfeil wie beim JYSK-Visual"). Reine SQL-Suche ueber den
// gespeicherten Bildauftrag und die Caption, kein Modellaufruf.

// deno-lint-ignore no-explicit-any
type Client = any;

export type VisualTreffer = { id: string; datum: string; auftrag: string; titel: string; kosten_eur: number | null };

const STOPP = new Set(["und", "oder", "der", "die", "das", "den", "dem", "des", "ein", "eine", "einen", "mit", "von", "vom", "beim", "bei", "wie", "im", "in", "auf", "aus", "visual", "bild", "letzten", "letzte"]);

export function suchWoerter(suche: string): string[] {
  return [...new Set(String(suche || "").toLowerCase().normalize("NFC").split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 3 && !STOPP.has(w)))].slice(0, 8);
}

/** Punkte je Visual: Treffer im Bildauftrag zaehlen doppelt. */
export function visualPunkte(woerter: string[], auftrag: string, caption: string): number {
  const a = auftrag.toLowerCase(), c = caption.toLowerCase();
  return woerter.reduce((summe, w) => summe + (a.includes(w) ? 2 : 0) + (c.includes(w) ? 1 : 0), 0);
}

export function visualSrc(layout: unknown): string {
  const text = String(layout || "");
  if (!text.includes("data-ki-bild")) return "";
  return (/src="(data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+)"/.exec(text) || [])[1] || "";
}

/** Bis zu vier passende Visuals der Person, ohne das aktuelle Asset. */
export async function sucheVisuals(admin: Client, nutzerId: string, ohneId: string, suche: string): Promise<{ treffer: VisualTreffer[]; passend: boolean }> {
  const { data } = await admin.schema("signal_layer").from("generated_assets")
    .select("id, created_at, meta:payload->slides->0->ki_bild_meta, titel:payload->slides->0->>title, caption:payload->>post_text")
    .eq("created_by", nutzerId).eq("kind", "linkedin").neq("id", ohneId)
    .not("payload->slides->0->ki_bild_meta", "is", null)
    .order("created_at", { ascending: false }).limit(300);
  const zeilen = (Array.isArray(data) ? data : []) as Record<string, unknown>[];
  const woerter = suchWoerter(suche);
  const mitPunkten = zeilen.map((z) => {
    const meta = (z.meta || {}) as Record<string, unknown>;
    const auftrag = String(meta.auftrag || "");
    return { z, meta, auftrag, punkte: visualPunkte(woerter, auftrag, String(z.caption || "")) };
  }).filter((x) => x.auftrag);
  const passend = mitPunkten.some((x) => x.punkte > 0);
  // Nichts passt: die neuesten zeigen, damit die Person trotzdem waehlen kann.
  const auswahl = passend
    ? mitPunkten.filter((x) => x.punkte > 0).sort((a, b) => b.punkte - a.punkte).slice(0, 4)
    : mitPunkten.slice(0, 4);
  return {
    passend,
    treffer: auswahl.map(({ z, meta, auftrag }) => ({
      id: String(z.id),
      datum: String(meta.erstellt || z.created_at || ""),
      auftrag: auftrag.slice(0, 400),
      titel: String(z.titel || "").replace(/<[^>]+>/g, "").trim().slice(0, 120),
      kosten_eur: Number.isFinite(Number(meta.kosten_eur)) && meta.kosten_eur !== null ? Number(meta.kosten_eur) : null,
    })),
  };
}

/** Bild und Auftrag eines frueheren Visuals, nur fuer die Eigentuemerin. */
export async function ladeVisual(admin: Client, nutzerId: string, id: string): Promise<{ src: string; auftrag: string } | null> {
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ""))) return null;
  const { data } = await admin.schema("signal_layer").from("generated_assets")
    .select("created_by, layout:payload->slides->0->>ki_layout, meta:payload->slides->0->ki_bild_meta").eq("id", id).maybeSingle();
  if (!data || String(data.created_by || "") !== String(nutzerId)) return null;
  const src = visualSrc(data.layout);
  return src ? { src, auftrag: String(((data.meta || {}) as Record<string, unknown>).auftrag || "") } : null;
}

export type CaptionTreffer = { id: string; datum: string; titel: string; auszug: string };

/** Bis zu vier eigene LinkedIn-Beitraege, deren Caption oder Titel zur Suche passt. */
export async function sucheCaptions(admin: Client, nutzerId: string, ohneId: string, suche: string): Promise<{ treffer: CaptionTreffer[]; passend: boolean }> {
  const { data } = await admin.schema("signal_layer").from("generated_assets")
    .select("id, created_at, titel:payload->slides->0->>title, kopf:payload->>headline, caption:payload->>post_text")
    .eq("created_by", nutzerId).eq("kind", "linkedin").neq("id", ohneId)
    .order("created_at", { ascending: false }).limit(300);
  const zeilen = ((Array.isArray(data) ? data : []) as Record<string, unknown>[])
    .map((z) => ({ z, caption: String(z.caption || "").trim(), titel: String(z.titel || z.kopf || "").replace(/<[^>]+>/g, "").trim() }))
    .filter((x) => x.caption.length > 40);
  const woerter = suchWoerter(suche);
  const mitPunkten = zeilen.map((x) => ({ ...x, punkte: visualPunkte(woerter, x.titel, x.caption) }));
  const passend = mitPunkten.some((x) => x.punkte > 0);
  const auswahl = passend
    ? mitPunkten.filter((x) => x.punkte > 0).sort((a, b) => b.punkte - a.punkte).slice(0, 4)
    : mitPunkten.slice(0, 4);
  return {
    passend,
    treffer: auswahl.map(({ z, caption, titel }) => ({
      id: String(z.id),
      datum: String(z.created_at || ""),
      titel: (titel || caption.split("\n")[0]).slice(0, 120),
      auszug: caption.replace(/\s+/g, " ").slice(0, 160),
    })),
  };
}

/** Caption eines eigenen frueheren Beitrags, nur fuer die Eigentuemerin. */
export async function ladeCaption(admin: Client, nutzerId: string, id: string): Promise<{ caption: string; titel: string } | null> {
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ""))) return null;
  const { data } = await admin.schema("signal_layer").from("generated_assets")
    .select("created_by, titel:payload->slides->0->>title, caption:payload->>post_text").eq("id", id).maybeSingle();
  if (!data || String(data.created_by || "") !== String(nutzerId)) return null;
  const caption = String(data.caption || "").trim();
  return caption ? { caption, titel: String(data.titel || "").replace(/<[^>]+>/g, "").trim() } : null;
}
