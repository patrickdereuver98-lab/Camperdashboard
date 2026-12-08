-- R76 (review 16 november 2026): de limieten van submit_place, create_ticket en track golden voor de hele site
-- samen (bv. 200 vertrektijden per uur). Eén afzender kon alle ruimte opeten en iedereen daarmee blokkeren.
-- Nu krijgt elke afzender eerst zijn eigen limiet; de globale bovengrens blijft erboven staan.
--
-- Afzender = het IP-adres dat PostgREST uit de header `cf-connecting-ip` meegeeft (Cloudflare overschrijft die; een
-- bezoeker kan hem niet vervalsen, anders dan `x-forwarded-for` of `x-real-ip`, die we dus niet gebruiken).
-- IPv6 telt per /56 (een thuisaansluiting krijgt een /56 of /48), IPv4 per adres. Het adres wordt nooit opgeslagen:
-- alleen een hash met een zout van de dag. Het zout van gisteren wordt gewist, dus een oude hash is niet meer terug
-- te rekenen naar een adres of aan een andere dag te koppelen (geen tracking); de teller zelf is na twee dagen weg
-- (private.rate_counter wordt al opgeschoond). Ontbreekt de header (service-aanroep, lokaal), dan geldt alleen de
-- globale grens, zoals voorheen.
--
-- Achterwaarts compatibel: alleen een nieuwe tabel en nieuwe functies, plus dezelfde drie functies met dezelfde
-- argumenten. Los van de site uit te rollen.

create table if not exists private.rate_salt (
  dag date primary key,
  salt text not null default gen_random_uuid()::text
);
revoke all on table private.rate_salt from public, anon, authenticated, service_role;

-- Gezouten hash van de afzender van dit verzoek, of null als het adres niet te bepalen is.
create or replace function private.client_hash() returns text
 language plpgsql security definer set search_path to ''
as $$
declare
  h jsonb;
  raw text;
  ip inet;
  v_dag date := (now() at time zone 'utc')::date;
  v_salt text;
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    return null;
  end;
  if h is null or jsonb_typeof(h) <> 'object' then return null; end if;
  raw := nullif(trim(h ->> 'cf-connecting-ip'), '');
  if raw is null then return null; end if;
  begin
    ip := raw::inet;
  exception when others then
    return null;
  end;
  if family(ip) = 6 then ip := set_masklen(ip, 56); end if;
  select salt into v_salt from private.rate_salt where dag = v_dag;
  if v_salt is null then
    delete from private.rate_salt where dag < v_dag;
    insert into private.rate_salt (dag) values (v_dag) on conflict (dag) do nothing;
    select salt into v_salt from private.rate_salt where dag = v_dag;
  end if;
  return left(encode(sha256(convert_to(
    v_salt || ':' || host(network(ip)),
    'utf8')), 'hex'), 24);
end $$;
revoke all on function private.client_hash() from public, anon, authenticated, service_role;

-- Is de globale emmer al vol? Alleen lezen: zo maakt een aanroep die toch wordt afgewezen geen nieuwe rij per afzender.
create or replace function private.rate_full(p_bucket text, p_limit integer, p_window interval) returns boolean
 language sql stable security definer set search_path to ''
as $$
  select coalesce((select hits >= p_limit from private.rate_counter
                    where bucket = p_bucket and window_start = date_bin(p_window, now(), timestamptz '2000-01-01')), false)
$$;
revoke all on function private.rate_full(text, integer, interval) from public, anon, authenticated, service_role;

-- Zoals private.rate_take, maar per afzender. Zonder te bepalen afzender: true (de globale grens beslist dan).
-- De logregel noemt de hash niet.
create or replace function private.rate_take_client(p_bucket text, p_limit integer, p_window interval) returns boolean
 language plpgsql security definer set search_path to ''
as $$
declare
  c text := private.client_hash();
  w timestamptz := date_bin(p_window, now(), timestamptz '2000-01-01');
  n int;
begin
  if c is null then return true; end if;
  insert into private.rate_counter (bucket, window_start, hits) values (p_bucket || ':ip:' || c, w, 1)
  on conflict (bucket, window_start) do update set hits = private.rate_counter.hits + 1
  returning hits into n;
  if n = p_limit + 1 then
    perform private.log('warn', 'limiet', 'Limiet per afzender bereikt: ' || p_bucket,
      jsonb_build_object('limit', p_limit, 'window', p_window::text));
  end if;
  return n <= p_limit;
end $$;
revoke all on function private.rate_take_client(text, integer, interval) from public, anon, authenticated, service_role;

create or replace function public.submit_place(p_kind text, p_place_id uuid, p_payload jsonb, p_contact_name text, p_contact_email text)
 returns uuid language plpgsql security definer set search_path to ''
as $$
declare
  sid uuid;
  v_departure boolean := coalesce(p_payload ->> 'onderwerp' = 'vertrektijd' or p_payload ->> 'veld' = 'vertrektijd', false);
