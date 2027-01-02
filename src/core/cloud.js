/*
 * Abgleich mit der Wolke (Supabase) — freiwillig.
 *
 * Ohne Zugangsdaten läuft die App vollständig für sich. Wer sie auf Rechner
 * und Handy mit demselben Bestand nutzen will, hinterlegt in den Einstellungen
 * Adresse und öffentlichen Schlüssel seines eigenen Supabase-Projekts und
 * meldet sich mit einer Kennung an.
 *
 * Verfahren: eine einzige Tabelle, jede Zeile ein Datensatz mit `updated_at`.
 * Hier stehen Zugang und Anmeldung, das Konto in core/cloudkonto.js; der Ablauf des Abgleichs steht in
 * core/abgleichlauf.js, seine Regeln in core/abgleich.js.
 *
 * Die Tabelle wird mit `wolke.sql` angelegt.
 */

import * as db from "./db.js";
import { STANDARD_AUSSEHEN, aussehenInForm } from "./aussehen.js";
import { abgleichLaufen } from "./abgleichlauf.js";
import { KONTO_SCHLUESSEL, kontoLage, kontoName } from "./konto.js";

const TABELLE = "karteikasten";
export const EIMER = "bilder";

/**
 * Ablage im Browser ↔ Art in der Tabelle.
 *
 * **Diese Liste muss `db.SYNCED` vollständig abdecken.** Sie tat es lange
 * nicht: Nur Ordner, Stapel, Karten und der alte Fortschritt standen hier,
 * während der Abgleich über alle zehn Ablagen läuft. Für die übrigen sechs
 * wäre `art` leer geblieben — die Spalte ist `not null`, der Abgleich also mit
 * einem Datenbankfehler abgebrochen. Gefehlt hätte ausgerechnet der Lernstand:
 * Fächer, Kartenzustände, die ganze Abrufhistorie, Entwürfe, Erklärungen,
 * Prüfungen.
 *
 * Die Namen rechts stehen in der Wolke und dürfen sich nicht mehr ändern —
 * ein neuer Name macht die alten Zeilen unauffindbar. Eine Prüfung in
 * `test/wolke.test.js` hält beides fest.
 */
export const ARTEN = {
  folders: "ordner",
  sets: "stapel",
  cards: "karte",
  progress: "stand",
  subjects: "fach",
  cardstates: "zustand",
  reviews: "abruf",
  drafts: "entwurf",
  explanations: "erklaerung",
  exams: "pruefung",
  noten: "note",
  lernzeit: "lernzeit",
  stellen: "stelle",
};

let klient = null;
let klientSchluessel = "";

/**
 * Zieht eine eingetippte Projektadresse gerade.
 *
 * Supabase zeigt im Verwaltungsbereich die REST-Adresse groß an —
 * `https://…supabase.co/rest/v1/`. Die trägt man dann ein, und nichts geht:
 * Die Bibliothek hängt ihre eigenen Wege hinten an und landet bei
 * `/rest/v1/rest/v1/…`. Der Fehler kommt als schlichtes „kein Anschluss"
 * zurück, und man sucht ihn beim Schlüssel oder bei der Tabelle.
 *
 * Darum wird hier abgeschnitten, was Supabase anhängt, statt dem Nutzer das
 * Aufpassen zu überlassen.
 */
