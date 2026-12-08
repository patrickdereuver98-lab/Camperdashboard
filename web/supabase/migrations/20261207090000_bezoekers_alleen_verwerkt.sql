-- R77 (review 16 november): "Volgens n bezoekers" telde ook inzendingen die nog niet zijn beoordeeld
-- (`status <> 'afgewezen'`). Nu telt alleen wat een beheerder heeft verwerkt (`status = 'verwerkt'`).
-- Alleen de functie verandert; rechten blijven zoals in de nulmigratie (iedereen mag het getal lezen).
create or replace function public.departure_visitors(p_place_id uuid)
 returns integer
 language sql
 stable security definer
 set search_path to ''
as $function$
  select count(distinct s.user_id)::integer
    from public.submissions s
    join public.places p on p.id = s.place_id
   where s.place_id = p_place_id
     and p.status = 'published'
     and p.departure is not null
     and s.user_id is not null
     and s.kind = 'correctie'
     and s.payload ->> 'onderwerp' = 'vertrektijd'
     and s.status = 'verwerkt'
     and s.created_at > now() - interval '2 years'
     and s.payload ->> 'vertrek' = p.departure
     and (p.departure <> 'vast' or s.payload ->> 'vertrek_uiterlijk' = p.checkout_until);
$function$;
