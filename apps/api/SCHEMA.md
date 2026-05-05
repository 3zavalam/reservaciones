# DB Schema — Supabase

```sql
-- TABLES
create table venues (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  admin_user_id uuid not null references auth.users(id) on delete cascade
);

create table tables (
  id              uuid primary key default gen_random_uuid(),
  venue_id        uuid not null references venues(id) on delete cascade,
  table_number    text not null,
  capacity        int not null,
  min_spend       numeric(10,2) default 0,
  pos_x  float,
  pos_y  float,
  is_active       boolean default true,
  schedule_config jsonb default '{}'::jsonb,
  unique (venue_id, table_number)
);

create table reservations (
  id                uuid primary key default gen_random_uuid(),
  table_id          uuid not null references tables(id) on delete cascade,
  customer_name     text not null,
  customer_phone    text,
  occupants         int not null,
  business_date     date not null,
  status            text not null default 'pending'
                      check (status in ('pending','arrived','no_show','cancelled')),
  confirmation_code text unique not null default upper(substring(gen_random_uuid()::text, 1, 8)),
  created_at        timestamptz default now()
);

create table rp_tokens (
  id           uuid primary key default gen_random_uuid(),
  venue_id     uuid not null references venues(id) on delete cascade,
  token        text unique not null,
  business_date date not null,
  expires_at   timestamptz not null,
  created_at   timestamptz default now()
);

-- Indexes
create index on reservations(table_id, business_date);
create index on tables(venue_id);

-- RLS
alter table venues       enable row level security;
alter table tables       enable row level security;
alter table reservations enable row level security;
alter table rp_tokens    enable row level security;

-- VENUES: admin solo ve su propio venue
create policy "admin_own_venue" on venues
  for all
  using (admin_user_id = auth.uid());

-- TABLES: admin solo ve tables de su venue
create policy "admin_own_tables" on tables
  for all
  using (
    venue_id in (
      select id from venues where admin_user_id = auth.uid()
    )
  );

-- RESERVATIONS: admin ve las de su venue; público puede insertar
create policy "admin_own_reservations" on reservations
  for all
  using (
    table_id in (
      select t.id from tables t
      join venues v on v.id = t.venue_id
      where v.admin_user_id = auth.uid()
    )
  );

create policy "public_insert_reservation" on reservations
  for insert
  with check (true);

-- RP TOKENS: admin solo ve los de su venue
create policy "admin_own_rp_tokens" on rp_tokens
  for all
  using (
    venue_id in (
      select id from venues where admin_user_id = auth.uid()
    )
  );
```

## Notas
- `tables.schedule_config` (jsonb): config por día de la semana, ej. `{"friday": {"min_spend": 500, "active": true}}`
- `reservations.status`: `pending` | `arrived` | `no_show` | `cancelled`
- `reservations.confirmation_code`: generado automáticamente por Postgres, ej. `A3F92B1C`
- La API usa **Service Key** (bypasea RLS) — las políticas aplican solo al frontend directo
