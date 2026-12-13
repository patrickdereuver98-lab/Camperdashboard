-- Backlog 92: de veelgestelde vragen noemen het icoon voor "weten we nog niet" lichtgrijs, de legenda in de app zegt
-- Zandkleur. Zelfde icoon, nu ook dezelfde naam. Alleen die ene vervanging; een antwoord zonder dat woord blijft ongemoeid.
update public.faq
   set answer = replace(answer, 'Een lichtgrijs icoontje betekent', 'Een zandkleurig icoontje betekent'),
       updated_at = now()
 where answer like '%Een lichtgrijs icoontje betekent%';
