/*
 * Das Konto in der Cloud: Einladungen, Löschen, Passwort und der zweite
 * Faktor. Zugang und Anmeldung stehen in core/cloud.js.
 */

import { verbinde, uebersetze, eigeneAdresse, eingabeMerken, EIMER } from "./cloud.js";

const NEUE_FASSUNG = "Dafür braucht dein Supabase-Projekt die neue Fassung von wolke.sql. Öffne dort "
  + "den SQL Editor, füge den Inhalt der Datei ein und drücke Run. Deine Daten bleiben erhalten.";
const fehltFunktion = (fehler) => /PGRST202|could not find the function/i.test(String(fehler?.message || "") + String(fehler?.code || ""));

async function verbunden() {
  const k = await verbinde();
  if (!k) throw new Error("Keine Zugangsdaten hinterlegt.");
  return k;
}
const oderFehler = ({ data, error }) => { if (error) throw new Error(uebersetze(error.message)); return data; };

async function rpc(name, argumente) {
  const { data, error } = await (await verbunden()).rpc(name, argumente);
  if (error) throw new Error(fehltFunktion(error) ? NEUE_FASSUNG : uebersetze(error.message));
  return data;
}

/* ------------------------------ Einladungen ----------------------------- */

/*
 * Nur wer eingeladen ist, kann ein Konto anlegen; einladen darf nur, wer das
 * Projekt verwaltet. Die Datenbank prüft das selbst, die App zeigt nur an.
 */

/** Darf dieses Konto einladen? Mit alter wolke.sql oder ohne Netz: nein. */
export async function binVerwalter() {
  try { return Boolean(await rpc("anchor_bin_verwalter")); } catch { return false; }
}

/** → [{ email, angelegt, eingeloest }] */
export const einladungen = async () => (await rpc("anchor_einladungen")) || [];
export const einladen = (adresse) => rpc("anchor_einladen", { adresse: String(adresse || "").trim() });
export const einladungEntfernen = (adresse) => rpc("anchor_einladung_entfernen", { adresse });

/* -------------------------------- Löschen ------------------------------- */

/** Alle Dateien eines Ordners löschen, auch die in Unterordnern (Tagessicherungen). */
async function ordnerLeeren(eimer, ordner) {
  for (let runde = 0; runde < 50; runde += 1) {
    const inhalt = oderFehler(await eimer.list(ordner, { limit: 1000 })) || [];
    /* Einen Unterordner meldet Supabase als Eintrag ohne eigene Kennung. */
    for (const unter of inhalt.filter((d) => d.id === null)) await ordnerLeeren(eimer, ordner + "/" + unter.name);
    const dateien = inhalt.filter((d) => d.id !== null);
    if (!dateien.length) return;
    oderFehler(await eimer.remove(dateien.map((d) => ordner + "/" + d.name)));
  }
}

/**
 * Das eigene Konto samt allen Daten in der Cloud löschen. Erst die Dateien
 * (Supabase lässt sie nur über den Speicher löschen, nicht per SQL), dann
 * Konto und Tabellenzeilen in einem Aufruf, dann hier abmelden. Was auf
 * diesem Gerät liegt, bleibt; das sagt die Rückfrage vorher.
 */
export async function kontoLoeschen() {
  const k = await verbunden();
  const { data } = await k.auth.getSession();
  const benutzer = data?.session?.user?.id;
  if (!benutzer) throw new Error("Du bist nicht angemeldet.");
  // Vorher fragen, ob das Konto gelöscht werden darf (letzter Verwalter) —
  // sonst wären die Dateien schon weg, wenn die Datenbank ablehnt.
  await rpc("anchor_konto_loeschen", { nur_pruefen: true });
  await ordnerLeeren(k.storage.from(EIMER), benutzer);
  await rpc("anchor_konto_loeschen", { nur_pruefen: false });
  await k.auth.signOut({ scope: "local" }).catch(() => {});
}

/* ------------------------------- Passwort ------------------------------- */

/** Gilt für neue Passwörter. Wer schon ein kürzeres hat, kommt weiter hinein. */
export const PASSWORT_MINDEST = 12;
const LEICHT = /passwor[td]|qwert[zy]|12345|abcdef|anchor|hallo|schule/g;

/** Was an einem neuen Passwort nicht genügt, oder "". */
export function passwortMangel(neu, kennung = "") {
  const a = String(neu || "");
  if (!a) return "Es fehlt das neue Passwort.";
  if (a.length < PASSWORT_MINDEST)
    return "Das Passwort ist zu kurz, es braucht mindestens " + PASSWORT_MINDEST + " Zeichen. Drei oder vier zufällige Wörter hintereinander sind leicht zu merken und schwer zu erraten.";
  const name = String(kennung || "").toLowerCase().split("@")[0];
  let rest = a.toLowerCase();
  if (name.length > 3) rest = rest.replaceAll(name, "");
  rest = rest.replace(LEICHT, "");
  if (rest.length < PASSWORT_MINDEST / 2 || new Set(a).size < 5) return "Das Passwort ist zu leicht zu erraten. Nimm zufällige Wörter, nicht deinen Namen oder eine Zahlenreihe.";
  return "";
}

/** Prüft zwei Eingaben für ein neues Passwort, bevor etwas hinausgeht. */
export const passwortPruefen = (neu, wiederholt, kennung = "") => passwortMangel(neu, kennung)
  || (String(neu) !== String(wiederholt || "") ? "Die beiden Eingaben stimmen nicht überein." : "");

