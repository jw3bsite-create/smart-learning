/*
 * Den erfundenen Bestand unmittelbar in die Datenbank schreiben, für Bilder,
 * Klicktests und die Probeadresse. Die Funktion läuft auch in einer fremden
 * Seite (Playwright schickt ihren Text hinüber) und nutzt darum nichts von
 * außerhalb.
 */
export function rohSchreiben(b) {
  return new Promise((gut, schlecht) => {
    const auf = indexedDB.open("karteikasten");
    auf.onerror = () => schlecht(auf.error);
    auf.onsuccess = () => {
      const db = auf.result;
      const zug = db.transaction(Object.keys(b), "readwrite");
      for (const [ablage, saetze] of Object.entries(b)) {
        for (const satz of saetze) {
          const lager = zug.objectStore(ablage);
          if (satz.svg) { lager.put({ ...satz, svg: undefined, blob: new Blob([satz.svg], { type: "image/svg+xml" }) }); continue; }
          if (ablage !== "settings") { lager.put(satz); continue; }
          const alt = lager.get(satz.key);                              // Einstellungen ergänzen statt ersetzen
          alt.onsuccess = () => lager.put({ key: satz.key, value: { ...(alt.result?.value || {}), ...satz.value } });
        }
      }
      zug.oncomplete = () => { db.close(); gut(); };
      zug.onerror = () => schlecht(zug.error);
    };
  });
}
