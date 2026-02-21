-- ── EXTENSIONS ────────────────────────────────────────────
create extension if not exists postgis;
create extension if not exists "uuid-ossp";

-- ── ENUMS (match Prisma schema exactly) ───────────────────
create type user_role     as enum ('USER', 'STORE_ADMIN', 'SUPER_ADMIN');
create type user_tier     as enum ('BRONZE', 'SILVER', 'GOLD');
create type user_plan     as enum ('FREE', 'PREMIUM');
create type store_plan    as enum ('FREE', 'PRO', 'SPONSORED');
create type offer_type    as enum ('PERCENT_DISCOUNT', 'FLAT_DISCOUNT', 'BOGO', 'CASHBACK');
create type coupon_status as enum ('ACTIVE', 'REDEEMED', 'EXPIRED', 'INVALID');
create type ad_status     as enum ('ACTIVE', 'PAUSED', 'EXHAUSTED', 'ENDED');
create type activity_action as enum ('view', 'click', 'claim', 'search', 'save', 'dismiss');

-- ── USERS (extends Supabase auth.users) ───────────────────
create table public.users (
  id               uuid primary key references auth.users(id) on delete cascade,
  email            text unique not null,
  name             text not null,
  avatar_url       text,
  role             user_role    not null default 'USER',
  lat              float8,
  lng              float8,
  location         geography(Point, 4326),
  radius_pref      int          not null default 20,
  tier             user_tier    not null default 'BRONZE',
  reward_points    int          not null default 0,
  referral_code    text unique  default substr(md5(random()::text), 1, 8),
  referred_by      uuid         references public.users(id),
  plan             user_plan    not null default 'FREE',
  is_active        boolean      not null default true,
  is_deleted       boolean      not null default false,
  email_verified   boolean      not null default false,
  stripe_customer_id text,
  created_at       timestamptz  not null default now(),
  updated_at       timestamptz  not null default now()
);

