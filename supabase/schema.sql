-- ============================================================
-- Parkplatz M-VS : vollständiges Datenbank-Schema
-- Im Supabase Dashboard: SQL Editor -> New query -> einfügen -> Run
-- Das Skript kann mehrfach ausgeführt werden (idempotent).
-- ============================================================

create extension if not exists btree_gist;

-- ------------------------------------------------------------
-- Buchungen
-- ------------------------------------------------------------
create table if not exists public.bookings (
  id          uuid primary key default gen_random_uuid(),
  resource    text not null check (resource in ('parkplatz', 'toitoi')),
  name        text not null check (char_length(btrim(name)) between 1 and 60),
  start_at    timestamptz not null,
  end_at      timestamptz not null,
  series_id   uuid,                        -- gleiche ID = wiederkehrende Serie
  created_at  timestamptz not null default now(),

  constraint bookings_end_after_start check (end_at > start_at),

  -- Harte Garantie gegen Doppelbuchungen / Überschneidungen:
  -- Pro Ressource dürfen sich keine Zeiträume überlappen.
  constraint bookings_no_overlap exclude using gist (
    resource with =,
    tstzrange(start_at, end_at, '[)') with &&
  )
);

create index if not exists bookings_start_idx  on public.bookings (start_at);
create index if not exists bookings_end_idx    on public.bookings (end_at);
create index if not exists bookings_series_idx on public.bookings (series_id)
  where series_id is not null;

-- ------------------------------------------------------------
-- Einstellungen (Schlüssel/Wert)
-- ------------------------------------------------------------
create table if not exists public.settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);

insert into public.settings (key, value) values
  ('app_title',         '"Parkplatz M‑VS"'),
  ('app_subtitle',      '"Parkplatz für Vertriebsservices & Freunde"'),
  ('blocked_parkplatz', 'false'),
  ('blocked_toitoi',    'false')
on conflict (key) do nothing;

-- ------------------------------------------------------------
-- Fehlversuche (Schutz gegen PIN-/Passwort-Raten)
-- ------------------------------------------------------------
create table if not exists public.pin_attempts (
  id          bigint generated always as identity primary key,
  ip          text not null,
  scope       text not null check (scope in ('pin', 'admin')),
  created_at  timestamptz not null default now()
);

create index if not exists pin_attempts_lookup_idx
  on public.pin_attempts (ip, scope, created_at desc);

-- ------------------------------------------------------------
-- Sicherheit: Row Level Security aktivieren, KEINE Policies.
-- Damit hat niemand von aussen (anon key) Zugriff.
-- Die App greift nur serverseitig mit dem service_role Key zu.
-- ------------------------------------------------------------
alter table public.bookings     enable row level security;
alter table public.settings     enable row level security;
alter table public.pin_attempts enable row level security;

-- ------------------------------------------------------------
-- Rechte für den serverseitigen Zugriff (service_role).
-- Neuere Supabase-Projekte vergeben diese Rechte nicht mehr automatisch.
-- ------------------------------------------------------------
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
