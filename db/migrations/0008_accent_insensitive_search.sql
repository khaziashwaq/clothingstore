-- Accent-insensitive search: "stussy" finds "Stüssy". Stored search text and the
-- shopper's query are both folded the same way (lowercase, Latin accents removed).
-- The character lists must match lib/storefront/fold.ts; a test checks they do.
create or replace function app.fold(t text) returns text
language sql immutable parallel safe set search_path = ''
as $$ select pg_catalog.translate(pg_catalog.lower(t), 'àáâãäåçèéêëìíîïðñòóôõöøùúûüýþÿāăąćĉċčďđēĕėęěĝğġģĥħĩīĭįıĵķĺļľŀłńņňōŏőŕŗřśŝşšţťŧũūŭůűųŵŷźżž', 'aaaaaaceeeeiiiidnoooooouuuuytyaaaccccddeeeeegggghhiiiiijklllllnnnooorrrsssstttuuuuuuwyzzz') $$;

revoke all on function app.fold(text) from public;
grant execute on function app.fold(text) to app_user;

drop index if exists public.products_search_idx;
alter table public.products drop column search;
alter table public.products add column search tsvector generated always as (
  setweight(to_tsvector('simple', app.fold(coalesce(title, ''))), 'A') ||
  setweight(to_tsvector('simple', app.fold(coalesce(brand, ''))), 'A') ||
  setweight(to_tsvector('simple', app.fold(coalesce(description, ''))), 'C')
) stored;
create index products_search_idx on public.products using gin (search);