-- ── STORES ────────────────────────────────────────────────
create table public.stores (
  id               uuid        primary key default uuid_generate_v4(),
  owner_id         uuid        not null references public.users(id) on delete cascade,
  name             text        not null,
  description      text,
  category         text        not null,
  lat              float8      not null,
  lng              float8      not null,
  location         geography(Point, 4326),
  address          text        not null,
  city             text        not null,
  logo_url         text,
  cover_url        text,
  phone            text,
  website          text,
  rating_avg       float8      not null default 0,
  total_ratings    int         not null default 0,
  plan             store_plan  not null default 'FREE',
  is_approved      boolean     not null default false,
  is_active        boolean     not null default true,
  is_deleted       boolean     not null default false,
  commission_rate  float8      not null default 0.05,
  stripe_customer_id text,
  stripe_subscription_id text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ── OFFERS ────────────────────────────────────────────────
create table public.offers (
  id                uuid        primary key default uuid_generate_v4(),
  store_id          uuid        not null references public.stores(id) on delete cascade,
  title             text        not null,
  description       text,
  offer_type        offer_type  not null,
  discount_value    float8      not null,
  min_purchase      float8      not null default 0,
  max_redemptions   int         not null default 100,
  redemptions_count int         not null default 0,
  max_per_user      int         not null default 1,
  valid_from        timestamptz not null default now(),
  valid_until       timestamptz not null,
  terms             text,
  image_url         text,
  is_active         boolean     not null default true,
  is_deleted        boolean     not null default false,
  is_boosted        boolean     not null default false,
  boost_budget      float8      not null default 0,
  boost_spent       float8      not null default 0,
  boost_radius      int         not null default 10,
  claims_last_24h   int         not null default 0,
  reward_points     int         not null default 10,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ── COUPONS ───────────────────────────────────────────────
create table public.coupons (
  id           uuid          primary key default uuid_generate_v4(),
  offer_id     uuid          not null references public.offers(id),
  user_id      uuid          not null references public.users(id),
  token        text          unique not null,
  qr_data      text          not null,
  claimed_at   timestamptz   not null default now(),
  redeemed_at  timestamptz,
  expires_at   timestamptz   not null,
  status       coupon_status not null default 'ACTIVE',
  ip_address   text,
  device_hash  text,
  unique (user_id, offer_id)
);

-- ── USER ACTIVITY ─────────────────────────────────────────
create table public.user_activity (
  id         uuid            primary key default uuid_generate_v4(),
  user_id    uuid            not null references public.users(id),
  offer_id   uuid            references public.offers(id),
  action     activity_action not null,
  category   text,
  session_id text,
  metadata   jsonb,
  created_at timestamptz     not null default now()
);

-- ── USER CATEGORY SCORES ──────────────────────────────────
create table public.user_category_scores (
  id         uuid        primary key default uuid_generate_v4(),
  user_id    uuid        not null references public.users(id),
  category   text        not null,
  score      float8      not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, category)
);

-- ── REWARD TRANSACTIONS ───────────────────────────────────
create table public.reward_transactions (
  id           uuid        primary key default uuid_generate_v4(),
  user_id      uuid        not null references public.users(id),
  type         text        not null check (type in ('earn', 'redeem')),
  points       int         not null,
  source       text        not null,
  reference_id uuid,
  balance_after int        not null,
  created_at   timestamptz not null default now()
);

-- ── ADS ───────────────────────────────────────────────────
create table public.ads (
  id          uuid        primary key default uuid_generate_v4(),
  store_id    uuid        not null references public.stores(id),
  offer_id    uuid        not null references public.offers(id),
  budget      float8      not null,
  spent       float8      not null default 0,
  radius      int         not null default 10,
  start_date  timestamptz not null default now(),
  end_date    timestamptz not null,
  impressions int         not null default 0,
  clicks      int         not null default 0,
  status      ad_status   not null default 'ACTIVE',
  stripe_payment_intent_id text,
  created_at  timestamptz not null default now()
);

-- ── PAYMENT TRANSACTIONS ──────────────────────────────────
create table public.payment_transactions (
  id                       uuid        primary key default uuid_generate_v4(),
  user_id                  uuid        references public.users(id),
  store_id                 uuid        references public.stores(id),
  type                     text        not null,
  amount                   float8      not null,
  currency                 text        not null default 'inr',
  status                   text        not null default 'pending',
  stripe_payment_intent_id text        unique,
  stripe_charge_id         text,
  metadata                 jsonb,
  created_at               timestamptz not null default now()
);

-- ── SUBSCRIPTIONS ─────────────────────────────────────────
create table public.subscriptions (
  id                      uuid        primary key default uuid_generate_v4(),
  entity_id               uuid        not null,
  entity_type             text        not null check (entity_type in ('user', 'store')),
  plan                    text        not null,
  status                  text        not null default 'active',
  stripe_subscription_id  text        unique,
  stripe_customer_id      text,
  current_period_start    timestamptz,
  current_period_end      timestamptz,
  cancel_at_period_end    boolean     not null default false,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

-- ── AUDIT LOGS ────────────────────────────────────────────
create table public.audit_logs (
  id            uuid        primary key default uuid_generate_v4(),
  actor_id      uuid        references public.users(id),
  actor_role    text,
  action        text        not null,
  resource_type text        not null,
  resource_id   uuid,
  ip_address    text,
  metadata      jsonb,
  created_at    timestamptz not null default now()
);

-- ── FEATURE FLAGS ─────────────────────────────────────────
create table public.feature_flags (
  id          uuid        primary key default uuid_generate_v4(),
  key         text        unique not null,
  value       boolean     not null default true,
  description text,
  updated_at  timestamptz not null default now()
);

-- ── INDEXES ───────────────────────────────────────────────
create index idx_stores_location      on public.stores using gist(location);
create index idx_stores_owner         on public.stores(owner_id);
create index idx_stores_approved      on public.stores(is_approved, is_active);
create index idx_offers_store         on public.offers(store_id);
create index idx_offers_active        on public.offers(is_active, valid_until);
create index idx_offers_boosted       on public.offers(is_boosted);
create index idx_coupons_token        on public.coupons(token);
create index idx_coupons_user         on public.coupons(user_id);
create index idx_coupons_status       on public.coupons(status);
create index idx_activity_user        on public.user_activity(user_id);
create index idx_activity_offer       on public.user_activity(offer_id);
create index idx_audit_created        on public.audit_logs(created_at desc);
create index idx_reward_user          on public.reward_transactions(user_id);

-- ── AUTO-SYNC GEOGRAPHY COLUMN ON STORES ─────────────────
create or replace function sync_store_location()
returns trigger language plpgsql as $$
begin
  if new.lat is not null and new.lng is not null then
    new.location := ST_SetSRID(ST_MakePoint(new.lng, new.lat), 4326)::geography;
  end if;
  return new;
end;
$$;
create trigger trg_store_location
before insert or update of lat, lng on public.stores
for each row execute function sync_store_location();

-- ── AUTO-SYNC GEOGRAPHY COLUMN ON USERS ──────────────────
create or replace function sync_user_location()
returns trigger language plpgsql as $$
begin
  if new.lat is not null and new.lng is not null then
    new.location := ST_SetSRID(ST_MakePoint(new.lng, new.lat), 4326)::geography;
  end if;
  return new;
end;
$$;
create trigger trg_user_location
before insert or update of lat, lng on public.users
for each row execute function sync_user_location();

-- ── AUTO-CREATE USER PROFILE ON AUTH SIGNUP ──────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.users (id, email, name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'USER')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── UPDATED_AT TRIGGERS ───────────────────────────────────
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger set_users_updated_at   before update on public.users   for each row execute function set_updated_at();
create trigger set_stores_updated_at  before update on public.stores  for each row execute function set_updated_at();
create trigger set_offers_updated_at  before update on public.offers  for each row execute function set_updated_at();
