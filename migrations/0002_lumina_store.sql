-- Lumina shop tables. Names are prefixed so this never writes the old store's tables.
create table if not exists lumina_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists lumina_categories (
  slug text primary key,
  name text not null default '',
  sort_order integer not null default 0,
  data jsonb not null
);

create table if not exists lumina_products (
  id text primary key,
  title text not null default '',
  category text not null default '',
  price integer not null default 0,
  stock integer not null default 0,
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  data jsonb not null,
  constraint lumina_products_stock_nonneg check (stock >= 0)
);

create table if not exists lumina_customers (
  email text primary key,
  data jsonb not null
);

create table if not exists lumina_orders (
  order_id text primary key,
  customer_email text not null default '',
  placed_at timestamptz not null default now(),
  data jsonb not null
);

create table if not exists lumina_order_items (
  order_id text not null references lumina_orders (order_id) on delete cascade,
  line_no integer not null,
  product_id text,
  name text not null default '',
  price integer,
  quantity integer,
  primary key (order_id, line_no)
);

create table if not exists lumina_coupons (
  code text primary key,
  times_used integer not null default 0,
  data jsonb not null
);

create table if not exists lumina_reviews (
  id text primary key,
  product_id text not null default '',
  data jsonb not null
);

create table if not exists lumina_tickets (
  id text primary key,
  data jsonb not null
);

create table if not exists lumina_returns (
  id text primary key,
  data jsonb not null
);

create table if not exists lumina_notes (
  id text primary key,
  data jsonb not null
);

create table if not exists lumina_hero (
  id text primary key,
  sort_order integer not null default 0,
  data jsonb not null
);

create table if not exists lumina_drafts (
  id text primary key,
  data jsonb not null
);
