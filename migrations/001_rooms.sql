create table if not exists rooms (
  code text primary key,
  data jsonb not null,
  version integer not null default 1,
  last_active_at timestamptz not null default now()
);

create index if not exists rooms_last_active_at_idx on rooms (last_active_at);
