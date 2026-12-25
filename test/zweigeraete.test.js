/*
 * Zwei Geräte, die gleichzeitig und ohne Netz ändern (22.12.2026).
 *
 * Jedes Gerät ist ein eigener Thread mit eigener Datenbank und dem echten
 * Code der App, dazwischen ein nachgebauter Server. Jeder Fall hier hat vorher
 * wirklich etwas verloren, außer dem ersten.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { mitGeraeten, einig, warte } from "./hilfen/geraete.mjs";

/* eslint-disable no-undef -- A, b, db, uhr … gibt es auf dem Gerät */
const mitKarte = async ({ handy, pc }) => {
  await handy(async () => { const s = await A.stapelAnlegen("S"); await A.karteAnlegen(s.id, "a", "b"); });
  await einig(handy, pc);
};
const punkte = () => b.lesen().notenfaecher.map((n) => n.leistungen.map((l) => l.punkte).sort((x, y) => x - y));
const fall = (name, fn, wahl) => test(name, { concurrency: true }, () => mitGeraeten(fn, wahl));

fall("Punkte: dasselbe Fach, auf beiden Geräten je eine Leistung", async ({ handy, pc }) => {
  await handy(() => A.notenfachAnlegen({ fach: "Mathe", halbjahr: "J1.1" }));
  await einig(handy, pc);
  await handy(() => A.leistungAnlegen(b.lesen().notenfaecher[0].id, { punkte: 11 }));
  await pc(() => A.leistungAnlegen(b.lesen().notenfaecher[0].id, { punkte: 7 }));
  await einig(handy, pc);
  assert.deepEqual(await handy(punkte), [[7, 11]]);
  assert.deepEqual(await pc(punkte), [[7, 11]]);
});

fall("Punkte: dasselbe Fach auf beiden Geräten angelegt wird eines", async ({ handy, pc }) => {
  const anlegen = async () => {
    const n = await A.notenfachAnlegen({ fach: "Mathe", halbjahr: "J1.1" });
    await A.leistungAnlegen(n.id ?? b.lesen().notenfaecher[0].id, { punkte: wert });
  };
  await handy(anlegen, 11);
  await pc(anlegen, 7);
  await einig(handy, pc, handy);
  assert.deepEqual(await handy(punkte), [[7, 11]]);
  assert.deepEqual(await pc(punkte), [[7, 11]]);
});

fall("Ein übergroßer Eintrag hält die anderen nicht auf und geht mit, sobald er kleiner ist", async ({ handy, pc }) => {
  await mitKarte({ handy, pc });
  const gross = await handy(async () => {
    const s = b.lesen().stapel[0].id, k = await A.karteAnlegen(s, "x".repeat(4_200_000), "b");
    await A.karteAnlegen(s, "danach", "b");
    return [k.id, (await gleichAb()).zuGross];
  });
  assert.equal(gross[1], 1);
  await pc.abgleich();
  const seiten = () => b.lesen().karten.map((k) => k.term).sort();
  assert.deepEqual(await pc(seiten), ["a", "danach"]);
  await handy(() => A.karteAendern(wert, { term: "klein" }), gross[0]);
  await einig(handy, pc);
  assert.deepEqual(await pc(seiten), ["a", "danach", "klein"]);
});

fall("Karte: Vorderseite am Handy, Rückseite am PC", async ({ handy, pc }) => {
  await mitKarte({ handy, pc });
  await handy(() => A.karteAendern(b.lesen().karten[0].id, { term: "VORN" }));
  await warte(5);
  await pc(() => A.karteAendern(b.lesen().karten[0].id, { definition: "HINTEN" }));
  await einig(handy, pc);
  const lies = () => { const k = b.lesen().karten[0]; return [k.term, k.definition]; };
  assert.deepEqual(await handy(lies), ["VORN", "HINTEN"]);
  assert.deepEqual(await pc(lies), ["VORN", "HINTEN"]);
  assert.equal(await pc(async () => (await db.all("ueberholt")).length), 0, "nichts musste weichen");
});

