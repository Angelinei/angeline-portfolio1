-- Articles written in the site's admin panel (/admin). The essays kept as files in
-- content/blog stay where they are; /writing shows both.
-- Only the site's server reads and writes this table, with the service role key:
-- RLS is on and no policy is granted, so the public (anon) key sees nothing.

create table if not exists public.portfolio_articles (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title text not null check (char_length(title) between 1 and 300),
  seo_title text check (seo_title is null or char_length(seo_title) <= 120),
  date date not null default current_date,
  excerpt text not null default '' check (char_length(excerpt) <= 600),
  body text not null default '',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.portfolio_articles enable row level security;
revoke all on public.portfolio_articles from anon, authenticated;

create index if not exists portfolio_articles_published_date
  on public.portfolio_articles (published, date desc);
