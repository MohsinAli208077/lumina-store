create table if not exists lumina_resets (
  email text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  sent_at timestamptz not null default now()
);

create table if not exists lumina_login_attempts (
  bucket text primary key,
  fails integer not null default 0,
  locked_until timestamptz
);