fall("Karte: dieselbe Seite auf beiden Geräten — die ältere Fassung bleibt aufgehoben", async ({ handy, pc }) => {
  await mitKarte({ handy, pc });
  await handy(() => A.karteAendern(b.lesen().karten[0].id, { term: "vom Handy" }));
  await warte(5);
  await pc(() => A.karteAendern(b.lesen().karten[0].id, { term: "vom PC" }));
  await einig(handy, pc);
  const lies = () => b.lesen().karten[0].term;
  assert.equal(await handy(lies), "vom PC");
  assert.equal(await pc(lies), "vom PC");
  const weg = async () => (await db.all("ueberholt")).map((u) => [u.felder.join(), u.satz.term]);
  assert.deepEqual([...await handy(weg), ...await pc(weg)], [["term", "vom Handy"]]);
  /* Zurückholen ist eine neue Änderung: Sie gilt danach auf beiden Geräten. */
  const holen = async () => {
    const [u] = await A.unterlegeneLesen();
    return u ? [u.art, u.name, u.felder[0].name, await A.unterlegeneZurueck(u.id)] : null;
  };
  await warte(5);
  assert.deepEqual([await handy(holen), await pc(holen)].filter(Boolean), [["Karte", "vom Handy", "Frage", true]]);
  await einig(handy, pc);
  assert.equal(await handy(lies), "vom Handy");
  assert.equal(await pc(lies), "vom Handy");
});

fall("Karte: am PC gelöscht, danach am Handy bearbeitet — sie bleibt", async ({ handy, pc }) => {
  await mitKarte({ handy, pc });
  await pc(() => A.karteLoeschen(b.lesen().karten[0].id));
  await warte(5);
  await handy(() => A.karteAendern(b.lesen().karten[0].id, { term: "noch gebraucht" }));
  await einig(pc, handy);
  const lies = () => b.lesen().karten.map((k) => k.term);
  assert.deepEqual(await handy(lies), ["noch gebraucht"]);
  assert.deepEqual(await pc(lies), ["noch gebraucht"]);
});

fall("Was man während des Abgleichs tippt, bleibt", async ({ handy, pc }) => {
  await mitKarte({ handy, pc });
  await handy(() => A.karteAendern(b.lesen().karten[0].id, { term: "vom Handy" }));
  await handy.abgleich();
  await warte(5);
  const steht = await pc(async () => {
    const alt = globalThis.fetch;
    globalThis.fetch = async (...x) => {
      const r = await alt(...x);
      if (String(x[0]?.url || x[0]).includes("/karteikasten?")) {
        globalThis.fetch = alt;
        await A.karteAendern(b.lesen().karten[0].id, { term: "am PC getippt" });
      }
      return r;
    };
    await gleichAb();
    return b.lesen().karten[0].term;
  });
  assert.equal(steht, "am PC getippt");
  await einig(pc, handy);
  assert.equal(await handy(() => b.lesen().karten[0].term), "am PC getippt");
});

fall("Eine verstellte und wieder gerichtete Uhr hält nichts zurück", async ({ handy, pc }) => {
  await handy(async () => { const s = await A.stapelAnlegen("S"); await A.karteAnlegen(s.id, "a", "b"); await gleichAb(); });
  await handy(async () => {
    uhr(0);
    await A.karteAnlegen(b.lesen().stapel[0].id, "danach", "x");
    await A.karteAendern(b.lesen().karten[0].id, { definition: "geändert" });
  });
  await handy.abgleich();
  await pc.abgleich();
  assert.deepEqual(await pc(() => b.lesen().karten.map((k) => k.term + k.definition).sort()), ["ageändert", "danachx"]);
}, { versatzHandy: 3600e3 });

fall("Eine dazugelegte Sicherung kommt auch am anderen Gerät an", async ({ handy, pc }) => {
  await mitKarte({ handy, pc });
  await handy(async () => {
    const alt = (l) => l.map((x) => ({ ...x, id: x.id + "z", updatedAt: x.updatedAt - 30 * 864e5 }));
    const z = b.lesen();
    const daten = { fassung: 8, stapel: alt(z.stapel), karten: alt(z.karten).map((k) => ({ ...k, setId: k.setId + "z" })) };
    await A.ausSicherung(daten, false);
  });
  await einig(handy, pc);
  assert.equal(await handy(() => b.lesen().stapel.length), 2);
  assert.equal(await pc(() => b.lesen().stapel.length), 2);
});

fall("Erstes Holen von 3000 Karten, während ein anderes Gerät 40 ändert", async ({ cloud, pc }) => {
  const vor = Date.now() - 864e5;
  for (let i = 0; i < 3000; i++)
    cloud.zeilen.set("karte|k" + i, { art: "karte", id: "k" + i, updated_at: vor, deleted: false, geaendert: vor + (i >> 8),
      daten: { setId: "s", term: "t" + i, definition: "", order: i } });
  cloud.haken.nachSeite = () => {
    cloud.haken.nachSeite = null;
    cloud.schreibe([...Array(40)].map((_, i) => ({ art: "karte", id: "k" + i, updated_at: Date.now(), deleted: false,
      daten: { setId: "s", term: "neu" + i, definition: "", order: i } })));
  };
  await pc.abgleich();
  assert.deepEqual(await pc(() => [b.lesen().karten.length, b.lesen().karten.filter((k) => k.term.startsWith("neu")).length]),
    [3000, 40]);
});

