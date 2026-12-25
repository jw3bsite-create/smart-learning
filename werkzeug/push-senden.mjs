/*
 * Schickt die Erinnerung als Push-Nachricht — läuft auf GitHub, so oft
 * GitHub es zulässt (.github/workflows/push-erinnerung.yml).
 *
 * Braucht drei Geheimnisse des Projekts auf GitHub:
 *   WOLKE_URL         die Project URL von Supabase
 *   WOLKE_SCHLUESSEL  der öffentliche Schlüssel (anon / publishable)
 *   ANCHOR_PUSH       die Zeichenkette, die Anchor beim Einrichten zeigt
 *
 * Die Protokolle eines öffentlichen Projekts kann jeder lesen. Darum sehen
 * sie gleich aus, ob etwas hinausging oder nicht: keine Zahlen, keine
 * Gründe, kein Fehler, der nur beim Senden entsteht (Regel 52). `senden`
 * gibt die Zählung zurück, für die Prüfungen.
 */

import webpush from "web-push";
import { geheimnisZerlegen, sollSenden, nachricht, grundOhneSenden, pushdienstBekannt } from "../src/core/pushplan.js";

const ABSENDER = "https://jw3bsite-create.github.io/smart-learning/";

export async function senden({ url, schluessel, geheimnis, zeit = Date.now(),
  holen = fetch, schicken = (abo, inhalt, opt) => webpush.sendNotification(abo, inhalt, opt) }) {
  const g = geheimnisZerlegen(geheimnis);
  if (!g) throw new Error("ANCHOR_PUSH hat nicht die erwartete Form. Richte Push in Anchor neu ein.");
  webpush.setVapidDetails(ABSENDER, g.oeffentlich, g.privat);

  const adresse = String(url || "").replace(/\/+$/, "");
  const rpc = async (name, koerper) => {
    const antwort = await holen(adresse + "/rest/v1/rpc/" + name, {
      method: "POST",
      headers: {
        apikey: schluessel, Authorization: "Bearer " + schluessel,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(koerper),
    });
    if (!antwort.ok) throw new Error(name + " antwortet mit " + antwort.status
      + (antwort.status === 404 ? " — ist wolke.sql in Fassung 5 ausgeführt?" : ""));
    const text = await antwort.text();
    return text ? JSON.parse(text) : null;
  };

  const auftraege = (await rpc("anchor_push_auftraege", { geheimnis: g.token })) || [];
  const stand = { abos: auftraege.length, gesendet: 0, entfernt: 0, fehler: 0,
    gruende: { frei: 0, zeit: 0, heute: 0, nichts: 0, vorschau: 0 } };

  for (const a of auftraege) {
    if (!pushdienstBekannt(a.abo?.endpoint) || a.abo.endpoint !== a.endpoint) {
      stand.fehler += 1;
      console.log("::warning::Ein Abonnement nennt keinen bekannten Push-Dienst; es wurde übergangen.");
      continue;
    }
    const faellig = sollSenden({ abo: a, plan: a.plan, zeit });
    if (!faellig) {
      const grund = grundOhneSenden({ abo: a, plan: a.plan, zeit });
      if (grund) stand.gruende[grund] += 1;
      continue;
    }
    const inhalt = JSON.stringify({ ...nachricht(faellig.anzahl), weg: "./#/abrufen" });
    try {
      // Sechs Stunden Gültigkeit: Ist das Handy bis dahin aus, verfällt die
      // Nachricht, statt nachts nachzukommen.
      await schicken(a.abo, inhalt, { TTL: 6 * 3600, urgency: "normal" });
      // Vermerkt wird die Uhrzeit, nicht nur der Tag: Die nächste des Tages kommt dann noch.
      await rpc("anchor_push_vermerken", { geheimnis: g.token, endpunkt: a.endpoint, datum: faellig.termin });
      stand.gesendet += 1;
    } catch (f) {
      // 404/410: Das Gerät hat das Abonnement aufgegeben (App gelöscht,
      // Erlaubnis entzogen). Es kommt nicht wieder; die Zeile kann weg.
      if (f?.statusCode === 404 || f?.statusCode === 410) {
        // Gelingt das Entfernen nicht, versucht es der nächste Lauf.
        await rpc("anchor_push_vermerken", { geheimnis: g.token, endpunkt: a.endpoint,
          datum: faellig.termin, entfernen: true }).then(() => { stand.entfernt += 1; }, () => { stand.fehler += 1; });
      } else stand.fehler += 1;
    }
  }
  return stand;
}

/** Was am Lauf steht: jeden Tag dasselbe, solange Geräte eingerichtet sind. */
export const zusammenfassung = (stand) => "::notice::Anchor-Absender: " + (stand.abos ? "gelaufen."
  : "kein Gerät gefunden. Entweder ist auf keinem Gerät „Auf diesem Gerät“ an, "
    + "oder ANCHOR_PUSH gehört zu einer älteren Einrichtung.");

/* Aufruf als Skript. */
if (process.argv[1]?.endsWith("push-senden.mjs")) {
  const { WOLKE_URL, WOLKE_SCHLUESSEL, ANCHOR_PUSH } = process.env;
  /* Steht als Hinweis (::notice::) am Lauf, auch ohne Anmeldung lesbar. */
  const fehlt = ["WOLKE_URL", "WOLKE_SCHLUESSEL", "ANCHOR_PUSH"].filter((n) => !process.env[n]);
  if (fehlt.length) {
    console.log("::notice::Anchor-Absender: Es fehlt auf GitHub: " + fehlt.join(", ") + " — nichts zu tun.");
    process.exit(0);
  }
  try {
    const s = await senden({ url: WOLKE_URL, schluessel: WOLKE_SCHLUESSEL, geheimnis: ANCHOR_PUSH });
    console.log(zusammenfassung(s));
  } catch (f) {
    console.log("::error::" + (f?.message || f));
    process.exit(1);
  }
}
