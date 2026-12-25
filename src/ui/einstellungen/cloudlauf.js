/*
 * Was auf der Seite „Cloud und Geräte“ geschieht, ohne Oberfläche: Zugang
 * merken, anmelden, Rückkehr aus einer Mail, abgleichen, abmelden, löschen.
 */

import { useEffect, useState } from "react";
import { useWolkeStand } from "../../core/store.jsx";
import * as wolke from "../../core/cloud.js";
import * as konto from "../../core/cloudkonto.js";
import { bestaetigen, erfragen } from "../Rueckfragen.jsx";

const host = (u) => { try { return new URL(u).host; } catch { return u; } };

export function useCloud(aufAbgleich) {
  const wolkeStand = useWolkeStand();
  const [zugang, setZugang] = useState(null);
  const [sitz, setSitz] = useState(undefined);
  const [zuletzt, setZuletzt] = useState(0);
  const [meldung, setMeldung] = useState(null);          // { gut, text }
  const [laeuft, setLaeuft] = useState(false);
  const [passwort, setPasswort] = useState(null);        // null | "aendern" | "setzen"
  const [faktor, setFaktor] = useState(null);            // { moeglich, an, offen }, siehe core/cloudkonto.js

  const gut = (text) => setMeldung({ gut: true, text });
  const schlecht = (text) => setMeldung({ gut: false, text });
  const sitzLesen = async () => {
    const s = await wolke.sitzung().catch(() => null);
    const hier = s ? await konto.faktorLage({ nurHier: true }).catch(() => null) : null;
    setSitz(s); setFaktor(hier);
    if (!s || hier?.offen) return hier;
    const f = await konto.faktorLage().catch(() => hier);
    setFaktor(f);
    return f;
  };
  const zugangLesen = async () => setZugang(await wolke.zugangLesen());

  useEffect(() => {
    zugangLesen(); sitzLesen();
    wolke.letzterAbgleich().then(setZuletzt);
  }, [wolkeStand.zeit, wolkeStand.zustand]);

  /* Von einem anderen Gerät eingerichtet (zugangAlsLink). Will ein Link eine
     schon eingetragene Adresse ersetzen, wird erst gefragt. */
  useEffect(() => {
    if (wolke.zugangUebernahmeAbholen()) gut("Adresse und Schlüssel sind übernommen. Melde dich jetzt an, dann gleicht sich dieses Gerät mit den anderen ab.");
    (async () => {
      const z = await wolke.zugangAusstehend();
      if (!z) return;
      const ja = await bestaetigen({ titel: "Cloud-Adresse ersetzen?", ja: "Umstellen", nein: "Bisherige behalten", gefahr: true,
        text: "Ein Link will die Cloud auf " + host(z.url) + " umstellen. Eingetragen ist " + host(z.bisher) + ". Nimm ihn nur an, wenn er von dir selbst kommt oder von jemandem, dem du deine Daten anvertraust." });
      if (!(await wolke.zugangAusstehendErledigen(ja))) return;
      await zugangLesen(); await sitzLesen();
      gut("Die neue Adresse ist eingetragen. Melde dich dort an.");
    })();
  }, []);

  /* Rückkehr aus einer Mail von Supabase: beim Öffnen und, falls die Seite
     schon offen ist, auf das Ereignis hin. */
  useEffect(() => {
    const abholen = async () => {
      const r = wolke.rueckkehrAbholen();
      if (!r) return;
      await sitzLesen();
      if (r.art === "recovery") { gut("Du bist über den Link angemeldet. Leg jetzt ein neues Passwort fest."); setPasswort("setzen"); }
      else if (r.art === "fehler") schlecht(wolke.uebersetze(r.code + " " + r.text));
      else if (r.art === "ohneZugang") schlecht("Der Link geht nur auf einem Gerät, auf dem Adresse und Schlüssel schon eingetragen sind. Trag beides hier ein und fordere dann einen neuen an.");
      else gut("Deine Adresse ist bestätigt, du bist angemeldet.");
    };
    abholen();
    window.addEventListener(wolke.RUECKKEHR_EREIGNIS, abholen);
    return () => window.removeEventListener(wolke.RUECKKEHR_EREIGNIS, abholen);
  }, []);

  const tun = async (arbeit) => {
    setMeldung(null); setLaeuft(true);
    try { return await arbeit(); } catch (f) { schlecht(f.message); return null; } finally { setLaeuft(false); }
  };

  return {
    wolkeStand, zugang, sitz, zuletzt, meldung, setMeldung, laeuft, passwort, setPasswort, faktor, sitzLesen,

    /* Beim Merken prüfen, nicht erst beim Verbinden: Sonst kommt der Fehler in
       der Sprache des Browsers und nennt weder Feld noch Stelle. */
    zugangMerken: (neu) => tun(async () => {
      const mangel = wolke.adressFehler(neu.url) || wolke.schluesselFehler(neu.key);
      if (mangel) { schlecht(mangel); return false; }
      await wolke.zugangSchreiben(neu);
      await zugangLesen();
      const probe = await wolke.verbindungPruefen(neu);
      if (probe.ok) gut("Dein Projekt antwortet. Jetzt anmelden."); else schlecht("Gemerkt. " + probe.text);
      await sitzLesen();
      return true;
    }),

    anmelden: (kennung, wort, neu) => tun(async () => {
      const mangel = neu && konto.passwortMangel(wort, kennung);
      if (mangel) { schlecht(mangel); return false; }
      const s = neu ? await wolke.registrieren(kennung.trim(), wort) : await wolke.anmelden(kennung.trim(), wort);
      const f = await sitzLesen();
      if (neu && !s) gut("Dein Konto ist angelegt. Bestätige es noch über den Link in der Mail. Kommt keine, sieh im Spam nach: Supabase verschickt in der kostenlosen Fassung nur wenige je Stunde.");
      if (s && !f?.offen) aufAbgleich();
      return true;
    }),

    vergessen: (kennung) => tun(async () => {
      await konto.passwortVergessen(kennung);
      gut("Gibt es dieses Konto, ist ein Link unterwegs. Öffne ihn auf einem Gerät, auf dem Adresse und Schlüssel eingetragen sind. Sieh auch im Spam nach.");
    }),

    /* Der Code nach dem Passwort. Kommt man über den Link aus der Mail, steht das
       neue Passwort noch aus; dann erst das. */
    bestaetigen: (code) => tun(async () => {
      await konto.codeBestaetigen(code);
      await sitzLesen();
      if (!passwort) aufAbgleich();
      return true;
    }),

    /* Von vorn abgleichen: Die Marken sagen, bis wohin schon geholt wurde.
       Zurückgesetzt wird alles einmal frisch geholt und geschickt. */
    vonVorn: async () => {
      if (!(await bestaetigen({ titel: "Abgleich neu beginnen?", ja: "Neu beginnen",
        text: "Anchor holt und schickt alles noch einmal. Das hilft, wenn ein Gerät Änderungen eines anderen nicht bekommt. Verloren geht nichts, es kann ein paar Minuten dauern." }))) return;
      await tun(async () => { await wolke.abgleichZuruecksetzen(); await aufAbgleich(); setZuletzt(await wolke.letzterAbgleich()); });
    },

    /* Vor dem Abmelden noch abgleichen, damit im Konto nichts fehlt. */
    abmelden: async (ueberall) => {
      if (!(await bestaetigen(ueberall ? { titel: "Überall abmelden?", ja: "Überall abmelden",
        text: "Handy, Tablet und Rechner müssen sich danach neu anmelden. Deine Karten bleiben auf jedem Gerät." }
        : { titel: "Hier abmelden?", ja: "Abmelden", text: "Deine Karten bleiben auf diesem Gerät, sie gleichen sich nur nicht mehr ab." }))) return;
      await tun(async () => {
        await wolke.abgleichen().catch(() => {});
        await wolke.abmelden({ ueberall });
        setSitz(null);
        if (ueberall) gut("Abgemeldet. Andere Geräte verlieren die Anmeldung spätestens nach einer Stunde.");
      });
    },

    kontoLoeschen: async () => {
      const wort = await erfragen({ titel: "Konto löschen?", platzhalter: "löschen", ja: "Endgültig löschen",
        text: "Dein Konto und alles, was davon in der Cloud liegt, wird endgültig gelöscht. Auf deinen Geräten bleibt alles, sie gleichen nur nicht mehr ab. Tippe zum Bestätigen „löschen“ ein." });
      if (wort === null) return;
      if (wort.trim().toLowerCase() !== "löschen") { schlecht("Nicht gelöscht, das Wort stimmte nicht."); return; }
      await tun(async () => {
        await wolke.abgleichen().catch(() => {});
        await konto.kontoLoeschen();
        setSitz(null);
        gut("Dein Konto ist gelöscht. Deine Karten liegen weiter auf diesem Gerät.");
      });
    },
  };
}
