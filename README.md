# Muoviti Insieme — sito e registro

Comunità del mattino a Catania (55–74 anni): ginnastica funzionale con Alessandra,
danza e musica con Trajano, camminata con le cuffie, caffè insieme.
Signature: *muoversi, sentirsi vivi, insieme*.

## Architettura (una fonte, tre superfici)
- **GitHub** (questo repo, account trajanoferrari): fonte unica del codice.
- **Cloudflare** (account di Trajano): pubblicazione primaria su **muovitiinsieme.it**.
  Worker `muoviti-insieme` serve `public/` e l'API `/api/*`.
- **Netlify** (account di Trajano): mirror/preview dello stesso repo, publish `public/`.
  Nessun database su Netlify: il frontend chiama l'API Cloudflare.
- **Supabase** (account di Trajano): registro delle persone — lista di attesa, profili,
  presenze, stelle/sigilli, classifica mensile con consenso. Schema in `supabase/schema.sql`,
  RLS attivo senza policy pubbliche; accesso solo dal Worker con chiave service_role
  come secret Cloudflare (`SUPABASE_SERVICE_KEY`), mai nel repo.
- **Register.it**: dominio muovitiinsieme.it registrato a nome di Trajano Ferrari
  (scadenza 01-01-2028, rinnovo automatico).

## Deploy
- Cloudflare: `wrangler deploy` (o API). Variabile `SUPABASE_URL` in wrangler.toml,
  secret `SUPABASE_SERVICE_KEY` da impostare una volta.
- Netlify: collega questo repo, publish directory `public`, nessuna build.
- Supabase: esegui `supabase/schema.sql` nel SQL editor del progetto.

## Regole del registro
- Presenza autodichiarata, sulla fiducia; una al giorno (fuso Europe/Rome).
- Stelle a 7 e 15 presenze totali; Sigillo del mese a 25 presenze nello stesso mese.
- Classifica mensile top 20, riparte ogni mese, solo con consenso esplicito, solo primo nome.
- Profilo gratuito senza password: codice di recupero mostrato una volta, hash nel database.
