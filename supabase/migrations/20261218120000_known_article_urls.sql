-- Crawler: bekannte URLs nur fuer die aktuellen Kandidaten nachschlagen.
create or replace function signal_layer.known_article_urls(p_source_id uuid, p_urls text[])
returns table(url text)
language sql stable
set search_path = ''
as $$
  select a.url from signal_layer.articles a
  where a.source_id = p_source_id and a.url = any(p_urls);
$$;
revoke all on function signal_layer.known_article_urls(uuid, text[]) from public, anon, authenticated;
grant execute on function signal_layer.known_article_urls(uuid, text[]) to service_role;
