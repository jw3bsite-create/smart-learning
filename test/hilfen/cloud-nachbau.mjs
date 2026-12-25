/*
 * Die benutzten Wege von Supabase, im Arbeitsspeicher. Die Regeln entsprechen
 * wolke.sql: Eine Zeile wird nur angenommen, wenn sie nicht älter ist als die
 * vorhandene, und `geaendert` stempelt der Server.
 */
import http from "node:http";

const vergleiche = (a, b) => a.geaendert - b.geaendert
  || (a.art < b.art ? -1 : a.art > b.art ? 1 : 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** `konto`: Wer sich hier anmeldet. Zwei Konten sind zwei Clouds; so sieht man, was bei wem ankommt. */
export function starteCloud({ hoechstens = 1000, konto = { id: "u", email: "a@example.org" } } = {}) {
  const zeilen = new Map(), dateien = new Map(), einladungen = new Map();
  /* `vorAntwort(weg, nummer)`: hier greifen Prüfungen dazwischen. */
  const haken = { nachSeite: null, scheitern: null };
  /* Zweiter Faktor: gilt als eingerichtet, sobald ein Code bestätigt ist. Richtig ist immer 123456. */
  const faktor = { id: null, an: false, stufe: "aal1", fassung: 8 };
  const teil = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const benutzer = () => ({ id: konto.id, email: konto.email, aud: "authenticated",
    factors: faktor.id ? [{ id: faktor.id, factor_type: "totp", friendly_name: "Anchor", status: faktor.an ? "verified" : "unverified" }] : [] });
  const sitzung = () => {
    const exp = Math.floor(Date.now() / 1000) + 3600 * 24 * 400;
    return { access_token: teil({ alg: "HS256" }) + "." + teil({ sub: konto.id, exp, aal: faktor.stufe }) + "." + Buffer.from("probe").toString("base64url"),
      token_type: "bearer", expires_in: 3600 * 24 * 400, expires_at: exp, refresh_token: "r", user: benutzer() };
  };
  const gesperrt = () => faktor.an && faktor.stufe !== "aal2";
  let uhr = 0;
  const schreibe = (liste) => {
    uhr = Math.max(uhr + 1, Date.now());
    let zahl = 0;
    for (const z of liste) {
      const k = z.art + "|" + z.id, da = zeilen.get(k);
      if (da && z.updated_at < da.updated_at) continue;
      zeilen.set(k, { ...JSON.parse(JSON.stringify(z)), geaendert: uhr });
      zahl += 1;
    }
    return zahl;
  };
  const lese = (suche) => {
    let liste = [...zeilen.values()].sort(vergleiche);
    const ab = suche.get("geaendert");
    if (ab) liste = liste.filter((z) => z.geaendert > Number(ab.replace("gt.", "")));
    const oder = suche.get("or");
    if (oder) {
      const m = /^\(geaendert\.gt\.(\d+),and\(geaendert\.eq\.\d+,art\.gt\."(.+?)"\),and\(geaendert\.eq\.\d+,art\.eq\.".+?",id\.gt\."(.+)"\)\)$/.exec(oder);
      if (!m) throw new Error("unerwartete Frage: " + oder);
      const nach = { geaendert: Number(m[1]), art: m[2], id: m[3] };
      liste = liste.filter((z) => vergleiche(z, nach) > 0);
    }
    return liste.slice(0, Math.min(hoechstens, Number(suche.get("limit") || hoechstens)));
  };

  const server = http.createServer(async (frage, antwort) => {
    const teile = [];
    for await (const t of frage) teile.push(t);
    const rumpf = Buffer.concat(teile);
    const adresse = new URL(frage.url, "http://x");
    const weg = decodeURIComponent(adresse.pathname);
    const json = (wert, stand = 200) => {
      antwort.writeHead(stand, { "content-type": "application/json" });
      antwort.end(JSON.stringify(wert));
    };
    try {
      if (haken.scheitern?.(weg)) return json({ message: "gestört" }, 500);
      if (weg === "/auth/v1/token") {
        if (adresse.searchParams.get("grant_type") === "password") faktor.stufe = "aal1";
        return json(sitzung());
      }
      if (weg === "/auth/v1/user") return json(benutzer());
      if (weg === "/auth/v1/signup") return json(benutzer());        // noch ohne Anmeldung: erst der Link aus der Mail
      if (weg === "/auth/v1/recover") return json({});
      if (weg === "/auth/v1/factors") {
        Object.assign(faktor, { id: "f1", an: false });
        return json({ id: "f1", type: "totp", friendly_name: "Anchor", totp: { qr_code: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 9'><rect width='9' height='9' fill='white'/><path d='M1 1h3v3H1zM5 1h3v3H5zM1 5h3v3H1z'/></svg>", secret: "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP", uri: "otpauth://totp/Anchor" } });
      }
      if (weg === "/auth/v1/factors/f1" && frage.method === "DELETE") { Object.assign(faktor, { id: null, an: false, stufe: "aal1" }); return json({ id: "f1" }); }
      if (weg === "/auth/v1/factors/f1/challenge") return json({ id: "c1", type: "totp", expires_at: 9e9 });
      if (weg === "/auth/v1/factors/f1/verify") {
        if (JSON.parse(rumpf).code !== "123456") return json({ code: "mfa_verification_failed", message: "Invalid TOTP code entered" }, 422);
        Object.assign(faktor, { an: true, stufe: "aal2" });
        return json(sitzung());
      }
      if (weg === "/rest/v1/rpc/anchor_fassung") return json(faktor.fassung);
      if (weg === "/rest/v1/rpc/anchor_faktor_ok") return json(!gesperrt());
      if (gesperrt() && weg.startsWith("/rest/")) return weg.includes("/rpc/") ? json({ message: "new row violates row-level security policy" }, 403) : json([]);
      if (weg === "/rest/v1/karteikasten") {
        json(lese(adresse.searchParams));
        haken.nachSeite?.();
        return undefined;
      }
      if (weg === "/rest/v1/rpc/karteikasten_schreiben") {
        const { zeilen } = JSON.parse(rumpf);
        // `karteikasten_groesse` in wolke.sql: Eine zu große Zeile verwirft die ganze Anfrage.
        if (zeilen.some((z) => Buffer.byteLength(JSON.stringify(z.daten)) > 4_000_000))
          return json({ code: "23514", message: 'new row violates check constraint "karteikasten_groesse"' }, 400);
        return json(schreibe(zeilen));
      }
      /* Konto und Einladungen, für die Klicktests: Dieses Konto verwaltet. */
      if (weg === "/auth/v1/health") return json({ name: "GoTrue" });
      if (weg === "/auth/v1/logout") return json({});
      if (weg === "/rest/v1/anchor_lage") return json([]);           // für die Erinnerungen; schickt die App erst nach einer Weile
      if (weg === "/rest/v1/rpc/anchor_bin_verwalter") return json(true);
      if (weg === "/rest/v1/rpc/anchor_einladungen") return json([...einladungen.values()]);
      if (weg === "/rest/v1/rpc/anchor_einladen") { const { adresse: email } = JSON.parse(rumpf); einladungen.set(email, { email, eingeloest: false }); return json(null); }
      if (weg === "/rest/v1/rpc/anchor_einladung_entfernen") { einladungen.delete(JSON.parse(rumpf).adresse); return json(null); }
      if (weg === "/storage/v1/object/list/bilder") {
        const { limit, offset = 0 } = JSON.parse(rumpf);
        return json([...dateien.keys()].map((n) => ({ name: n.split("/").pop() }))
          .sort((a, b) => (a.name < b.name ? -1 : 1)).slice(offset, offset + limit));
      }
      if (weg.startsWith("/storage/v1/object/")) {
        const name = weg.replace(/^\/storage\/v1\/object\/(authenticated\/)?bilder\//, "");
        if (frage.method === "GET") {
          const d = dateien.get(name);
          if (!d) return json({ message: "fehlt" }, 404);
          antwort.writeHead(200, { "content-type": "image/png" });
          return antwort.end(d);
        }
        if (frage.method === "DELETE") return json([]);
        dateien.set(name, rumpf);
        return json({ Key: name });
      }
      return json({ message: "unbekannter Weg " + weg }, 404);
    } catch (e) { return json({ message: e.message }, 500); }
  });
  return new Promise((fertig) => server.listen(0, () => fertig({
    port: server.address().port, zeilen, dateien, einladungen, schreibe, haken, faktor, sitzung,
    zu: () => { server.closeAllConnections?.(); server.close(); },
  })));
}