const abrufen = async () => {
  const z = b.lesen();
  await A.abrufVerbuchen({ karte: z.karten[0], stapel: z.stapel[0], fach: z.faecher[0], richtung: "td", bewertung: wert,
    konfidenz: "sicher", eingabe: "b", antwortzeit: 9000, modus: "abrufen" });
};
const lernstand = () => {
  const z = b.lesen();
  return { antworten: z.reviews.length, je: Object.values(z.zustaende).map((s) => [s.reps, s.lapses, s.stability, s.due]) };
};
fall("Dieselbe Karte ohne Netz auf beiden Geräten abgerufen: der Lernstand kennt alle Antworten", async ({ handy, pc }) => {
  await handy(async () => {
    const f = await A.fachAnlegen("F"), s = await A.stapelAnlegen("S");
    await A.stapelAendern(s.id, { subjectId: f.id });
    await A.karteAnlegen(s.id, "a", "b");
  });
  await einig(handy, pc);
  await handy(abrufen, 3);
  await handy(() => uhr(5000));
  await handy(abrufen, 3);
  await pc(() => uhr(20000));
  await pc(abrufen, 1);
  await handy(() => uhr(20000));
  await einig(handy, pc);
  const h = await handy(lernstand), p = await pc(lernstand);
  assert.equal(h.antworten, 3);
  assert.equal(h.je[0][0], 3, "alle drei Antworten zählen");
  assert.deepEqual(h, p, "beide Geräte rechnen gleich");
});

fall("PC löscht den Stapel, Handy legt eine Karte hinein: der Stapel lebt mit ihr auf", async ({ handy, pc }) => {
  await mitKarte({ handy, pc });
  await pc(() => A.stapelLoeschen(b.lesen().stapel[0].id));
  await handy(() => A.karteAnlegen(b.lesen().stapel[0].id, "neu vom Handy", "x"));
  await einig(pc, handy);
  const lies = () => [b.lesen().stapel.map((s) => s.title), b.lesen().karten.map((k) => k.term)];
  assert.deepEqual(await handy(lies), [["S"], ["neu vom Handy"]]);
  assert.deepEqual(await pc(lies), [["S"], ["neu vom Handy"]]);
});

fall("Schicken bricht ab: beim nächsten Mal geht alles hinaus", async ({ cloud, handy, pc }) => {
  await mitKarte({ handy, pc });
  await handy(() => A.karteAendern(b.lesen().karten[0].id, { term: "neu" }));
  cloud.haken.scheitern = (weg) => weg.endsWith("karteikasten_schreiben");
  await assert.rejects(handy.abgleich());
  cloud.haken.scheitern = null;
  await einig(handy, pc);
  assert.equal(await pc(() => b.lesen().karten[0].term), "neu");
});

fall("Fehlt droben etwas, das hier als geschickt gilt, findet es die Inventur", async ({ cloud, handy, pc }) => {
  await mitKarte({ handy, pc });
  const k = [...cloud.zeilen.keys()].find((x) => x.startsWith("karte|"));
  cloud.zeilen.delete(k);
  await handy.abgleich();
  assert.ok(!cloud.zeilen.has(k));
  await handy(() => db.setSetting("wolkeInventur", 0));
  await handy.abgleich();
  assert.ok(cloud.zeilen.has(k));
});

fall("Ruhe: Ohne Änderung wird nichts geholt und nichts geschickt", async ({ handy, pc }) => {
  await mitKarte({ handy, pc });
  await einig(handy, pc);
  for (const g of [handy, pc]) {
    const e = await g.abgleich();
    assert.deepEqual([e.geholt, e.geschickt], [0, 0]);
  }
});

fall("Mehr als eine Seite Bilder; ein misslungenes wird gemeldet und nachgeholt", async ({ cloud, handy, pc }) => {
  await mitKarte({ handy, pc });
  for (let i = 0; i < 1200; i++) cloud.dateien.set("u/a" + String(i).padStart(4, "0"), Buffer.from("x"));
  cloud.dateien.set("u/zbild", Buffer.from("ein Bild"));
  await handy(() => A.karteAendern(b.lesen().karten[0].id, { termImage: "zbild" }));
  await handy.abgleich();
  cloud.haken.scheitern = (weg) => weg.endsWith("zbild");
  const e = await pc.abgleich();
  assert.match(e.medienFehler, /1 Datei nicht übertragen/);
  cloud.haken.scheitern = null;
  assert.equal((await pc.abgleich()).medienFehler, "");
  assert.equal(await pc(async () => (await db.get("media", "zbild")).blob.size), 8);
});

