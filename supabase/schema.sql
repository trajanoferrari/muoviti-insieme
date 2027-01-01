-- Muoviti Insieme — registro delle persone su Supabase (progetto di Trajano)
-- RLS attivo su tutto e NESSUNA policy per anon/authenticated:
-- si accede solo dal Worker Cloudflare con la chiave service_role (secret server-side).
create extension if not exists pgcrypto;

create table if not exists public.muoviti_waitlist (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  age int,
  email text not null,
  whatsapp text not null,
  availability text,
  consent boolean not null default false,
  whatsapp_optin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.muoviti_profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  ranking_consent boolean not null default false,
  recovery_code_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.muoviti_presences (
  profile_id uuid not null references public.muoviti_profiles(id) on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (profile_id, day)
);

create table if not exists public.muoviti_awards (
  profile_id uuid not null references public.muoviti_profiles(id) on delete cascade,
  kind text not null,          -- 'sigillo_mese' (25 presenze nel mese)
  period text not null,        -- 'YYYY-MM'
  created_at timestamptz not null default now(),
  primary key (profile_id, kind, period)
);

alter table public.muoviti_waitlist  enable row level security;
alter table public.muoviti_profiles  enable row level security;
alter table public.muoviti_presences enable row level security;
alter table public.muoviti_awards    enable row level security;
-- Nessuna policy: anon e authenticated non leggono/scrivono nulla.
-- La classifica pubblica espone solo nome (primo nome) e conteggio, solo con ranking_consent.
