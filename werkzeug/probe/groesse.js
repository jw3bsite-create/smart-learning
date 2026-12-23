/* Der erfundene Bestand auf ein Maß gebracht: so viele Stapel, so viele Karten. */
import { probebestand } from "./bestand.js";

export function eigeneGroesse({ stapel = 51, karten = 760, ...mehr } = {}) {
  const b = probebestand({ vielfach: 4, gross: true, ...mehr });
  const bleibt = new Set(b.sets.filter((s) => !s.deleted).slice(0, stapel).map((s) => s.id));
  b.sets = b.sets.filter((s) => s.deleted || bleibt.has(s.id));
  const lebend = b.cards.filter((k) => !k.deleted && bleibt.has(k.setId));
  /* Gleichmäßig ausdünnen, damit kein Stapel leer wird. */
  const da = new Set(lebend.filter((_, i) => Math.floor((i + 1) * karten / lebend.length) > Math.floor(i * karten / lebend.length)).map((k) => k.id));
  b.cards = b.cards.filter((k) => k.deleted || da.has(k.id));
  b.cardstates = b.cardstates.filter((z) => da.has(z.cardId));
  b.reviews = b.reviews.filter((r) => da.has(r.cardId));
  return b;
}