/*
 * Zufall statt ausgedachter Fälle: Drei Geräte ändern, löschen, rufen ab und
 * gleichen durcheinander ab. Am Ende müssen alle dasselbe haben, und keine
 * Antwort darf fehlen.
 */
for (const saat of (process.env.SAATEN || "1,2,3,4").split(",").map(Number))
  fall("Durcheinander auf drei Geräten, Saat " + saat, async ({ handy, pc, geraet, cloud }) => {
    let z = saat * 7919;
    const wuerfel = (n) => { z = (z * 48271) % 2147483647; return z % n; };
    const geraete = [handy, pc, await geraet(-90e3)];
    await handy(async () => {
      const f = await A.fachAnlegen("F");
      for (const t of ["S1", "S2"]) {
        const s = await A.stapelAnlegen(t);
        await A.stapelAendern(s.id, { subjectId: f.id });
        for (let i = 0; i < 4; i++) await A.karteAnlegen(s.id, t + i, "x");
      }
      await A.notenfachAnlegen({ fach: "M", halbjahr: "J1.1" });
    });
    await einig(...geraete);
    let antworten = 0;
    for (let i = 0; i < 90; i++) {
      const g = geraete[wuerfel(3)];
      const tat = ["aendern", "aendern", "abrufen", "abrufen", "abrufen", "note", "karte", "loeschen", "stapel", "abgleich", "abgleich"][wuerfel(11)];
      if (tat === "abgleich") { await g.abgleich(); continue; }
      antworten += await g(async () => {
        const { tat, n, m } = wert;
        const s = b.lesen(), k = s.karten[n % (s.karten.length || 1)];
        if (tat === "note") await A.leistungAnlegen(s.notenfaecher[0].id, { punkte: n % 16 });
        else if (tat === "karte" && s.stapel.length) await A.karteAnlegen(s.stapel[n % s.stapel.length].id, "neu" + n, "y");
        else if (tat === "stapel" && s.stapel.length) await A.stapelAendern(s.stapel[n % s.stapel.length].id, { title: "T" + n });
        else if (!k) return 0;
        else if (tat === "aendern") await A.karteAendern(k.id, { [m ? "term" : "definition"]: "w" + n });
        else if (tat === "loeschen") await A.karteLoeschen(k.id);
        else if (tat === "abrufen") {
          const stapel = s.stapel.find((x) => x.id === k.setId);
          if (!stapel) return 0;
          await A.abrufVerbuchen({ karte: k, stapel, fach: s.faecher[0], richtung: "td", bewertung: 1 + (n % 4),
            konfidenz: "sicher", eingabe: "b", antwortzeit: 9000, modus: "abrufen" });
          return 1;
        }
        return 0;
      }, { tat, n: wuerfel(100000), m: wuerfel(2) });
    }
    await einig(...geraete, ...geraete);
    const abdruck = async () => {
      const alles = await db.lesenMehrere(db.SYNCED, { mitGeloeschten: true });
      return Object.fromEntries(Object.entries(alles).map(([a, l]) => [a, l
        .map((r) => { const x = { ...r }; delete x.feldzeit; return JSON.stringify(x, Object.keys(x).sort()); }).sort()]));
    };
    const [x, y, w] = await Promise.all(geraete.map((g) => g(abdruck)));
    assert.deepEqual(x, y);
    assert.deepEqual(y, w);
    assert.equal(x.reviews.length, antworten);
    assert.ok(cloud.zeilen.size > 0);
    /* Was die App zeigt, ist, was in der Datenbank steht. */
    for (const g of geraete) assert.ok(await g(async () => {
      const d = await db.lesenMehrere(["cards", "cardstates"]);
      const s = b.lesen();
      return d.cards.length === s.karten.length && d.cards.every((k) => s.karten.find((q) => q.id === k.id)?.updatedAt === k.updatedAt)
        && d.cardstates.every((k) => s.zustaende[k.id]?.updatedAt === k.updatedAt);
    }));
  });

/* ------------------------- Fächer zusammenlegen ------------------------- */

