#!/usr/bin/env python3
"""Stapeldatei für Anchor prüfen — ohne das Repository der App.

    python3 pruefen.py <datei.json|datei.csv> [weitere ...]

Dieselben Regeln wie `stapeldateiLesen` (src/core/stapeldatei.js) und
`stapelPruefen` (src/core/stapelpruefung.js), nur ohne KaTeX: Ob eine Formel
sich setzen lässt, prüft erst das Werkzeug im Repository
(werkzeug/stapeldatei-pruefen.mjs). Ändern sich dort die Regeln, gehört die
Änderung auch hierher; test/stapelpruefung.test.js vergleicht beide.

Mit --json vorneweg: die Meldungen je Datei als JSON (für die Prüfung).

Ausgang: 0 = gut, 1 = Fehler (die App liest die Datei nicht),
2 = nur Warnungen (die App liest sie, aber etwas stimmt fast sicher nicht).
"""

import csv
import io
import json
import os
import re
import sys

FORMAT = "anchor-stapel"
FORMAT_FRUEHER = {"smart-learning-stapel", "deep-learning-stapel", "deep-dive-stapel"}
FASSUNG = 1
ARTEN = {"frei", "cloze", "bild", "mehrschritt", "aufgabe"}
NAMEN = {"frei": "frei", "cloze": "Lückentext", "mehrschritt": "Rechenweg", "aufgabe": "Aufgabe"}

VERSCHLUCKT = {
    "\f": "\\f… (etwa \\frac)",
    "\b": "\\b… (etwa \\beta, \\bar)",
    "\t": "\\t… (etwa \\times, \\theta, \\text)",
    "\r": "\\r… (etwa \\rho, \\right, \\rightarrow)",
}

KOPF = {
    "abschnitt": ["thema", "themen", "abschnitt", "kapitel", "ueberschrift", "gruppe", "topic", "section"],
    "vorderseite": ["vorderseite", "vorne", "begriff", "frage", "term", "front", "wort", "aufgabe"],
    "rueckseite": ["rueckseite", "hinten", "antwort", "definition", "erklaerung", "bedeutung", "back", "loesung"],
    "hinweis": ["hinweis", "tipp", "hint", "eselsbruecke"],
    "pflichtbegriffe": ["pflichtbegriffe", "pflicht", "schluesselwoerter"],
}


def text(w):
    return "" if w is None else str(w).strip()


def cloze_anzahl(t):
    return len(re.findall(r"\{\{(.+?)\}\}", t or ""))


def cloze_stuecke(t):
    """Text und Lücken eines Lückentexts, wie `clozeTeile` in core/model.js."""
    return [x for x in re.split(r"\{\{(.+?)\}\}", t or "") if x]


def offen(t):
    """Geht ein Paar nicht auf? `$$` und `$` je für sich gezählt, ohne `\\$`."""
    s = str(t).replace("\\$", "")
    return s.count("$$") % 2 == 1 or s.replace("$$", "").count("$") % 2 == 1


def schluss(s, ab, zeichen):
    for j in range(ab, len(s)):
        if s.startswith(zeichen, j) and s[j - 1] != "\\":
            return j
    return -1


def formel_bei(s, i):
    """Wie `formelBei` in core/formel.js: (Ende, Inhalt oder None, abgesetzt)."""
    if s[i + 1:i + 2] == "$":
        j = schluss(s, i + 2, "$$")
        inhalt = "" if j < 0 else s[i + 2:j].strip()
        return (j + 2, inhalt, True) if inhalt else (i + 2, None, False)
    j = schluss(s, i + 1, "$")
    vor_block = j > 0 and s[j + 1:j + 2] == "$" and s[j - 1].isspace()
    if j < 0 or vor_block:
        return (i + 1, None, False)
    return (j + 1, s[i + 1:j], False)


def teile(s):
    """Wie `teile` in core/formel.js: [(ist_formel, inhalt, abgesetzt), ...]."""
    s = str(s or "")
    stuecke, rest, i = [], "", 0
    while i < len(s):
        if s[i] == "\\" and s[i + 1:i + 2] == "$":
            rest += "$"
            i += 2
            continue
        if s[i] != "$":
            rest += s[i]
            i += 1
            continue
        ende, inhalt, block = formel_bei(s, i)
        if inhalt is None:
            rest += s[i:ende]
        else:
            if rest:
                stuecke.append((False, rest, False))
                rest = ""
            stuecke.append((True, inhalt, block))
        i = ende
    if rest:
        stuecke.append((False, rest, False))
    return stuecke


def kernpunkte(t):
    aus = []
    for z in str(t or "").splitlines():
        m = re.match(r"^\s*•\s*(.*)$", z)
        if m and m.group(1).strip():
            aus.append(m.group(1).strip())
    return aus


