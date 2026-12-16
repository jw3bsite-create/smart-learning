# Konto-Einsicht für den Verwalter – Entwurf

*16.12.2026 · aus der Liste „Anchor – Verbesserungsvorschläge“ · **nicht gebaut, nicht live, nicht geprüft***

## Was gewünscht ist

Der Verwalter (wer Einladungen verschickt, Regel 155) sieht zu jedem eingeladenen
Konto: wie viel gelernt wurde (Lernzeit) und **welche Fächer und Stapel es gibt** –
nur Namen und Zahlen, **keinen Inhalt** von Karten, keine Antworten, keine Noten.

## Warum es hier nur ein Entwurf ist

- Die Prüfung braucht ein echtes Supabase-Projekt mit mehreren Konten und den
  Zeilenregeln (RLS). In der Cloud-Umgebung dieser Sitzung gibt es das nicht. Eine
  Funktion mit `security definer`, die fremde Zeilen liest, ist genau die Stelle, an
  der ein Fehler alle Daten aller Konten offenlegt. So etwas geht nicht ungeprüft live.
- **Die Eingeladenen müssen es wissen.** Wer eingeladen wird, sollte vor dem ersten
  Abgleich lesen, dass der Verwalter Lernzeit und Stapelnamen sieht. Sonst ist es
  heimliche Überwachung. Vorschlag: Satz in der Einladungs-Erklärung und in
  „Wer kann meine Daten sehen?“ (`core/hilfe.js`, `datenschutz`), dazu ein Schalter
  „Verwalter darf meine Lernzeit sehen“ beim Eingeladenen (Vorgabe: aus).

## SQL-Entwurf (für eine spätere Fassung 8 von `wolke.sql`)

```sql
-- Einwilligung: der Eingeladene schaltet die Einsicht selbst frei.
create table if not exists public.anchor_einsicht (
  user_id uuid primary key references auth.users (id) on delete cascade,
  erlaubt boolean not null default false,
  geaendert timestamptz not null default now()
);
alter table public.anchor_einsicht enable row level security;
-- Jeder liest und ändert nur die eigene Zeile.
create policy anchor_einsicht_eigen on public.anchor_einsicht
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Nur der Verwalter, nur Konten mit Einwilligung, nur Namen und Zahlen.
create or replace function public.anchor_konto_einsicht()
  returns table (
    konto uuid, email text, zuletzt timestamptz,
    lernminuten_7 integer, lernminuten_30 integer,
    faecher text[], stapel text[]
  )
  language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.anchor_verwalter where user_id = auth.uid()) then
    raise exception 'ANCHOR_KEIN_VERWALTER';
  end if;
  return query
  select u.id, u.email::text, u.last_sign_in_at,
    coalesce((select sum(((z.daten->>'ende')::bigint - (z.daten->>'beginn')::bigint) / 60000)::integer
      from public.karteikasten z
      where z.user_id = u.id and z.art = 'lernzeit' and not z.deleted
        and (z.daten->>'beginn')::bigint > (extract(epoch from now() - interval '7 days') * 1000)), 0),
    coalesce((select sum(((z.daten->>'ende')::bigint - (z.daten->>'beginn')::bigint) / 60000)::integer
      from public.karteikasten z
      where z.user_id = u.id and z.art = 'lernzeit' and not z.deleted
        and (z.daten->>'beginn')::bigint > (extract(epoch from now() - interval '30 days') * 1000)), 0),
    array(select f.daten->>'name' from public.karteikasten f
      where f.user_id = u.id and f.art = 'subjects' and not f.deleted order by 1),
    array(select s.daten->>'title' from public.karteikasten s
      where s.user_id = u.id and s.art = 'sets' and not s.deleted order by 1)
  from auth.users u
  join public.anchor_einsicht e on e.user_id = u.id and e.erlaubt
  where u.id <> auth.uid()
  order by u.email;
end $$;
```

Offen beim Entwurf: ob `art` in der Tabelle wirklich `lernzeit`, `subjects`, `sets`
heißt (so heißen die Ablagen in `db.js`; vor dem Einbau in `cloud.js` nachsehen),
und ob die Felder `beginn`/`ende` (ms) in jeder Fassung der Lernzeitblöcke stehen.

## Oberfläche (Entwurf)

- Einstellungen → Cloud, nur beim Verwalter: unter „Einladungen“ ein Abschnitt
  „Konten“ mit je einer Zeile: Adresse, zuletzt angemeldet, „7 Tage: 2 h 10 min“,
  aufklappbar die Fächer und Stapel als Namen.
- Beim Eingeladenen: Schalter „Der Verwalter darf meine Lernzeit und Stapelnamen
  sehen“ mit dem Satz, was genau sichtbar wird.

## Prüfung, bevor es live geht

1. Echtes Projekt mit drei Konten: Verwalter, Eingeladener mit, einer ohne Einwilligung.
2. Ohne Einwilligung: keine Zeile. Als Nicht-Verwalter: Fehler.
3. Direkter Zugriff auf `anchor_einsicht` fremder Konten: verweigert.
4. `test/wolke.test.js` erweitern (jede `rpc` steht in `wolke.sql`).