export function normalisiereUrl(roh) {
  let text = String(roh || "").trim();
  if (!text) return "";
  if (!/^https?:\/\//i.test(text)) text = "https://" + text;
  let adresse;
  try {
    adresse = new URL(text);
  } catch {
    return text.replace(/\/+$/, "");
  }
  // rest, auth, storage, realtime — die vier Wege, die im Verwaltungsbereich
  // stehen. Alles davon gehört der Bibliothek, nicht der Adresse.
  const pfad = adresse.pathname
    .replace(/\/+(rest|auth|storage|realtime)\/v\d+\/?$/i, "/")
    .replace(/\/+$/, "");
  return adresse.origin + pfad;
}

/*
 * Unsichtbares Beiwerk, das beim Kopieren mitkommt: Nullbreiten-Zeichen,
 * Wortverbinder, weiches Trennzeichen, Byte-Marke. Man sieht es nicht, man
 * bekommt es von Hand nicht weg, und es macht den Schluessel unbrauchbar.
 *
 * Als Liste von Codepunkten und nicht als Suchmuster: Ein Suchmuster mit
 * diesen Zeichen enthielte sie selbst, waere also im Quelltext ebenso
 * unsichtbar und beim naechsten Bearbeiten verloren.
 */
const UNSICHTBAR = new Set([0x200b, 0x200c, 0x200d, 0x2060, 0xfeff, 0x00ad]);

/** Raeumt aus einem eingefuegten Schluessel weg, was man ohnehin nicht sieht. */
export function saeubereSchluessel(roh) {
  return [...String(roh || "")]
    .filter((z) => !UNSICHTBAR.has(z.codePointAt(0)))
    .join("")
    .trim();
}

/** Zeichen, die in einem Schluessel vorkommen duerfen. */
const ERLAUBT = /[A-Za-z0-9._-]/;

/**
 * Sagt, was mit einem Schluessel nicht stimmt - oder nichts, wenn er taugt.
 *
 * Der Grund fuer diese Pruefung ist eine Meldung, die der Browser wirft und
 * die niemand deuten kann: "String contains non ISO-8859-1 code point". Sie
 * bedeutet, dass ein Zeichen nicht in eine Kopfzeile passt - etwa ein
 * Gedankenstrich oder ein Auslassungszeichen, das beim Kopieren aus einem
 * Fliesstext mitgekommen ist. Der Browser nennt weder das Feld noch die
 * Stelle. Also nennen wir sie.
 */
export function schluesselFehler(roh) {
  const schluessel = saeubereSchluessel(roh);
  if (!schluessel) return "Es fehlt der Schlüssel.";
  const zeichen = [...schluessel];
  const stelle = zeichen.findIndex((z) => !ERLAUBT.test(z));
  if (stelle >= 0)
    return "An Stelle " + (stelle + 1) + " steht \u201e" + zeichen[stelle]
      + "\u201c \u2014 ein Zeichen, das in einem Schl\u00fcssel nicht vorkommt. "
      + "Beim Kopieren ist etwas mitgekommen; kopiere ihn noch einmal frisch "
      + "aus Supabase.";
  if (zeichen.length < 20)
    return "Der Schl\u00fcssel ist zu kurz \u2014 das sieht nach einem Ausschnitt aus.";
  return "";
}

/** Dasselbe fuer die Adresse. */
export function adressFehler(roh) {
  const adresse = normalisiereUrl(roh);
  if (!adresse) return "Es fehlt die Adresse des Projekts.";
  const fremd = [...adresse].find((z) => z.codePointAt(0) > 0x7e);
  if (fremd)
    return "In der Adresse steht \u201e" + fremd + "\u201c. Kopiere sie noch einmal frisch.";
  if (!/^https?:[/][/][^/]+[.]/i.test(adresse))
    return "Das ist keine Adresse. Sie sieht etwa so aus: https://abcdefg.supabase.co";
  return "";
}

/**
 * Klopft beim Projekt an, bevor man sich darauf verlässt.
 *
 * → { ok: true } oder { ok: false, grund: "offline" | "projekt" | "schluessel" |
 *   "unbekannt", text }
 *
 * Der Grund für diese Prüfung: Ein pausiertes oder falsch abgetipptes Projekt
 * meldete sich bisher erst beim Anmelden, und dann mit dem Wortlaut des
 * Browsers. Beim Speichern nachzusehen kostet eine Anfrage und erspart das
 * Rätseln an der falschen Stelle.
 *
 * Unterschieden wird dreierlei, soweit ein Browser das überhaupt zulässt: kein
 * Netz (navigator.onLine), Netz da, aber Supabase selbst unerreichbar, und
 * Supabase erreichbar, aber dieses Projekt nicht. Nur das Letzte heißt
 * „pausiert oder falsche Adresse" — und genau dieser Fall ist der häufige.
 */
export async function verbindungPruefen(roh = {}) {
  const adresse = normalisiereUrl(roh.url);
  const schluessel = saeubereSchluessel(roh.key);

  if (typeof navigator !== "undefined" && navigator.onLine === false)
    return { ok: false, grund: "offline", text: "Dieses Gerät hat gerade kein Netz." };

  try {
    const antwort = await fetch(adresse + "/auth/v1/health", {
      headers: { apikey: schluessel },
    });
    if (antwort.status === 401 || antwort.status === 403)
      return { ok: false, grund: "schluessel",
        text: "Das Projekt antwortet, lehnt den Schlüssel aber ab. Kopiere den "
          + "publishable key frisch aus Supabase (API Keys)." };
    if (!antwort.ok)
      return { ok: false, grund: "unbekannt",
        text: "Das Projekt antwortet mit Fehler " + antwort.status + "." };
    return { ok: true };
  } catch {
    /* Die Anfrage kam nicht an. Ob das am Projekt liegt oder am Netz, prüft
       ein zweiter Versuch bei Supabase selbst. `no-cors` genügt: Lesen dürfen
       wir die Antwort nicht, aber dass eine kommt, reicht als Beweis. */
    let supabaseDa = false;
    try {
      await fetch("https://supabase.com/favicon.ico", { mode: "no-cors", cache: "no-store" });
      supabaseDa = true;
    } catch { /* bleibt false */ }

    if (!supabaseDa)
      return { ok: false, grund: "netz",
        text: "Supabase ist von hier aus nicht erreichbar. Vielleicht sperrt ein "
          + "Filter im Netz (etwa im Schul-WLAN) die Adresse." };
    return { ok: false, grund: "projekt",
      text: "Supabase ist erreichbar, dein Projekt aber nicht. Meist ist es "
        + "pausiert, kostenlose Projekte schlafen nach einer Woche ohne Nutzung "
        + "ein; in Supabase steht dann „Paused\u201c mit einem Knopf zum Aufwecken. "
        + "Sonst weicht die Adresse ab: Project URL frisch kopieren." };
  }
}

export async function zugangLesen() {
  return (await db.getSetting("wolke", null)) || { url: "", key: "" };
}

export async function zugangSchreiben(zugang) {
  // Beim Speichern geradeziehen, damit im Feld steht, was tatsächlich benutzt
  // wird — und nicht etwas, das nur zufällig noch funktioniert.
  await db.setSetting("wolke", {
    ...zugang,
    url: normalisiereUrl(zugang?.url),
    key: saeubereSchluessel(zugang?.key),
  });
  klient = null; klientSchluessel = "";
}

export const eingerichtet = (zugang) => Boolean(zugang && zugang.url && zugang.key);

/** Verbindung herstellen (oder die bestehende weiterverwenden). */
export async function verbinde() {
  const zugang = await zugangLesen();
  if (!eingerichtet(zugang)) return null;
  const adresse = normalisiereUrl(zugang.url);
  const schluessel = saeubereSchluessel(zugang.key);
  // Lieber hier mit einem verständlichen Satz abbrechen als später mit der
  // Meldung des Browsers, die niemandem hilft.
  const fehler = adressFehler(adresse) || schluesselFehler(schluessel);
  if (fehler) throw new Error(fehler);
  const kennzeichen = adresse + "|" + schluessel;
  if (klient && klientSchluessel === kennzeichen) return klient;
  const { createClient } = await import("@supabase/supabase-js");
  klient = createClient(adresse, schluessel, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "karteikasten-anmeldung" },
  });
  klientSchluessel = kennzeichen;
  return klient;
}