def karte_lesen(roh, nr, fehler, hinweise):
    wo = "Karte %d" % nr
    if not isinstance(roh, dict):
        fehler.append(wo + " ist keine Karte.")
        return None
    # Lücken in der Vorderseite machen einen Lückentext, auch ohne "art".
    art = text(roh.get("art") or "frei").lower()
    if art == "frei" and cloze_anzahl(text(roh.get("vorderseite", roh.get("term")))):
        art = "cloze"
    if art == "bild":
        fehler.append(wo + ": Bildkarten lassen sich nicht über eine Stapeldatei anlegen.")
        return None
    if art not in ARTEN:
        fehler.append(wo + ": unbekannte Art „" + art + "“.")
        return None
    vorn = text(roh.get("vorderseite", roh.get("term")))
    hinten = text(roh.get("rueckseite", roh.get("definition")))
    karte = {"art": art, "term": vorn, "definition": hinten,
             "abschnitt": text(roh.get("abschnitt")), "operator": text(roh.get("operator"))}
    if art == "aufgabe":
        if not vorn:
            fehler.append(wo + " hat keine Aufgabenstellung.")
            return None
        if not hinten:
            fehler.append(wo + " hat keinen Erwartungshorizont.")
            return None
        return karte
    if not vorn:
        fehler.append(wo + " hat keine Vorderseite.")
        return None
    if art == "mehrschritt":
        liste = roh.get("schritte") if isinstance(roh.get("schritte"), list) else []
        schritte = []
        for s in liste:
            antwort = text(s) if isinstance(s, str) else text((s or {}).get("antwort") if isinstance(s, dict) else None)
            if antwort:
                schritte.append(antwort)
        if not schritte:
            fehler.append(wo + " ist ein Rechenweg ohne Schritte.")
            return None
        if len(schritte) < len(liste):
            hinweise.append(wo + ": Schritte ohne Antwort wurden weggelassen.")
        karte["schritte"] = schritte
        return karte
    if art == "cloze":
        if not cloze_anzahl(vorn):
            fehler.append(wo + " ist ein Lückentext ohne Lücke. Lücken stehen in {{doppelten Klammern}}.")
            return None
        return karte
    if not hinten:
        fehler.append(wo + " hat keine Rückseite.")
        return None
    return karte


def texte_der_karte(k):
    felder = []
    if not isinstance(k, dict):
        return felder

    def nimm(name, w):
        if isinstance(w, str) and w:
            felder.append((name, w))

    nimm("vorderseite", k.get("vorderseite", k.get("term")))
    nimm("rueckseite", k.get("rueckseite", k.get("definition")))
    nimm("hinweis", k.get("hinweis", k.get("hint")))
    nimm("abschnitt", k.get("abschnitt"))
    for i, s in enumerate(k.get("schritte") if isinstance(k.get("schritte"), list) else []):
        if isinstance(s, str):
            nimm("schritt %d" % (i + 1), s)
        elif isinstance(s, dict):
            nimm("schritt %d frage" % (i + 1), s.get("frage"))
            nimm("schritt %d antwort" % (i + 1), s.get("antwort"))
    return felder


def text_pruefen(wo, inhalt, warnungen):
    for zeichen, gemeint in VERSCHLUCKT.items():
        if zeichen in inhalt:
            warnungen.append(wo + ": enthält ein Steuerzeichen — wohl " + gemeint
                             + " mit einfachem Backslash. In JSON jeden Backslash doppelt schreiben (\\\\).")
            return
    stuecke = teile(inhalt)
    for formel, s, block in stuecke:
        if formel and (re.search(r"\n(u|eq|abla|ot|otin)(?![a-zA-Z])", s) if block else "\n" in s):
            warnungen.append(wo + ": Zeilenumbruch in einer Formel — wohl \\n… (\\nu, \\neq, \\not) mit einfachem Backslash.")
    uebrig = "".join(s for formel, s, _ in teile(inhalt.replace("\\$", "")) if not formel)
    if "$$" in uebrig:
        warnungen.append(wo + ": $$ ohne Gegenstück. Eine abgesetzte Formel steht zwischen $$ und $$.")
    elif offen(inhalt) and "$" in uebrig:
        warnungen.append(wo + ": ein einzelnes $ ohne Gegenstück. Formeln stehen zwischen zwei $, ein echtes Dollarzeichen ist \\$.")


def flach(t):
    t = text(t).lower().replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss")
    return re.sub(r"[^a-z]", "", t)


def trenner_raten(inhalt):
    zaehl = {"\t": 0, ";": 0, ",": 0}
    in_a = False
    for z in inhalt:
        if z == '"':
            in_a = not in_a
        elif not in_a and z == "\n":
            break
        elif not in_a and z in zaehl:
            zaehl[z] += 1
    for t in ("\t", ";", ","):
        if zaehl[t]:
            return t
    return None


