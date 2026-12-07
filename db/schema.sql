-- Reference schema. The app also creates this table on first use (src/lib/store.ts).
create table if not exists leads (
  id             text primary key,             -- 12-char random id, used in the share URL
  created_at     timestamptz not null default now(),
  status         text not null default 'new',  -- new | contacted | proposal | won | lost
  name           text not null,
  email          text not null,
  company        text not null default '',
  phone          text not null default '',
  message        text not null default '',
  scope          jsonb not null,               -- validated wizard answers
  blueprint      jsonb not null,               -- engine output at submission time
  summary        text not null,
  summary_source text not null,                -- 'llm' | 'template'
  score          jsonb not null,               -- score + per-factor breakdown
  score_value    int  not null                 -- denormalised for ordering
);

create index if not exists leads_score_idx on leads (score_value desc, created_at desc);