/**
 * Schickt einen Link zum Zurücksetzen. Supabase verrät dabei nicht, ob es die
 * Adresse gibt; sonst ließe sich ausprobieren, wer ein Konto hat. Die
 * Oberfläche sagt darum „Gibt es dieses Konto, …“.
 */
export async function passwortVergessen(kennung) {
  const k = await verbunden();
  const email = String(kennung || "").trim();
  if (!email) throw new Error("Trag oben deine E-Mail ein, dorthin geht der Link.");
  await eingabeMerken(email);
  oderFehler(await k.auth.resetPasswordForEmail(email, { redirectTo: eigeneAdresse() }));
}

/**
 * Setzt ein neues Passwort für die bestehende Anmeldung, nach dem Link aus der
 * Mail oder aus passwortAendern. Andere Geräte bleiben angemeldet, sofern
 * nicht `andereAbmelden` gesetzt ist: Supabase meldet dabei niemanden ab.
 */
export async function passwortSetzen(neu, { andereAbmelden = false, code = "" } = {}) {
  const k = await verbunden();
  if (code) await codeBestaetigen(code);
  oderFehler(await k.auth.updateUser({ password: neu }));
  if (andereAbmelden) oderFehler(await k.auth.signOut({ scope: "others" }));
}

/**
 * Ändert das Passwort, wenn man das bisherige kennt. Es wird echt geprüft,
 * indem damit frisch angemeldet wird: Wer nur ein entsperrtes Gerät in der Hand
 * hat, soll das Passwort nicht umstellen können. Die frische Anmeldung ist
 * eine ohne zweiten Faktor; ist einer eingerichtet, gehört `code` dazu.
 */
export async function passwortAendern({ kennung, bisher, neu, andereAbmelden = false, code = "" }) {
  const k = await verbunden();
  const { error } = await k.auth.signInWithPassword({ email: kennung, password: bisher });
  if (error) throw new Error(/invalid login/i.test(error.message) ? "Das bisherige Passwort stimmt nicht." : uebersetze(error.message));
  await passwortSetzen(neu, { andereAbmelden, code });
}

/* ------------------------------ Zweiter Faktor --------------------------- */

/*
 * Ein sechsstelliger Code aus einer Code-App (TOTP), zusätzlich zum Passwort.
 * Geschützt sind damit die Daten, nicht nur die Oberfläche: wolke.sql gibt ab
 * Fassung 8 ohne den Code nichts heraus. Vorher bietet die App ihn nicht an.
 */
const FAKTOR_AB = 8;

/**
 * → { moeglich, an, offen }: `offen` heißt, für diese Anmeldung fehlt noch der
 * Code. Mit `nurHier` allein aus der Anmeldung auf diesem Gerät, ohne Netz;
 * `moeglich` ist dann null (unbekannt).
 */
export async function faktorLage({ nurHier = false } = {}) {
  const k = await verbinde();
  const { data } = k ? await k.auth.getSession() : {};
  if (!data?.session) return { moeglich: false, an: false, offen: false };
  const stufe = (await k.auth.mfa.getAuthenticatorAssuranceLevel()).data;
  const an = stufe?.nextLevel === "aal2", offen = an && stufe.currentLevel !== "aal2";
  if (nurHier) return { moeglich: null, an, offen };
  const moeglich = (await k.rpc("anchor_fassung")).data >= FAKTOR_AB;
  /* Auf einem anderen Gerät eingerichtet? Diese Anmeldung weiß davon nichts,
     die Datenbank schon. */
  const fehlt = offen || (!an && moeglich && (await k.rpc("anchor_faktor_ok")).data === false);
  return { moeglich, an: an || fehlt, offen: fehlt };
}

const faktoren = async (k) => oderFehler(await k.auth.mfa.listFactors()).all.filter((f) => f.factor_type === "totp");

/** Beginnt das Einrichten → { id, bild, schluessel, adresse }. Gültig wird es mit dem ersten Code. */
export async function faktorBeginnen() {
  const k = await verbunden();
  /* Reste eines abgebrochenen Versuchs; zwei gleichen Namens lehnt Supabase ab. */
  for (const f of await faktoren(k)) if (f.status !== "verified") await k.auth.mfa.unenroll({ factorId: f.id });
  const d = oderFehler(await k.auth.mfa.enroll({ factorType: "totp", friendlyName: "Anchor", issuer: "Anchor" }));
  return { id: d.id, bild: d.totp.qr_code, schluessel: d.totp.secret, adresse: d.totp.uri };
}

const nurZiffern = (code) => String(code || "").replace(/\D/g, "");

export async function codeBestaetigen(code, id = null) {
  const k = await verbunden();
  if (nurZiffern(code).length !== 6) throw new Error("Der Code hat sechs Ziffern.");
  const factorId = id || (await faktoren(k)).find((f) => f.status === "verified")?.id;
  if (!factorId) throw new Error("Für dieses Konto ist kein zweiter Faktor eingerichtet.");
  oderFehler(await k.auth.mfa.challengeAndVerify({ factorId, code: nurZiffern(code) }));
}

/** Ausschalten geht nur mit einem gültigen Code, nicht schon mit einem entsperrten Gerät. */
export async function faktorEntfernen(code) {
  const k = await verbunden();
  await codeBestaetigen(code);
  for (const f of await faktoren(k)) oderFehler(await k.auth.mfa.unenroll({ factorId: f.id }));
  await k.auth.refreshSession();
}