def tabelle_lesen(inhalt, fehler, hinweise):
    trenner = trenner_raten(inhalt)
    if not trenner:
        fehler.append("Das ist weder eine Stapeldatei (kein gültiges JSON) noch eine Tabelle (kein Tabulator, Semikolon oder Komma).")
        return None, None
    zeilen = [[f.strip() for f in z] for z in csv.reader(io.StringIO(inhalt.lstrip("﻿")), delimiter=trenner)]
    zeilen = [z for z in zeilen if any(z)]
    if not zeilen:
        fehler.append("In der Tabelle steht keine Karte.")
        return None, None
    kopf = [flach(k) for k in zeilen[0]]
    spalte = {}
    for feld, namen in KOPF.items():
        for i, k in enumerate(kopf):
            if k in namen:
                spalte[feld] = i
                break
    if "vorderseite" in spalte or "rueckseite" in spalte:
        zeilen = zeilen[1:]
        frei = [i for i in range(len(kopf)) if i not in spalte.values()]
        spalte.setdefault("vorderseite", frei.pop(0) if frei else None)
        spalte.setdefault("rueckseite", frei.pop(0) if frei else None)
    elif "abschnitt" in spalte:
        zeilen = zeilen[1:]
        frei = [i for i in range(len(kopf)) if i != spalte["abschnitt"]]
        spalte["vorderseite"], spalte["rueckseite"] = (frei + [None, None])[:2]
    else:
        breite = max(len(z) for z in zeilen)
        if breite >= 3:
            spalte.update(abschnitt=0, vorderseite=1, rueckseite=2)
            hinweise.append("Drei Spalten ohne Kopfzeile: Die erste gilt als Thema (Abschnitt).")
        else:
            spalte.update(vorderseite=0, rueckseite=1)
    karten, rohe, thema, ohne = [], [], "", 0
    for z in zeilen:
        def wert(feld):
            i = spalte.get(feld)
            return z[i] if i is not None and i < len(z) else ""
        if "abschnitt" in spalte and wert("abschnitt"):
            thema = wert("abschnitt")
        vorn, hinten = wert("vorderseite"), wert("rueckseite")
        if not vorn and not hinten:
            continue
        luecke = re.search(r"\{\{.+?\}\}", vorn)
        if not vorn or (not hinten and not luecke):
            ohne += 1
            continue
        roh = {"vorderseite": vorn, "rueckseite": hinten, "hinweis": wert("hinweis"), "abschnitt": thema}
        k = karte_lesen(roh, len(karten) + 1, fehler, hinweise)
        if k:
            karten.append(k)
            rohe.append(roh)
    if ohne:
        hinweise.append(("Eine Zeile" if ohne == 1 else "%d Zeilen" % ohne) + " ohne Vorder- oder Rückseite übersprungen.")
    if not karten:
        fehler.append("In der Tabelle steht keine Karte.")
        return None, None
    return {"titel": "", "fach": "", "karten": karten}, rohe


def falscher_backslash(roh):
    m = re.search(r'(^|[^\\])((?:\\\\)*)\\([^"\\/bfnrtu])', roh)
    if not m:
        return None
    stelle = m.start() + len(m.group(1)) + len(m.group(2))
    return roh[:stelle].count("\n") + 1, roh[stelle:stelle + 12].split("\n")[0]