/* -------------------- Zugang auf ein anderes Gerät ---------------------- */

/*
 * Adresse und Schlüssel sind lang, und man braucht sie auf jedem Gerät.
 * Abtippen ist mühsam und geht schief; also packt die App beides in einen
 * Link, den man auf dem anderen Gerät öffnet.
 *
 * Im Link steht kein Passwort. Er enthält nur, was ohnehin im Browser jedes
 * Geräts steht: die Projektadresse und den öffentlichen Schlüssel. Angemeldet
 * wird sich danach wie immer mit Kennung und Passwort.
 */

const ZUGANG_FELD = "zugang";

export function zugangAlsLink(zugang, adresse) {
  const url = normalisiereUrl(zugang?.url);
  const key = saeubereSchluessel(zugang?.key);
  if (!url || !key) return "";
  const text = btoa(JSON.stringify({ url, key }));
  const ziel = new URL(".", adresse || (typeof window !== "undefined" ? window.location.href : "https://x/"));
  ziel.hash = "";
  ziel.searchParams.set(ZUGANG_FELD, text);
  return ziel.href;
}

/** Liest einen Zugang aus der Adresse — oder null, wenn keiner darin steht. */
export function zugangAusLink(suche) {
  try {
    const text = new URLSearchParams(String(suche || "").replace(/^\?/, "")).get(ZUGANG_FELD);
    if (!text) return null;
    const daten = JSON.parse(atob(text));
    const url = normalisiereUrl(daten?.url);
    const key = saeubereSchluessel(daten?.key);
    if (!url || !key || adressFehler(url) || schluesselFehler(key)) return null;
    return { url, key };
  } catch (e) {
    return null;
  }
}