const infUndIt = async ({ handy, pc }) => {
  await handy(async () => {
    for (const name of ["Inf", "IT"]) {
      const f = await A.fachAnlegen(name), s = await A.stapelAnlegen("Stapel " + name);
      await A.stapelAendern(s.id, { subjectId: f.id });
      await A.karteAnlegen(s.id, name, "x");
      const n = await A.notenfachAnlegen({ fach: name, halbjahr: "J1.1", subjectId: f.id });
      await A.leistungAnlegen(n.id, { punkte: name === "IT" ? 11 : 7 });
    }
  });
  await einig(handy, pc);
};
/** wert: [eins, zwei, neuer Name] */
const legZusammen = async () => {
  const id = (name) => "fach:" + b.lesen().faecher.find((f) => f.name === name).id;
  const zurueck = await A.faecherZusammenlegen({ eins: id(wert[0]), zwei: id(wert[1]), name: wert[2] || "Informatik", kurz: "IT" });
  globalThis.zurueck = zurueck;
  return Boolean(zurueck);
};
/** Fächer, Stapel ohne lebendes Fach, Stapel je Fach, Punkte, Klausuren. */
const stand = () => {
  const z = b.lesen(), nach = new Map(z.faecher.map((f) => [f.id, f.name]));
  return { faecher: z.faecher.map((f) => f.name).sort(), heimatlos: z.stapel.filter((s) => !nach.has(s.subjectId)).length,
    stapel: z.stapel.map((s) => s.title + " in " + nach.get(s.subjectId)).sort(),
    punkte: z.notenfaecher.map((n) => n.fach + ": " + n.leistungen.map((l) => l.punkte).sort((x, y) => x - y).join()).sort(),
    klausuren: z.faecher.flatMap((f) => (f.klausuren || []).map((k) => k.name)).sort(),
    staende: Object.values(z.zustaende).filter((s) => !nach.has(s.subjectId)).length };
};
const beideGleich = async (handy, pc) => {
  await einig(handy, pc, handy);
  const h = await handy(stand), p = await pc(stand);
  assert.deepEqual(h, p, "beide Geräte sind sich einig");
  const vorher = await handy(async () => (await db.ausgangLesen()).length);
  assert.equal(vorher, 0, "nichts geht endlos hin und her");
  return h;
};

fall("Zusammengelegt: Ein Stapel, eine Leistung und eine Klausur im alten Fach des anderen Geräts kommen mit", async ({ handy, pc }) => {
  await infUndIt({ handy, pc });
  await handy(legZusammen, ["Inf", "IT"]);
  await handy.abgleich();
  await warte(5);
  await pc(async () => {
    const z = b.lesen(), it = z.faecher.find((f) => f.name === "IT"), s = await A.stapelAnlegen("Nachzügler");
    await A.stapelAendern(s.id, { subjectId: it.id });
    const k = await A.karteAnlegen(s.id, "neu", "x");
    await A.abrufVerbuchen({ karte: k, stapel: b.lesen().stapel.find((x) => x.id === s.id), richtung: "td", bewertung: 3, flag: "normal" });
    await A.fachAendern(it.id, { klausuren: [{ id: "k9", name: "Projekt", datum: Date.now() + 9 * 86400000, ordnerIds: [], stapelIds: [] }] });
    await A.leistungAnlegen(z.notenfaecher.find((n) => n.fach === "IT").id, { punkte: 14 });
  });
  const s = await beideGleich(handy, pc);
  assert.deepEqual(s, { faecher: ["Informatik"], heimatlos: 0, staende: 0, klausuren: ["Projekt"], punkte: ["Informatik: 7,11,14"],
    stapel: ["Nachzügler in Informatik", "Stapel IT in Informatik", "Stapel Inf in Informatik"] });
});

fall("Zusammengelegt: Das andere Gerät hat das alte Fach noch offen, wenn der Abgleich kommt", async ({ handy, pc }) => {
  await infUndIt({ handy, pc });
  const alt = await pc(() => b.lesen().faecher.find((f) => f.name === "IT").id);
  await handy(legZusammen, ["Inf", "IT"]);
  await einig(handy, pc);
  await pc(async () => { const s = await A.stapelAnlegen("Danach"); await A.stapelAendern(s.id, { subjectId: wert }); await A.ordnerAnlegen("Ordner", null, wert); }, alt);
  assert.equal((await pc(stand)).heimatlos, 0);
  const s = await beideGleich(handy, pc);
  assert.ok(s.stapel.includes("Danach in Informatik"));
  assert.equal(await handy(() => b.lesen().ordner.filter((o) => o.subjectId === b.lesen().faecher[0].id).length), 1);
});

fall("Beide Geräte legen ohne Netz zusammen, in verschiedener Richtung", async ({ handy, pc }) => {
  await infUndIt({ handy, pc });
  await handy(legZusammen, ["Inf", "IT"]);
  await warte(5);
  await pc(legZusammen, ["IT", "Inf"]);
  const s = await beideGleich(handy, pc);
  assert.deepEqual([s.faecher, s.heimatlos, s.staende, s.punkte], [["Informatik"], 0, 0, ["Informatik: 7,11"]]);
});

