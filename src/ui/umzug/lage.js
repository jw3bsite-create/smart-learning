/* Der Umzug zwischen den Adressen (Regel 314): was beim Öffnen zu zeigen ist, auf beiden Seiten. */
import { useDaten } from "../../core/store.jsx";
import { neueAdresse, umzugslage, umzugsziel } from "../../core/umzug.js";
import { tagesSchluessel } from "../../core/util.js";
import { useMerker } from "../basis.jsx";
import { useRunden } from "../runde.js";

/* undefined: kein Umzug; null: ein Link, der nicht gilt; sonst { zufall, von }. Steht nur im Arbeitsspeicher. */
let ankunft;
export const ankunftMerken = (wert) => { ankunft = wert; };
export const ankunftLesen = () => ankunft;

/* Gilt nur, bis das Fenster zugeht. */
const TROTZDEM = "anchor-trotzdem";
const trotzdem = () => { try { return sessionStorage.getItem(TROTZDEM) === "ja"; } catch { return false; } };

export function useUmzug() {
  const { bereit, stapel, karten, faecher } = useDaten();
  const [umgezogen, setUmgezogen] = useMerker("umgezogen", null);
  const [spaeter, setSpaeter] = useMerker("umzugSpaeter", "");
  const [hierBleiben, setHierBleiben] = useMerker("umzugTrotzdem", 0);
  const rundeOffen = useRunden().length > 0;
  const ziel = neueAdresse() ? umzugsziel() : null, heute = tagesSchluessel(Date.now());
  const leer = bereit && ![stapel, karten, faecher].some((l) => l.some((x) => !x.deleted));
  const lage = !bereit || trotzdem() ? null : umzugslage({ ziel, umgezogen, spaeter, heute, rundeOffen, leer });
  return {
    ankunft: ankunft !== undefined, lage, ziel,
    fertig: () => setUmgezogen({ zeit: Date.now() }),
    vertagen: () => setSpaeter(heute),
    bleiben: () => { try { sessionStorage.setItem(TROTZDEM, "ja"); } catch { /* dann fragt es wieder */ } setHierBleiben(hierBleiben + 1); },
  };
}