/** Derselbe Zugang aus eingefügtem Text, auch mit Worten davor und dahinter. Die App auf dem Home-Bildschirm kann keinen Link öffnen. */
export function zugangAusText(text) {
  const m = /[?&](zugang=[^&#\s]+)/.exec(String(text || ""));
  return m ? zugangAusLink(m[1]) : null;
}

const UEBERNOMMEN = "wolke-zugang-uebernommen";

/**
 * Den Zugang aus dem Link vormerken und die Adresse wieder aufräumen —
 * er soll nicht im Verlauf des Browsers stehen bleiben.
 *
 * Eingetragen wird er erst nach einem Ja in den Einstellungen
 * (`zugangAusstehend`), auch auf einem Gerät ohne Cloud. Nur wenn Adresse
 * und Schlüssel schon genau so dastehen, gibt es nichts zu fragen.
 */
export async function zugangUebernehmen(zugang) {
  const bisher = await zugangLesen().catch(() => null);
  const gleich = normalisiereUrl(bisher?.url) === zugang.url && saeubereSchluessel(bisher?.key) === zugang.key;
  try { window.sessionStorage.setItem(gleich ? UEBERNOMMEN : AUSSTEHEND, gleich ? "1" : JSON.stringify(zugang)); } catch (e) { /* egal */ }
  if (typeof window !== "undefined") {
    const ziel = window.location.pathname + "#/einstellungen/cloud";
    window.history.replaceState(window.history.state, "", ziel);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
}

const AUSSTEHEND = "wolke-zugang-ausstehend";

/** Ein Zugang aus einem Link, über den noch nicht entschieden ist. → { url, key, bisher } | null */
export async function zugangAusstehend() {
  try {
    const roh = window.sessionStorage.getItem(AUSSTEHEND);
    if (!roh) return null;
    const z = JSON.parse(roh);
    const bisher = await zugangLesen().catch(() => null);
    return { url: z.url, key: z.key, bisher: bisher?.url || "" };
  } catch (e) {
    return null;
  }
}

/** Die Adresse einer Cloud, wie man sie jemandem zeigt. */
export const adressName = (u) => { try { return new URL(u).host; } catch { return u; } };

/** Die Rückfrage dazu, immer mit der Adresse im Klartext. */
export function zugangFrage({ url, bisher }) {
  const NUR = " Nimm ihn nur an, wenn er von dir selbst kommt oder von jemandem, dem du deine Daten anvertraust.";
  if (!bisher) return { titel: "Cloud eintragen?", ja: "Eintragen", nein: "Nicht eintragen",
    text: "Dieser Link will Anchor mit der Cloud " + adressName(url) + " verbinden." + NUR };
  if (normalisiereUrl(bisher) === url) return { titel: "Schlüssel ersetzen?", ja: "Ersetzen", nein: "Bisherigen behalten", gefahr: true,
    text: "Dieser Link bringt für deine Cloud " + adressName(url) + " einen anderen Schlüssel mit." + NUR };
  return { titel: "Cloud ersetzen?", ja: "Ersetzen", nein: "Bisherige behalten", gefahr: true,
    text: "Dieser Link will Anchor mit der Cloud " + adressName(url) + " verbinden. Eingetragen ist " + adressName(bisher) + "." + NUR };
}

/** Die Rückfrage ist beantwortet: übernehmen oder verwerfen. */
export async function zugangAusstehendErledigen(annehmen) {
  const z = await zugangAusstehend();
  try { window.sessionStorage.removeItem(AUSSTEHEND); } catch (e) { /* egal */ }
  if (annehmen && z) await zugangSchreiben({ url: z.url, key: z.key });
  return Boolean(annehmen && z);
}

/** Kam gerade ein Link, dessen Zugang hier schon steht? Gibt das einmal heraus. */
export function zugangUebernahmeAbholen() {
  try {
    if (window.sessionStorage.getItem(UEBERNOMMEN) !== "1") return false;
    window.sessionStorage.removeItem(UEBERNOMMEN);
    return true;
  } catch (e) {
    return false;
  }
}

/* ------------------------------ Anmeldung ------------------------------ */

export async function sitzung() {
  const k = await verbinde();
  if (!k) return null;
  const { data } = await k.auth.getSession();
  return data?.session || null;
}

/*
 * Welche E-Mail hier zuletzt von Hand eingegeben wurde, und für welche Cloud:
 * beim Anmelden, beim Anlegen des Kontos, bei „Passwort vergessen“. Gehört
 * die Anmeldung dazu, kommt sie von dem, der am Gerät sitzt. Eine andere kam
 * aus einem Link; dann fragt der erste Abgleich nach (`abgleichen`).
 */
const EINGABE = "wolkeEingabe";
const klein = (email) => String(email || "").trim().toLowerCase();
export async function eingabeMerken(email) {
  await db.setSetting(EINGABE, { url: normalisiereUrl((await zugangLesen()).url), email: klein(email) });
}
async function vonHandAngemeldet(email) {
  const e = await db.getSetting(EINGABE, null);
  return Boolean(e?.email) && e.email === klein(email) && e.url === normalisiereUrl((await zugangLesen()).url);
}

export async function anmelden(kennung, passwort) {
  const k = await verbinde();
  if (!k) throw new Error("Keine Zugangsdaten hinterlegt.");
  await eingabeMerken(kennung);
  const { data, error } = await k.auth.signInWithPassword({ email: kennung, password: passwort });
  if (error) throw new Error(uebersetze(error.message));
  return data.session;
}

export async function registrieren(kennung, passwort) {
  const k = await verbinde();
  if (!k) throw new Error("Keine Zugangsdaten hinterlegt.");
  await eingabeMerken(kennung);
  const { data, error } = await k.auth.signUp({
    email: kennung,
    password: passwort,
    /*
     * Wohin der Verweis aus der Bestaetigungsmail fuehren soll.
     *
     * Ohne diese Angabe nimmt Supabase die Site URL des Projekts, und die
     * steht ab Werk auf http://localhost:3000 — einen Server, den niemand
     * hat. Der Verweis fuehrt dann ins Leere, und der Fehler steht in der
     * Adresszeile statt in der App. Die App weiss selbst am besten, wo sie
     * liegt; also sagt sie es.
     */
    options: { emailRedirectTo: eigeneAdresse() },
  });
  if (error) throw new Error(uebersetze(error.message));
  return data.session;
}

/** Die Adresse, unter der diese App gerade laeuft. */
export function eigeneAdresse() {
  if (typeof window === "undefined") return undefined;
  return new URL(".", window.location.href).href;
}

/**
 * Abmelden — ab Werk nur auf diesem Geraet.
 *
 * Supabase meldet ohne Angabe mit `scope: "global"` ab, also auf allen
 * Geraeten zugleich. So stand es hier bis zu dieser Fassung: Wer sich auf dem
 * Schul-iPad abmeldete, war auch auf Handy und Rechner draussen. Das will man
 * fast nie; wer es will, sagt es ausdruecklich.
 */
export async function abmelden({ ueberall = false } = {}) {
  const k = await verbinde();
  if (!k) return;
  const { error } = await k.auth.signOut({ scope: ueberall ? "global" : "local" });
  if (error) throw new Error(uebersetze(error.message));
}

/* ---------------------- Rueckkehr aus einer Mail ----------------------- */

const RUECKKEHR_SCHLUESSEL = "wolke-rueckkehr";

/**
 * Erkennt, ob die Adresse eine Rueckkehr aus einer Supabase-Mail ist.
 *
 * Supabase haengt die Anmeldung hinter das #: `#access_token=...&type=recovery`
 * — oder bei einem abgelaufenen Verweis `#error=access_denied&error_code=
 * otp_expired`. Genau dort liegen aber auch die Seitenwege der App
 * (`#/stapel/...`). Die beginnen immer mit einem Schraegstrich; eine
 * Rueckkehr nie.
 *
 * → null, oder { art: "recovery" | "signup" | "magiclink" | "anmeldung" }
 *   oder { art: "fehler", code, text }
 */
export function anmeldeRueckkehrLesen(hash) {
  const roh = String(hash || "").replace(/^#/, "");
  if (!/(^|&)(access_token|error|error_code|error_description)=/.test(roh)) return null;
  const teile = new URLSearchParams(roh);
  if (teile.get("error") || teile.get("error_code") || teile.get("error_description"))
    return {
      art: "fehler",
      code: teile.get("error_code") || teile.get("error") || "",
      text: teile.get("error_description") || "",
    };
  return { art: teile.get("type") || "anmeldung" };
}

function sitzungsSpeicher() {
  try { return window.sessionStorage; } catch { return null; }
}

/** Merkt sich eine Rueckkehr ueber den Neustart der Seite hinweg. */
export function rueckkehrMerken(rueckkehr, fertig = false) {
  const sp = sitzungsSpeicher();
  if (sp) sp.setItem(RUECKKEHR_SCHLUESSEL, JSON.stringify({ ...rueckkehr, fertig }));
}

/** Ist eine Rueckkehr noch nicht abgeholt? */
export function rueckkehrOffen() {
  try { return Boolean(window.sessionStorage.getItem(RUECKKEHR_SCHLUESSEL)); } catch { return false; }
}

/** Gibt eine fertig verarbeitete Rueckkehr einmal heraus und vergisst sie. */
export function rueckkehrAbholen() {
  const sp = sitzungsSpeicher();
  if (!sp) return null;
  try {
    const r = JSON.parse(sp.getItem(RUECKKEHR_SCHLUESSEL) || "null");
    if (!r || !r.fertig) return null;
    sp.removeItem(RUECKKEHR_SCHLUESSEL);
    return r;
  } catch {
    sp.removeItem(RUECKKEHR_SCHLUESSEL);
    return null;
  }
}

/**
 * Verarbeitet eine Rueckkehr: Verbindung aufbauen, damit die Bibliothek die
 * Anmeldung aus der Adresse liest, dann auf die Einstellungen wechseln.
 *
 * Der Grund, warum das beim Start geschehen muss: Die Bibliothek liest die
 * Anmeldung nur beim Aufbau der Verbindung aus der Adresse — und die App baut
 * sie erst bei Bedarf auf. Bis zu dieser Fassung lag die Anmeldung aus jedem
 * Bestaetigungs- und Passwortverweis darum ungelesen in der Adresse, und der
 * Verweis tat scheinbar nichts.
 */
export async function rueckkehrVerarbeiten() {
  const sp = sitzungsSpeicher();
  let r = null;
  try { r = JSON.parse((sp && sp.getItem(RUECKKEHR_SCHLUESSEL)) || "null"); } catch { r = null; }
  if (!r) return;

  if (r.art !== "fehler") {
    try {
      const k = await verbinde();
      if (!k) r = { art: "ohneZugang" };
      else {
        // getSession wartet, bis die Bibliothek die Adresse gelesen hat.
        const { data } = await k.auth.getSession();
        if (!data?.session) r = { art: "fehler", code: "keine_sitzung", text: "" };
      }
    } catch (e) {
      r = { art: "fehler", code: "", text: String(e?.message || e) };
    }
  }
  rueckkehrMerken(r, true);

  // Die Anmeldedaten gehoeren nicht in die Adresszeile — und nicht in den
  // Verlauf, wo sie beim Zurueckblaettern wieder auftauchten.
  if (typeof window !== "undefined") {
    const ziel = window.location.pathname + window.location.search + "#/einstellungen/cloud";
    // Den angehefteten Zustand behalten: Er traegt die Tiefe im Verlauf.
    const hin = () => {
      window.history.replaceState(window.history.state, "", ziel);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    };
    /* Die Bibliothek leert die Adresse selbst, und der Browser führt das
       manchmal erst nach uns aus: Dann stand man auf der Startseite, ohne
       das Fenster fuer das neue Passwort. Eigene Wege sind nie leer. */
    const nochmal = () => { if (!window.location.hash.slice(1)) hin(); };
    window.addEventListener("hashchange", nochmal);
    setTimeout(() => window.removeEventListener("hashchange", nochmal), 3000);
    hin();
    window.dispatchEvent(new Event(RUECKKEHR_SCHLUESSEL));
  }
}

export const RUECKKEHR_EREIGNIS = RUECKKEHR_SCHLUESSEL;

/*
 * Was ein Browser meldet, wenn eine Anfrage gar nicht erst ankommt — und
 * jeder meldet es anders: Chrome "Failed to fetch", Safari "Load failed",
 * Firefox "NetworkError when attempting to fetch resource". Zuerst stand hier
 * nur die Chrome-Fassung; auf dem iPad kam deshalb "Load failed" roh an, und
 * damit kann niemand etwas anfangen.
 */
const KEIN_ANSCHLUSS = /failed to fetch|load failed|networkerror|network request failed/i;

export function istKeinAnschluss(text) {
  return KEIN_ANSCHLUSS.test(String(text || ""));
}

const CODE_FEHLT = "Für dieses Konto ist ein zweiter Faktor eingerichtet. Gib unter Einstellungen, Cloud den Code aus deiner Code-App ein.";

export function uebersetze(text) {
  const t = String(text || "");
  if (/invalid login/i.test(t)) return "Kennung oder Passwort stimmen nicht.";
  if (/otp_expired|link is invalid or has expired/i.test(t))
    return "Der Verweis ist abgelaufen oder wurde schon benutzt. Fordere einen neuen an.";
  if (/different from the old password|same_password/i.test(t))
    return "Das neue Passwort ist dasselbe wie das bisherige.";
  if (/email rate limit|only request this after|over_email_send_rate_limit/i.test(t))
    return "Supabase hat gerade zu viele Mails verschickt \u2014 in der kostenlosen "
      + "Fassung sind es nur wenige je Stunde. Versuch es sp\u00e4ter noch einmal.";
  if (/reauthentication|nonce/i.test(t))
    return "Supabase verlangt f\u00fcr den Passwortwechsel eine erneute Best\u00e4tigung. "
      + "Melde dich ab und wieder an und versuche es dann noch einmal.";
  if (/keine_sitzung/i.test(t))
    return "Der Verweis hat keine Anmeldung mitgebracht. Fordere einen neuen an.";
  if (/email not confirmed/i.test(t))
    return "Die Kennung ist noch nicht bestätigt. Öffne den Verweis in der Mail von "
      + "Supabase; sieh auch im Spam nach. Supabase verschickt in der kostenlosen "
      + "Fassung nur wenige Mails je Stunde.";
  /* Fassung 7 von wolke.sql: Nur Eingeladene kommen hinein. Supabase reicht
     die Meldung der Datenbank nicht durch, sondern sagt nur dies. */
  if (/ANCHOR_NICHT_EINGELADEN|database error saving new user/i.test(t))
    return "Für diese Adresse gibt es keine Einladung. Wer dir Anchor gegeben hat, "
      + "kann dich unter Einstellungen, Cloud und Geräte einladen.";
  if (/ANCHOR_KEIN_VERWALTER/.test(t)) return "Einladen kann nur, wer das Projekt verwaltet.";
  if (/ANCHOR_ADRESSE_UNGUELTIG/.test(t)) return "Das ist keine gültige E-Mail-Adresse.";
  if (/ANCHOR_LETZTER_VERWALTER/.test(t))
    return "Du verwaltest dieses Projekt, und es gibt noch andere Konten darin. Ohne dich "
      + "könnte niemand mehr einladen; darum lässt sich dein Konto so nicht löschen.";
  if (/ANCHOR_ZU_VIELE_EINLADUNGEN/.test(t)) return "Mehr als 500 Einladungen gehen nicht. Nimm alte zurück.";
  if (/ANCHOR_VOLL/.test(t))
    return "Dein Platz in der Cloud ist voll. Auf diesem Gerät bleibt alles, es gleicht sich nur nicht mehr "
      + "vollständig ab. Wer das Projekt verwaltet, kann die Grenze in wolke.sql anheben.";
  if (/karteikasten_(groesse|form)/.test(t)) return "Ein Eintrag ist zu groß für die Cloud oder hat eine Form, die sie nicht annimmt.";
  if (/invalid (totp|mfa) code|mfa_verification_failed|invalid code/i.test(t))
    return "Der Code stimmt nicht. Er wechselt alle dreißig Sekunden, nimm den neuesten. Hilft das nicht, geht die Uhr eines Geräts falsch.";
  if (/ANCHOR_ZWEITER_FAKTOR|insufficient_aal|AAL2|row-level security/i.test(t)) return CODE_FEHLT;
  if (/mfa.*(disabled|not enabled)|enroll.*disabled/i.test(t))
    return "In deinem Supabase-Projekt ist der zweite Faktor ausgeschaltet. Schalte dort unter Authentication, Sign In / Providers den Punkt „TOTP (App Authenticator)“ ein.";
  if (/too many requests|request rate limit|over_request_rate_limit/i.test(t)) return "Zu viele Versuche. Warte ein paar Minuten.";
  if (/already registered/i.test(t)) return "Diese Kennung gibt es bereits.";
  if (/password/i.test(t) && /(least|weak)/i.test(t)) return "Das Passwort ist zu kurz oder zu einfach.";
  /* PostgREST meldet eine fehlende Tabelle als "Could not find the table
     'public.karteikasten' in the schema cache" (PGRST205). Das heisst fast
     immer: Der SQL-Text wurde in diesem Projekt nie ausgefuehrt — etwa weil
     ein neues Projekt angelegt wurde, nachdem das alte eingeschlafen war. */
  if (/could not find the table|schema cache|PGRST205|relation .* does not exist/i.test(t))
    return "In deinem Supabase-Projekt fehlt die Tabelle. Öffne dort den SQL "
      + "Editor, füge den Inhalt von wolke.sql ein und drücke Run. Die Anmeldung "
      + "selbst hat funktioniert, nur die Ablage für die Daten ist noch nicht da.";
  if (istKeinAnschluss(t))
    return "Dein Supabase-Projekt antwortet nicht. Meist ist es pausiert — "
      + "kostenlose Projekte schlafen nach einer Woche ohne Nutzung ein, oder "
      + "die Adresse weicht ab. Sieh in Supabase nach, ob dort „Paused\u201c steht, "
      + "und kopiere die Project URL frisch.";
  return t;
}

/* ------------------------------- Abgleich ------------------------------ */

/* Die Tabelle stammt aus einer früheren Fassung von wolke.sql. */
function fehltNeueFassung(text) {
  return /geaendert|karteikasten_schreiben|PGRST202|could not find the function/i
    .test(String(text || ""))
    /* Der alte Schlüssel (user_id, id) warf Karte und Übungsstand auf dieselbe
       Zeile; Postgres bricht dann mit dieser Meldung ab. Fassung 3 von
       wolke.sql nimmt die Art dazu. */
    || /affect row a second time/i.test(String(text || ""));
}
const NEUE_FASSUNG = "Dein Supabase-Projekt braucht die neue Fassung von wolke.sql. Öffne dort "
  + "den SQL Editor, füge den Inhalt der Datei wolke.sql ein und drücke Run. Deine Daten "
  + "bleiben dabei erhalten.";

function abgleichFehler(fehler) {
  const text = fehler?.message || String(fehler || "");
  return new Error(fehltNeueFassung(text) ? NEUE_FASSUNG : uebersetze(text));
}

/**
 * Ein vollständiger Abgleich in beide Richtungen (core/abgleichlauf.js), wenn
 * die Daten dieses Geräts zum angemeldeten Konto gehören.
 * `melde(text)` bekommt Zwischenstände für die Anzeige.
 */
export async function abgleichen(melde = () => {}) {
  const k = await verbinde();
  if (!k) throw new Error("Die Cloud ist nicht eingerichtet.");
  const { data: sitzungsDaten } = await k.auth.getSession();
  const sitz = sitzungsDaten?.session;
  if (!sitz) throw new Error("Nicht angemeldet.");
  const benutzer = sitz.user.id;

  /* Gehören die Daten auf diesem Gerät zum angemeldeten Konto? (core/konto.js)
     Sonst wird nichts abgeglichen — vorher gingen fremde Daten hinaus. */
  const aktuell = { id: benutzer, email: sitz.user.email || null };
  const gebunden = await db.getSetting(KONTO_SCHLUESSEL, null);
  const schonAbgeglichen = (Number(await db.getSetting("wolkeGesendet", 0)) || 0) > 0
    || (Number(await db.getSetting("wolkeMarkeServer", 0)) || 0) > 0;
  const ausLink = !gebunden?.id && !schonAbgeglichen && !(await vonHandAngemeldet(aktuell.email));
  const lage = kontoLage({ gebunden, aktuell, schonAbgeglichen, ausLink });
  if (lage === "binden") await db.setSetting(KONTO_SCHLUESSEL, aktuell);
  else if (lage !== "passt") {
    const f = new Error(lage === "fremd"
      ? "Die Daten auf diesem Gerät gehören zu " + kontoName(gebunden) + ", nicht zu " + kontoName(aktuell) + "."
      : "Unklar, zu welchem Konto die Daten auf diesem Gerät gehören.");
    f.konto = { lage, gebunden, aktuell, ausLink };
    throw f;
  }

  /* Fehlt noch der Code des zweiten Faktors, gäbe die Datenbank einfach nichts
     heraus, und der Abgleich sähe fertig aus. Ältere Fassungen von wolke.sql
     kennen die Frage nicht; dort gilt die Anmeldung. */
  if ((await k.rpc("anchor_faktor_ok")).data === false) throw Object.assign(new Error(CODE_FEHLT), { faktor: true });

  return nurEinmal(() => abgleichLaufen({ k, benutzer, tabelle: TABELLE, eimer: EIMER,
    arten: ARTEN, fehlerZu: abgleichFehler, melde }));
}

/* Zwei offene Fenster gleichen nicht zugleich ab; das zweite wartet. */
function nurEinmal(lauf) {
  const sperren = typeof navigator !== "undefined" ? navigator.locks : null;
  return sperren?.request ? sperren.request("anchor-abgleich", lauf) : lauf();
}

export async function letzterAbgleich() {
  return Number(await db.getSetting("wolkeZuletzt", 0)) || 0;
}

/** Die Daten gehören dem angemeldeten Konto (Antwort auf die einmalige Frage). */
export async function kontoBinden(aktuell) {
  await db.setSetting(KONTO_SCHLUESSEL, { id: aktuell.id, email: aktuell.email || null });
}

/**
 * Nach dem Leeren der Daten (bestand.datenFuerKontowechselLeeren): an das
 * neue Konto binden und die Marken auf null, damit der nächste Abgleich das
 * ganze Konto holt.
 */
export async function kontoNeuBeginnen(aktuell) {
  await abgleichZuruecksetzen();
  await db.setSetting("wolkeZuletzt", 0);
  await kontoBinden(aktuell);
}

/** Setzt die Marken zurück — erzwingt beim nächsten Mal einen vollen Abgleich. */
export async function abgleichZuruecksetzen() {
  await db.setSetting("wolkeMarkeServer", 0);
  await db.setSetting("wolkeGesendet", 0);
  await db.setSetting("wolkeInventur", 0);
}

/* --------------------------- Gestaltung teilen -------------------------- */

/*
 * Die Gestaltung liegt als eine Zeile eigener Art in derselben Tabelle. Der
 * Abgleich kennt diese Art nicht und übergeht sie — sie wird nur auf
 * ausdrücklichen Wunsch geschrieben und gelesen (ui/Aussehen.jsx).
 */
const AUSSEHEN_ZEILE = { art: "gestaltung", id: "aussehen" };

function geraetName() {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  if (/iPhone|Android.+Mobile/.test(ua)) return "Handy";
  if (/iPad|Android/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "Tablet";
  return "Rechner";
}

async function angemeldet() {
  const k = await verbinde();
  if (!k) throw new Error("Die Cloud ist nicht eingerichtet.");
  const { data } = await k.auth.getSession();
  if (!data?.session) throw new Error("Nicht angemeldet.");
  return k;
}

export async function aussehenAblegen(einstellungen) {
  const k = await angemeldet();
  const werte = Object.fromEntries(Object.keys(STANDARD_AUSSEHEN)
    .filter((s) => einstellungen[s] !== undefined).map((s) => [s, einstellungen[s]]));
  const { error } = await k.rpc("karteikasten_schreiben", { zeilen: [{
    ...AUSSEHEN_ZEILE, daten: { werte, geraet: geraetName() }, updated_at: Date.now(), deleted: false,
  }] });
  if (error) throw abgleichFehler(error);
}

/** Das abgelegte Aussehen: { werte, geraet, zeit }, oder null. */
export async function aussehenHolen() {
  const k = await angemeldet();
  const { data, error } = await k.from(TABELLE).select("daten, updated_at")
    .eq("art", AUSSEHEN_ZEILE.art).eq("id", AUSSEHEN_ZEILE.id).maybeSingle();
  if (error) throw abgleichFehler(error);
  if (!data || !data.daten?.werte) return null;
  const werte = aussehenInForm(data.daten.werte);
  return { werte, geraet: data.daten.geraet || "anderes Gerät", zeit: Number(data.updated_at) || 0 };
}
