# Sicherheit und Fehlerscan, bevor die Klasse Anchor bekommt

Stand: 4.12.2026 (30 Minuten Durchsicht)

## Gefunden und behoben

1. **Datenbank-Sicherung im öffentlichen Repo.**
   - `Supabase/db_cluster-09-09-2026@18-43-02.backup.gz` lag seit September im
     Repo. Darin standen ein Konto (E-Mail, Passwort-Hash), eine Sitzung und
     ein Refresh-Token, der damals nicht widerrufen war. Karteninhalte und
     Dateien waren keine darin.
   - Die Datei ist jetzt aus dem Repo entfernt, und `.gitignore` schließt
     Datenbank- und Sicherungsdateien aus.
   - Sie steht aber noch in der Git-Geschichte. **Selbst zu tun:**
     Einstellungen → Cloud → Passwort ändern, mit „andere Geräte abmelden“.
     Das macht den alten Token wertlos. Ob die Geschichte umgeschrieben werden
     soll, entscheidest du; das braucht einen erzwungenen Push auf main.
   - Sonst in der Geschichte: eine frühe Sicherung vom 2.9.2026, nur mit
     Beispieldaten und den Namen von sechs Schulfächern. Unkritisch.
2. **Sicherheitsregel für den Browser (CSP).** Der gebaute `index.html`
   erlaubt jetzt nur noch Skripte von der eigenen Adresse: kein eval, keine
   Plugins, kein fremdes `<base>`. Sollte je fremdes HTML aus einer
   Stapeldatei, einer Quizlet-Seite oder einer Karte ins Dokument gelangen,
   läuft darin kein Skript, das die Cloud-Anmeldung und damit alle Daten
   mitnehmen könnte.
   - Geprüft: Oberflächentest, alle Seiten am Handy und am PC, Formeln,
     Formel-Editor. Keine Verstöße.
   - Nicht im Browser geprüft: das Einlesen einer PDF. pdf.js lädt aber nur
     von der eigenen Adresse.
3. **„Wer kann meine Karten und Punkte sehen?“** steht neu unter Fragen zur
   App. In der Cloud-Einrichtung steht ein Satz mit Verweis darauf, bevor man
   eine fremde Projektadresse einträgt.

## Geprüft, in Ordnung

- **Datenbankregeln (`wolke.sql`).**
  - Jede Kennung liest und schreibt nur ihre eigenen Zeilen.
    `karteikasten_schreiben` setzt `auth.uid()` selbst ein.
  - Der Bildspeicher ist privat, je Kennung ein eigener Ordner.
  - Die Funktionen ohne Anmeldung (Push, Kurzbefehl) antworten nur mit einem
    Schlüssel von mindestens 32 Zeichen und geben nur Zahlen heraus.
- **Schlüssel.** Die für Sprachmodell, Cloud, Kurzbefehl und Push stehen in
  eigenen Einträgen und gehen weder in Sicherungsdateien noch in die
  Notsicherung noch in den Abgleich.
- **Formeln.** KaTeX läuft ohne `trust`; das ist die einzige Stelle mit
  `innerHTML`.
- **Repo.** Keine E-Mail-Adressen, Projektadressen oder Schlüssel in
  Dateien; Notizen ohne persönliche Angaben.
- **Fehlerscan.**
  - Hooks-Regeln eingehalten, keine überdeckten Importe.
  - 733 Prüfungen grün, Oberflächentest grün.
  - Alle Seiten am Handy und am PC ohne Absturz und ohne Konsolenfehler.

## Vorschläge, nach Nutzen geordnet

1. **Jede und jeder ein eigenes Supabase-Projekt** (oder ohne Cloud).
   - Teilen alle dein Projekt, siehst du in der Verwaltung alles, auch die
     Punkte der anderen. Das sind persönliche Daten, und du wärst dafür
     verantwortlich.
   - Ein eigenes Projekt kostet nichts. Die Anleitung steht unter
     Einstellungen → Cloud.
2. **Falls doch ein gemeinsames Projekt:**
   - in Supabase „Confirm email“ anlassen,
   - nach der Anmeldung der Klasse „Allow new users to sign up“ ausschalten,
   - „Leaked password protection“ an,
   - allen sagen, was 1. bedeutet.
   - Langfristig sauber wäre eine Verschlüsselung im Gerät: `daten` nur
     verschlüsselt in die Cloud, Schlüssel aus dem Passwort. Dann könnte
     auch der Besitzer des Projekts nichts lesen. Das ist ein größerer Umbau
     mit Folgen für den Abgleich (Noten-Mischen, Passwort vergessen = Daten
     weg) und kommt erst nach Rückfrage.
3. **Größenbegrenzung im Bildspeicher** (`file_size_limit` am Bucket
   `bilder`), damit niemand das kostenlose Kontingent füllt. Erlaubte
   Dateitypen nicht einschränken, solange nicht geprüft ist, wie Supabase mit
   `audio/webm;codecs=opus` umgeht — sonst gingen Tonaufnahmen nicht mehr hoch.
4. **Git-Geschichte bereinigen** (die Datenbank-Sicherung), nach dem
   Passwortwechsel. Danach bleibt die Datei höchstens in alten Kopien bei
   GitHub; der Token ist dann ohnehin wertlos.
5. **Ein kurzer Einstieg für neue Nutzer:** eine Seite, die beim ersten Start
   sagt, was Abrufen ist und dass ohne Cloud alles nur auf dem Gerät liegt.
   Bisher setzt die App voraus, dass man das Projekt kennt.
