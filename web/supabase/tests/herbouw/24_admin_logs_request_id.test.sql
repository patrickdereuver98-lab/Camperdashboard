-- Backlog 97 (20261213120000_admin_logs_request_id): de telling van mislukte net-aanroepen in public.health() zoekt per
-- respons in admin_logs op request_id. Zonder index las een nested loop live heel admin_logs per respons (628 ms tot
-- 1,55 s) en kwam health() voor anon boven de 8 s. Eén transactie, alles terug met rollback.
\set ON_ERROR_STOP 1
begin;

do $$ begin
  assert exists (select 1 from pg_indexes
                  where schemaname = 'public' and tablename = 'admin_logs' and indexname = 'admin_logs_request_id'
                    and indexdef like '%(request_id)%' and indexdef like '%request_id IS NOT NULL%'),
    'index admin_logs_request_id ontbreekt of heeft een andere vorm';
end $$;

-- Het plan van de anti-join uit health() moet de index gebruiken, ook als Postgres geen hash-join mag kiezen (het
-- live geval met oude statistieken). Een volledige scan per respons mag niet meer.
insert into public.admin_logs (ts, kind, source, status, request_id, details)
select now(), 'api', 'herbouw-request-id', 'done', g, '{}'::jsonb from generate_series(1, 2000) g;
analyze public.admin_logs;

set local enable_hashjoin = off;
set local enable_mergejoin = off;
set local enable_seqscan = off;
do $$ declare ln text; plan text := ''; begin
  for ln in explain (format text)
    select count(*) from net._http_response r
     where r.created > now() - interval '24 hours'
       and not exists (select 1 from public.admin_logs l where l.kind = 'api' and l.request_id = r.id)
  loop plan := plan || ln || E'\n'; end loop;
  assert plan like '%admin_logs_request_id%', format('anti-join op admin_logs gebruikt de index niet:%s%s', E'\n', plan);
end $$;
reset enable_seqscan;
reset enable_mergejoin;
reset enable_hashjoin;

-- health() werkt nog en telt dezelfde velden
do $$ declare h jsonb; begin
  h := public.health();
  assert h ? 'net_calls_24h' and h ? 'net_failed_24h', 'health() mist net_calls_24h of net_failed_24h';
end $$;

rollback;
select 'admin_logs request_id: alle tests geslaagd' as uitkomst;
