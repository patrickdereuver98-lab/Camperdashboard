-- Backlog 92 (pagina-ronde 34b): de FAQ "Wat betekenen de icoontjes bij een plek?" noemde het icoon voor onbekend
-- "lichtgrijs", de legenda in de app (components/legend.tsx) noemt het "Zandkleur". Zelfde icoon, nu één naam.
-- Alleen deze ene zin; past niets aan als iemand het antwoord in beheer al heeft herschreven. Herhaalbaar.
update public.faq
   set answer = replace(answer,
                        'Een lichtgrijs icoontje betekent dat we het nog niet weten.',
                        'Een icoontje in zandkleur betekent dat we het nog niet weten.'),
       updated_at = now()
 where id = '48414827-4ab3-44ea-8ef8-8b2d7df8886a'
   and position('Een lichtgrijs icoontje betekent dat we het nog niet weten.' in answer) > 0;