begin
  if pg_column_size(p_payload) > 20000 then raise exception 'Te veel gegevens'; end if;
  if p_contact_email is not null and (
    select count(*) from public.submissions where lower(contact_email) = lower(p_contact_email) and created_at > now() - interval '1 hour'
  ) >= 10 then
    raise exception 'Te veel inzendingen in korte tijd.';
  end if;
  -- Eerst de limiet van deze afzender (een afzender die over zijn grens is, verbruikt niets van de globale ruimte),
  -- daarna de globale bovengrens.
  if v_departure then
    if not private.rate_take_client('submit:vertrek:uur', 30, interval '1 hour')
       or not private.rate_take_client('submit:vertrek:dag', 100, interval '1 day') then
      raise exception 'Je hebt veel ingestuurd. Probeer het later opnieuw.';
    end if;
    if not private.rate_take('submit:vertrek:uur', 200, interval '1 hour')
       or not private.rate_take('submit:vertrek:dag', 1000, interval '1 day') then
      raise exception 'Het is even erg druk. Probeer het later opnieuw.';
    end if;
  else
    if not private.rate_take_client('submit:uur', 10, interval '1 hour')
       or not private.rate_take_client('submit:dag', 30, interval '1 day') then
      raise exception 'Je hebt veel ingestuurd. Probeer het later opnieuw.';
    end if;
    if not private.rate_take('submit:uur', 60, interval '1 hour')
       or not private.rate_take('submit:dag', 300, interval '1 day') then
      raise exception 'Het is even erg druk. Probeer het later opnieuw.';
    end if;
  end if;
  insert into public.submissions (kind, place_id, payload, contact_name, contact_email, user_id)
  values (p_kind, p_place_id, p_payload, nullif(trim(p_contact_name), ''), nullif(trim(p_contact_email), ''), auth.uid())
  returning id into sid;
  perform private.log('info', 'inzending', 'Nieuwe inzending: ' || p_kind, jsonb_build_object('id', sid));
  return sid;
end $$;

create or replace function public.create_ticket(p_name text, p_email text, p_subject text, p_category text, p_body text, p_place_id uuid default null::uuid)
 returns table(number bigint, access_token text)
 language plpgsql security definer set search_path to ''
as $$
declare t public.tickets;
begin
  if (select count(*) from public.tickets where lower(email) = lower(p_email) and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Je hebt al een aantal berichten gestuurd. We nemen zo snel mogelijk contact op.';
  end if;
  if char_length(coalesce(p_body, '')) < 10 then
    raise exception 'Je bericht is te kort.';
  end if;
  if char_length(p_body) > 5000 then
    raise exception 'Je bericht is te lang. Houd het onder de 5.000 tekens.';
  end if;
  if not private.rate_take_client('ticket:uur', 5, interval '1 hour')
     or not private.rate_take_client('ticket:dag', 15, interval '1 day') then
    raise exception 'Er is veel verstuurd vanaf deze verbinding. Probeer het later opnieuw of mail ons.';
  end if;
  if not private.rate_take('ticket:uur', 30, interval '1 hour')
     or not private.rate_take('ticket:dag', 150, interval '1 day') then
    raise exception 'Het is even erg druk. Probeer het later opnieuw of mail ons.';
  end if;
  insert into public.tickets (name, email, subject, category, place_id)
  values (trim(p_name), trim(p_email), trim(p_subject), coalesce(p_category, 'vraag'), p_place_id)
  returning * into t;
  insert into public.ticket_messages (ticket_id, author, body) values (t.id, 'klant', trim(p_body));
  insert into public.events (name, props) values ('ticket', jsonb_build_object('category', t.category));
  perform private.log('info', 'support', 'Nieuw ticket #' || t.number, jsonb_build_object('category', t.category));
  return query select t.number, t.access_token;
end $$;

create or replace function public.track(p_name text, p_path text, p_props jsonb, p_session text) returns void
 language plpgsql security definer set search_path to ''
as $$
begin
  if p_name not in ('page_view','search','place_view','outbound','route','save') then return; end if;
  if jsonb_typeof(coalesce(p_props, '{}')) <> 'object' or pg_column_size(p_props) > 600 then return; end if;
  -- Globale grens al vol: stil overslaan zonder een rij per afzender aan te maken (anders kan een stroom verzonnen
  -- afzenders rate_counter laten groeien).
  if private.rate_full('track:min', 300, interval '1 minute') or private.rate_full('track:dag', 20000, interval '1 day') then return; end if;
  if not private.rate_take_client('track:min', 120, interval '1 minute')
     or not private.rate_take_client('track:dag', 5000, interval '1 day') then return; end if;
  if not private.rate_take('track:min', 300, interval '1 minute')
     or not private.rate_take('track:dag', 20000, interval '1 day') then return; end if;
  insert into public.events (name, path, props, session_id)
  values (p_name, private.safe_path(p_path), coalesce(p_props, '{}'), left(p_session, 64));
end $$;