fall("Zusammengelegt und nach dem Abgleich zurückgenommen: Auch das andere Gerät hat wieder zwei Fächer", async ({ handy, pc }) => {
  await infUndIt({ handy, pc });
  const vorher = await handy(stand);
  await handy(legZusammen, ["Inf", "IT"]);
  await einig(handy, pc);
  assert.deepEqual((await pc(stand)).faecher, ["Informatik"]);
  await handy(() => globalThis.zurueck());
  assert.deepEqual(await beideGleich(handy, pc), vorher);
});

/* Die folgenden Fälle verloren oder verdoppelten beim Abgleich wirklich etwas. */

const kopieZurueck = async () => {
  const k = (await db.sicherungen()).filter((s) => s.grund === wert).sort((x, y) => y.zeit - x.zeit)[0];
  await A.ausSicherung(await db.kopieAlsSicherung(k.id), true);
};

fall("Eine Kopie zurückgeholt: Es gilt genau ihr Stand, auch was seither eingetragen, geändert oder gelöscht wurde", async ({ handy, pc }) => {
  await infUndIt({ handy, pc });
  await handy(async () => {
    await A.leistungAnlegen(b.lesen().notenfaecher.find((n) => n.fach === "IT").id, { punkte: 12 });
    await db.sicherungAnlegen("probe");
  });
  await einig(handy, pc);
  await pc(async () => {
    const inf = b.lesen().notenfaecher.find((n) => n.fach === "Inf"), it = b.lesen().notenfaecher.find((n) => n.fach === "IT");
    await A.leistungAnlegen(inf.id, { punkte: 3 });
    await A.leistungAendern(it.id, it.leistungen.find((l) => l.punkte === 11).id, { punkte: 1 });
    await A.leistungLoeschen(it.id, it.leistungen.find((l) => l.punkte === 12).id);
  });
  await einig(pc, handy);
  await handy(kopieZurueck, "probe");
  assert.deepEqual((await beideGleich(handy, pc)).punkte, ["IT: 11,12", "Inf: 7"]);
});

fall("Die Kopie von vor dem Zusammenlegen zurückgeholt: zwei Fächer, keine Leistung doppelt", async ({ handy, pc }) => {
  await infUndIt({ handy, pc });
  const vorher = await handy(stand);
  await handy(legZusammen, ["Inf", "IT"]);
  await einig(handy, pc);
  await handy(kopieZurueck, "zusammenlegen");
  assert.deepEqual(await beideGleich(handy, pc), vorher);
});

const KLAUSURTAG = new Date(2028, 0, 20, 12).getTime();
/** Eine Klausur anlegen oder ändern wie der Dialog: die übrigen bleiben. wert: [Fach, Kennung, Tage nach KLAUSURTAG oder null zum Löschen, KLAUSURTAG] */
const klausur = async () => {
  const [name, id, tage, basis] = wert, f = b.lesen().faecher.find((x) => x.name === name), da = f.klausuren || [];
  const k = { ordnerIds: [], stapelIds: [], ...da.find((x) => x.id === id), id, name: id, datum: basis + tage * 86400000 };
  await A.fachAendern(f.id, { klausuren: tage === null ? da.filter((x) => x.id !== id) : da.some((x) => x.id === id) ? da.map((x) => (x.id === id ? k : x)) : [...da, k] });
};
const klausuren = () => b.lesen().faecher.flatMap((f) => (f.klausuren || []).map((k) => f.name + " " + k.id + " " + new Date(k.datum).getDate())).sort();
const mitKlausuren = async ({ handy, pc }, inf, it) => {
  await infUndIt({ handy, pc });
  await handy(klausur, ["Inf", "kInf", inf, KLAUSURTAG]);
  await handy(klausur, ["IT", "kIT", it, KLAUSURTAG]);
  await einig(handy, pc);
};

fall("Klausuren: auf zwei Geräten ohne Netz eingetragen, beide bleiben; gelöscht bleibt gelöscht", async ({ handy, pc }) => {
  await mitKlausuren({ handy, pc }, 0, 5);
  await handy(klausur, ["Inf", "kA", 1, KLAUSURTAG]);
  await handy(klausur, ["Inf", "kInf", null]);
  await warte(5);
  await pc(klausur, ["Inf", "kB", 2, KLAUSURTAG]);
  await beideGleich(handy, pc);
  assert.deepEqual(await pc(klausuren), ["IT kIT 25", "Inf kA 21", "Inf kB 22"]);
});

