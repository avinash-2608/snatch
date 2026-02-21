-- PostGIS geo radius query (called by recommendation-engine Edge Function)
create or replace function get_offers_in_radius(
  user_lat      float8,
  user_lng      float8,
  radius_meters float8
)
returns table (
  id                uuid,
  store_id          uuid,
  title             text,
  description       text,
  offer_type        text,
  discount_value    float8,
  min_purchase      float8,
  max_redemptions   int,
  redemptions_count int,
  max_per_user      int,
  valid_from        timestamptz,
  valid_until       timestamptz,
  terms             text,
  image_url         text,
  is_active         boolean,
  is_boosted        boolean,
  boost_budget      float8,
  boost_spent       float8,
  claims_last_24h   int,
  reward_points     int,
  store_name        text,
  store_logo_url    text,
  store_cover_url   text,
  store_category    text,
  store_rating_avg   float8,
  store_address     text,
  store_city        text,
  distance_meters   float8
)
language sql stable as $$
  select
    o.id, o.store_id, o.title, o.description, o.offer_type::text,
    o.discount_value, o.min_purchase, o.max_redemptions, o.redemptions_count,
    o.max_per_user, o.valid_from, o.valid_until, o.terms, o.image_url,
    o.is_active, o.is_boosted, o.boost_budget, o.boost_spent,
    o.claims_last_24h, o.reward_points,
    s.name, s.logo_url, s.cover_url, s.category,
    s.rating_avg, s.address, s.city,
    ST_Distance(
      s.location,
      ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography
    ) as distance_meters
  from public.offers o
  join public.stores s on s.id = o.store_id
  where
    s.is_approved   = true and s.is_active = true and s.is_deleted = false
    and o.is_active = true and o.is_deleted = false
    and o.valid_until > now()
    and o.redemptions_count < o.max_redemptions
    and ST_DWithin(
      s.location,
      ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography,
      radius_meters
    )
  order by distance_meters asc;
$$;

-- Atomically increment offer claim count (called from mobile/frontend on claim)
create or replace function increment_offer_claims(offer_id uuid)
returns void language sql as $$
  update public.offers
  set redemptions_count = redemptions_count + 1,
      claims_last_24h   = claims_last_24h + 1
  where id = offer_id;
$$;
