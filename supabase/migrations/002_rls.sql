-- Enable RLS on every table
alter table public.users                enable row level security;
alter table public.stores               enable row level security;
alter table public.offers                enable row level security;
alter table public.coupons              enable row level security;
alter table public.user_activity        enable row level security;
alter table public.user_category_scores enable row level security;
alter table public.reward_transactions   enable row level security;
alter table public.ads                  enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.subscriptions        enable row level security;
alter table public.audit_logs           enable row level security;
alter table public.feature_flags        enable row level security;

-- Helper: returns current user's role (enum as text)
create or replace function auth_role() returns text language sql security definer stable as $$
  select coalesce(
    (select role::text from public.users where id = auth.uid()),
    'anon'
  );
$$;

-- ── USERS ─────────────────────────────────────────────────
create policy "users_read_own"     on public.users for select using (id = auth.uid() or auth_role() = 'SUPER_ADMIN');
create policy "users_update_own"   on public.users for update using (id = auth.uid());
create policy "superadmin_all_users" on public.users for all    using (auth_role() = 'SUPER_ADMIN');

-- ── STORES ────────────────────────────────────────────────
create policy "stores_public_read" on public.stores for select using (
  (is_approved = true and is_active = true and is_deleted = false)
  or owner_id = auth.uid()
  or auth_role() = 'SUPER_ADMIN'
);
create policy "store_admin_manage" on public.stores for all using (owner_id = auth.uid() or auth_role() = 'SUPER_ADMIN');
create policy "store_insert"       on public.stores for insert with check (owner_id = auth.uid());

-- ── OFFERS ────────────────────────────────────────────────
create policy "offers_public_read" on public.offers for select using (
  (is_active = true and is_deleted = false and valid_until > now()
   and exists (select 1 from public.stores s where s.id = store_id and s.is_approved = true))
  or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
  or auth_role() = 'SUPER_ADMIN'
);
create policy "store_admin_manage_offers" on public.offers for all using (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
  or auth_role() = 'SUPER_ADMIN'
);

-- ── COUPONS ───────────────────────────────────────────────
create policy "coupons_user_read" on public.coupons for select using (
  user_id = auth.uid()
  or exists (select 1 from public.offers o join public.stores s on s.id = o.store_id
             where o.id = offer_id and s.owner_id = auth.uid())
  or auth_role() = 'SUPER_ADMIN'
);
create policy "coupons_user_insert" on public.coupons for insert with check (user_id = auth.uid());
create policy "coupons_store_redeem" on public.coupons for update using (
  exists (select 1 from public.offers o join public.stores s on s.id = o.store_id
          where o.id = offer_id and s.owner_id = auth.uid())
  or auth_role() = 'SUPER_ADMIN'
);

-- ── USER ACTIVITY & SCORES ────────────────────────────────
create policy "activity_own"  on public.user_activity        for all using (user_id = auth.uid());
create policy "scores_own"    on public.user_category_scores for all using (user_id = auth.uid());
create policy "rewards_read"  on public.reward_transactions  for select using (user_id = auth.uid());

-- ── ADS ───────────────────────────────────────────────────
create policy "ads_store_manage" on public.ads for all using (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
  or auth_role() = 'SUPER_ADMIN'
);

-- ── AUDIT LOGS ────────────────────────────────────────────
create policy "audit_superadmin_read"   on public.audit_logs for select using (auth_role() = 'SUPER_ADMIN');
create policy "audit_system_insert"     on public.audit_logs for insert with check (true);

-- ── FEATURE FLAGS ─────────────────────────────────────────
create policy "flags_auth_read"        on public.feature_flags for select using (auth.uid() is not null);
create policy "flags_superadmin_manage" on public.feature_flags for all   using (auth_role() = 'SUPER_ADMIN');