fall("Zusammengelegt, während das andere Gerät im bleibenden Fach eine Klausur verlegt", async ({ handy, pc }) => {
  await mitKlausuren({ handy, pc }, 0, 5);
  await handy(legZusammen, ["Inf", "IT"]);
  await handy.abgleich();
  await warte(5);
  await pc(klausur, ["Inf", "kInf", 1, KLAUSURTAG]);
  await beideGleich(handy, pc);
  assert.deepEqual(await pc(klausuren), ["Informatik kIT 25", "Informatik kInf 21"]);
  /* Im neuen Fach gelöscht, kommt sie aus dem alten nicht zurück. */
  await pc(klausur, ["Informatik", "kIT", null]);
  await beideGleich(handy, pc);
  assert.deepEqual(await handy(klausuren), ["Informatik kInf 21"]);
});

fall("Zusammengelegt, nachdem das andere Gerät im bleibenden Fach eine Klausur eintrug", async ({ handy, pc }) => {
  await mitKlausuren({ handy, pc }, 0, 5);
  await pc(klausur, ["Inf", "kNeu", 8, KLAUSURTAG]);
  await warte(5);
  await handy(legZusammen, ["Inf", "IT"]);
  await beideGleich(handy, pc);
  assert.deepEqual(await pc(klausuren), ["Informatik kIT 25", "Informatik kInf 20", "Informatik kNeu 28"]);
});

for (const [name, fach, id, soll] of [["bleibenden", "Inf", "kInf", ["Informatik kIT 20", "Informatik kInf 23"]], ["alten", "IT", "kIT", ["Informatik kIT 23", "Informatik kInf 20"]]])
  fall("Zwei Klausuren am selben Tag wurden eine, das andere Gerät verlegt die im " + name + " Fach: wieder zwei", async ({ handy, pc }) => {
    await mitKlausuren({ handy, pc }, 0, 0);
    await handy(legZusammen, ["Inf", "IT"]);
    assert.equal((await handy(klausuren)).length, 1);
    await warte(5);
    await pc(klausur, [fach, id, 3, KLAUSURTAG]);
    await beideGleich(handy, pc);
    assert.deepEqual(await pc(klausuren), soll);
  });
fall("Zwei Klausuren am selben Tag wurden eine: gelöscht ist sie ganz, zurückgenommen sind es wieder zwei", async ({ handy, pc }) => {
  await mitKlausuren({ handy, pc }, 0, 0);
  await handy(legZusammen, ["Inf", "IT"]);
  await einig(handy, pc);
  await handy(() => globalThis.zurueck());
  await beideGleich(handy, pc);
  assert.deepEqual(await pc(klausuren), ["IT kIT 20", "Inf kInf 20"]);
  await handy(legZusammen, ["Inf", "IT"]);
  await einig(handy, pc);
  await pc(klausur, ["Informatik", "kInf", null]);
  await beideGleich(handy, pc);
  assert.deepEqual(await handy(klausuren), []);
});

fall("Klausuren und zurückgeholte Kopie: Es gilt der Stand der Kopie", async ({ handy, pc }) => {
  await mitKlausuren({ handy, pc }, 0, 5);
  await handy(() => db.sicherungAnlegen("probe"));
  await pc(klausur, ["Inf", "kNeu", 8, KLAUSURTAG]);
  await pc(klausur, ["Inf", "kInf", 3, KLAUSURTAG]);
  await pc(klausur, ["IT", "kIT", null]);
  await einig(pc, handy);
  await handy(kopieZurueck, "probe");
  await beideGleich(handy, pc);
  assert.deepEqual(await pc(klausuren), ["IT kIT 25", "Inf kInf 20"]);
});

const loesche = async () => {
  const [was, name] = wert, z = b.lesen();
  if (was === "fach") await A.fachLoeschen(z.faecher.find((f) => f.name === name).id);
  else await A.notenfachLoeschen(z.notenfaecher.find((n) => n.fach === name).id);
};
for (const [erst, dann] of [["Inf", "IT"], ["IT", "Inf"]])
  fall("Zusammengelegt, und das andere Gerät löscht ohne Netz „" + erst + "“: Das neue Fach bleibt mit allem", async ({ handy, pc }) => {
    await mitKlausuren({ handy, pc }, 0, 5);
    await handy(legZusammen, ["Inf", "IT"]);
    await warte(5);
    await pc(loesche, ["fach", erst]);
    await pc(loesche, ["punkte", erst]);
    const s = await beideGleich(handy, pc);
    assert.deepEqual([s.faecher, s.punkte, s.klausuren], [["Informatik"], ["Informatik: 7,11"], ["kIT", "kInf"]], dann);
    /* Danach bewusst gelöscht, bleibt es das, auch wenn der Grabstein des alten Fachs noch darauf zeigt. */
    await pc(loesche, ["fach", "Informatik"]);
    await pc(loesche, ["punkte", "Informatik"]);
    const t = await beideGleich(handy, pc);
    assert.deepEqual([t.faecher, t.punkte, t.stapel.length], [[], [], 2]);
  });