def pruefen(inhalt, dateiname=""):
    fehler, hinweise, warnungen = [], [], []
    roh = re.sub(r"\s*```$", "", re.sub(r"^```[a-zA-Z]*\s*", "", inhalt.strip()))
    titel_datei = re.sub(r"\.[a-zA-Z0-9]{1,5}$", "", os.path.basename(dateiname)).replace("_", " ").strip()
    if not re.match(r"^\s*(```[a-z]*\s*)?[{\[]", inhalt, re.I):
        stapel, rohe = tabelle_lesen(inhalt, fehler, hinweise)
        if stapel:
            stapel["titel"] = titel_datei or "Eingelesener Stapel"
    else:
        try:
            daten = json.loads(roh)
        except json.JSONDecodeError as e:
            fehler.append("Das ist keine lesbare Stapeldatei (kein gültiges JSON).")
            stelle = falscher_backslash(roh)
            if stelle:
                fehler.append("Zeile %d: „%s“ — ein Backslash, den JSON nicht kennt. " % stelle
                              + "Jeden Backslash doppelt schreiben, also \\\\cdot statt \\cdot.")
            else:
                fehler.append("JSON: %s (Zeile %d, Spalte %d)" % (e.msg, e.lineno, e.colno))
            return None, fehler, hinweise, warnungen
        stapel, rohe = None, None
        if not isinstance(daten, dict):
            fehler.append("Das ist keine Stapeldatei.")
        elif daten.get("format") and daten["format"] != FORMAT and daten["format"] not in FORMAT_FRUEHER:
            fehler.append("Unbekanntes Format „%s“." % daten["format"])
        elif isinstance(daten.get("fassung"), (int, float)) and daten["fassung"] > FASSUNG:
            fehler.append("Die Datei stammt aus einer neueren Fassung der App.")
        elif not isinstance(daten.get("karten"), list) or not daten["karten"]:
            fehler.append("Die Datei enthält keine Karten.")
        else:
            rohe = daten["karten"]
            karten = [karte_lesen(k, i + 1, fehler, hinweise) for i, k in enumerate(rohe)]
            if not fehler:
                stapel = {"titel": text(daten.get("titel")) or titel_datei or "Eingelesener Stapel",
                          "fach": text(daten.get("fach")), "karten": karten}
    if fehler or not stapel:
        return None, fehler, hinweise, warnungen

    for i, k in enumerate(stapel["karten"]):
        wo = "Karte %d" % (i + 1)
        for feld, w in texte_der_karte(rohe[i]):
            text_pruefen("%s (%s)" % (wo, feld), w, warnungen)
        if k["art"] == "aufgabe":
            punkte = kernpunkte(k["definition"])
            if not punkte:
                warnungen.append(wo + ": Erwartungshorizont ohne Zeilen mit „•“ — dann gibt es nichts abzuhaken.")
            elif not any(re.match(r"^\(\s*\d", z) for z in punkte):
                warnungen.append(wo + ": Erwartungshorizont ohne Punkte. Schreibweise: „• (3) …“.")
            if not k["operator"]:
                warnungen.append(wo + ": Aufgabe ohne Operator (nenne, erläutere, berechne …).")
        if k["art"] == "cloze" and any(offen(x) for x in cloze_stuecke(k["term"])):
            warnungen.append(wo + ": eine Lücke steht mitten in einer Formel. Die ganze Formel in die Lücke: {{$…$}}.")
        if k["art"] == "mehrschritt" and len(k["schritte"]) < 2:
            warnungen.append(wo + ": Rechenweg mit nur einem Schritt — dann besser eine gewöhnliche Karte.")
    gesehen = {}
    for i, k in enumerate(stapel["karten"]):
        schluessel = re.sub(r"\s+", " ", k["term"]).strip().lower()
        if not schluessel:
            continue
        if schluessel in gesehen:
            warnungen.append("Karte %d hat dieselbe Vorderseite wie Karte %d." % (i + 1, gesehen[schluessel]))
        else:
            gesehen[schluessel] = i + 1
    return stapel, fehler, hinweise, warnungen


def main(dateien):
    if dateien[:1] == ["--json"]:
        # Für die Prüfung im Repository: dieselben Meldungen, maschinenlesbar.
        aus = {}
        for datei in dateien[1:]:
            with open(datei, encoding="utf-8") as f:
                stapel, fehler, hinweise, warnungen = pruefen(f.read(), datei)
            aus[os.path.basename(datei)] = {"gelesen": bool(stapel), "fehler": fehler,
                                            "warnungen": warnungen, "hinweise": hinweise}
        print(json.dumps(aus, ensure_ascii=False))
        return 0
    if not dateien:
        print("Aufruf: python3 pruefen.py <datei> [weitere ...]", file=sys.stderr)
        return 64
    ausgang = 0
    for datei in dateien:
        try:
            with open(datei, encoding="utf-8") as f:
                inhalt = f.read()
        except OSError as e:
            print("✗ %s: nicht lesbar (%s)" % (datei, e.strerror))
            ausgang = 1
            continue
        stapel, fehler, hinweise, warnungen = pruefen(inhalt, datei)
        if stapel and not warnungen:
            arten = {}
            for k in stapel["karten"]:
                arten[k["art"]] = arten.get(k["art"], 0) + 1
            abschnitte = len({k["abschnitt"] for k in stapel["karten"] if k["abschnitt"]})
            print("✓ %s: „%s“%s, %d %s: %s%s" % (
                datei, stapel["titel"],
                " (Fach %s)" % stapel["fach"] if stapel["fach"] else " (ohne Fach)",
                len(stapel["karten"]), "Karte" if len(stapel["karten"]) == 1 else "Karten",
                ", ".join("%d %s" % (n, NAMEN.get(a, a)) for a, n in arten.items()),
                (", %d %s" % (abschnitte, "Abschnitt" if abschnitte == 1 else "Abschnitte")) if abschnitte else ""))
        else:
            print(("! %s: liest sich, aber:" if stapel else "✗ %s: wird nicht eingelesen") % datei)
            ausgang = 1 if (not stapel or ausgang == 1) else 2
        for f in fehler:
            print("  Fehler: " + f)
        for w in warnungen:
            print("  Warnung: " + w)
        for h in hinweise:
            print("  Hinweis: " + h)
    return ausgang


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
