/* Der Lerntag (core/util.js) als Zustand; wechselt auch in einer App, die über Nacht offen blieb. */
import { useEffect, useState } from "react";
import { tagesSchluessel } from "../core/util.js";

export function useLerntag() {
  const [tag, setTag] = useState(() => tagesSchluessel());
  useEffect(() => {
    const sehen = () => { if (document.visibilityState === "visible") setTag(tagesSchluessel()); };
    sehen();
    const takt = setInterval(sehen, 60000);
    document.addEventListener("visibilitychange", sehen);
    return () => { clearInterval(takt); document.removeEventListener("visibilitychange", sehen); };
  }, []);
  return tag;
}