const mitTI = async ({ handy, pc }) => {
  await infUndIt({ handy, pc });
  await handy(async () => {
    const f = await A.fachAnlegen("TI"), n = await A.notenfachAnlegen({ fach: "TI", halbjahr: "J1.1", subjectId: f.id });
    await A.leistungAnlegen(n.id, { punkte: 4 });
  });
  await einig(handy, pc);
};
const trageEin = async () => { await A.leistungAnlegen(b.lesen().notenfaecher.find((n) => n.fach === wert[0]).id, { punkte: wert[1] }); };

for (const folge of [["Inf", "IT", "TI"], ["IT", "Inf", "TI"], ["TI", "IT", "Inf"], ["TI", "Inf", "IT"]])
  fall("Zusammengelegt, zurückgenommen und anders zusammengelegt (" + folge + "): Jede Leistung bleibt", async ({ handy, pc }) => {
    await mitTI({ handy, pc });
    const [x, y, w] = folge;
    await handy(legZusammen, [x, y, "B"]);
    await handy(() => globalThis.zurueck());
    await warte(3);
    await handy(legZusammen, [w, y, "B"]);
    await warte(3);
    await handy(legZusammen, ["B", x, "C"]);
    assert.deepEqual((await handy(stand)).punkte, ["C: 4,7,11"]);
    assert.deepEqual((await beideGleich(handy, pc)).punkte, ["C: 4,7,11"]);
  });

for (const eintrag of ["Inf", "IT"]) for (const folge of [["Inf", "IT", "TI"], ["TI", "IT", "Inf"], ["IT", "TI", "Inf"]])
  fall("Drei Fächer in zwei Schritten (" + folge + "), dazu ohne Netz eine Leistung in „" + eintrag + "“: ein Punktefach, nichts doppelt", async ({ handy, pc }) => {
    await mitTI({ handy, pc });
    const [x, y, w] = folge;
    await handy(legZusammen, [x, y, "B"]);
    await warte(3);
    await handy(legZusammen, ["B", w, "C"]);
    await warte(3);
    await pc(trageEin, [eintrag, 14]);
    const s = await beideGleich(handy, pc);
    assert.deepEqual([s.punkte, s.faecher], [["C: 4,7,11,14"], ["C"]]);
  });

fall("Zurückgenommen, während das andere Gerät eine herübergekommene Leistung änderte: Sie steht einmal da, geändert", async ({ handy, pc }) => {
  await infUndIt({ handy, pc });
  await handy(legZusammen, ["Inf", "IT"]);
  await einig(handy, pc);
  const aendern = async () => {
    const n = b.lesen().notenfaecher.find((x) => x.fach === "Informatik");
    await A.leistungAendern(n.id, n.leistungen.find((l) => l.punkte === wert[0]).id, { punkte: wert[1] });
  };
  await pc(aendern, [11, 12]);
  await handy(() => globalThis.zurueck());
  assert.deepEqual((await beideGleich(handy, pc)).punkte, ["IT: 12", "Inf: 7"]);
});

fall("Zusammengelegt, während das andere Gerät die Sorten im bleibenden Fach ändert: Jede Leistung behält ihr Gewicht", async ({ handy, pc }) => {
  await infUndIt({ handy, pc });
  await handy(async () => {
    const it = b.lesen().notenfaecher.find((n) => n.fach === "IT");
    await A.notenfachAendern(it.id, { sorten: [{ id: "projekt", name: "Projekt", art: "praktisch", gewicht: 3 }] });
    await A.leistungAnlegen(it.id, { punkte: 14, art: "praktisch", sorte: "projekt" });
  });
  await einig(handy, pc);
  await handy(legZusammen, ["Inf", "IT"]);
  await warte(5);
  await pc(async () => { const n = b.lesen().notenfaecher.find((x) => x.fach === "Inf"); await A.notenfachAendern(n.id, { sorten: [...n.sorten, { id: "ref", name: "Referat", art: "muendlich", gewicht: 1 }] }); });
  await beideGleich(handy, pc);
  assert.deepEqual(await handy(() => b.lesen().notenfaecher.map((n) => [n.sorten.some((s) => s.name === "Referat"), n.sorten.find((s) => s.id === n.leistungen.find((l) => l.punkte === 14).sorte)?.gewicht])), [[true, 3]]);
});
