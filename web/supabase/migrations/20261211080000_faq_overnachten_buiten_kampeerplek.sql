-- Backlog 58: één neutrale vraag over overnachten buiten een kampeerplek, zonder bedragen of dagen (niet bij een APV gecontroleerd).
insert into public.faq (id, category, question, answer, position, published, updated_at)
select gen_random_uuid(), 'Onderweg', 'Mag ik overal met mijn camper overnachten?',
  'Nee. In veel gemeenten mag dat niet buiten een kampeerterrein of een plek die de gemeente aanwijst. Elke gemeente bepaalt dat zelf in de eigen APV, de algemene plaatselijke verordening. Wat er per gemeente geldt, weten we niet. Kijk bij twijfel op de website van de gemeente.',
  50, true, now()
where not exists (select 1 from public.faq where question = 'Mag ik overal met mijn camper overnachten?');
