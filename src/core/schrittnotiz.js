/* Notizen zu einem falschen Schritt im Rechenweg (17.12.2026, Wunsch des
   Nutzers). Freiwillig, nie Pflicht. Sie liegen nur im Gerät
   (localStorage „kk:schrittNotizen“, je Abfrage `<karte>:<richtung>`), also
   ohne neues Feld in der Datenbank und ohne Wirkung auf den Plan.
   Gezeigt wird eine Notiz erst nach der nächsten Antwort auf dieselbe Karte,
   nie vorher — sonst wäre sie ein Hinweis vor dem Abrufen. */

export const HOECHSTENS = 300;

/** Setzt oder entfernt (leerer Text) die Notiz einer Abfrage. */
export function notizSetzen(alle, schluessel, { schritt, text, zeit = Date.now() }) {
  const neu = { ...(alle || {}) };
  const sauber = String(text || "").trim();
  if (!sauber) { delete neu[schluessel]; return neu; }
  neu[schluessel] = { schritt, text: sauber.slice(0, 500), zeit };
  const schluesselListe = Object.keys(neu);
  if (schluesselListe.length > HOECHSTENS) {
    schluesselListe.sort((a, b) => neu[a].zeit - neu[b].zeit)
      .slice(0, schluesselListe.length - HOECHSTENS).forEach((k) => delete neu[k]);
  }
  return neu;
}

/** Die Notiz, die beim jetzigen Erscheinen der Karte gezeigt werden darf:
    nur eine, die vor diesem Erscheinen geschrieben wurde. */
export function notizFuer(alle, schluessel, erschienen) {
  const n = alle?.[schluessel];
  if (!n || !(n.zeit < erschienen)) return null;
  return n;
}
