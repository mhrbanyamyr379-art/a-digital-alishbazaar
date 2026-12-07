-- Scoped rollback only. Review new listings before running; never delete referenced taxonomy.
-- Restore old code together with this data rollback. This is NOT a full database backup.
BEGIN;
-- Abort the entire rollback if any seller has used a newly added category/pair,
-- including custom-subcategory listings. Review/map those ads before restoring old code.
SELECT 1 / CASE WHEN EXISTS (
  SELECT 1 FROM public.listings
  WHERE category IN ('baby','sports')
     OR (category='fashion' AND subcategory IN ('skin_hair','personal_care'))
     OR (category='home' AND subcategory='cookware')
     OR (category='agriculture' AND subcategory IN ('trees','pots','garden_tools'))
) THEN 0 ELSE 1 END AS rollback_preflight;
UPDATE public.listings SET category='home',subcategory=NULL
WHERE id IN ('38653d4f-36dc-4187-827f-d9356576ed4c','c25eefc7-e035-4e89-9a51-f8b0d1f6b0b4')
AND category='property' AND subcategory='garden';
UPDATE public.subcategories s SET position=b.position
FROM (VALUES
('fashion','mens',0),
('fashion','womens',1),
('fashion','kids',2),
('fashion','shoes',3),
('fashion','bags',4),
('fashion','watches',5),
('fashion','jewelry',6),
('fashion','cosmetics',7),
('fashion','traditional',8),
('fashion','other',9),
('home','furniture',0),
('home','tables_chairs',1),
('home','beds',2),
('home','kitchen',3),
('home','decor',4),
('home','carpets',5),
('home','curtains',6),
('home','home_appliances',7),
('home','bedding',8),
('home','other',9),
('agriculture','farm_land',0),
('agriculture','crops',1),
('agriculture','seeds',2),
('agriculture','fertilizer',3),
('agriculture','farm_machinery',4),
('agriculture','farm_tools',5),
('agriculture','irrigation',6),
('agriculture','plants',7),
('agriculture','other',8)
) b(category,id,position) WHERE s.category=b.category AND s.id=b.id;
-- New pairs remain if a seller has started using them; never remove their ads.
DELETE FROM public.subcategories s USING (VALUES
('fashion','skin_hair',9),
('fashion','personal_care',10),
('home','cookware',4),
('agriculture','trees',1),
('agriculture','pots',2),
('agriculture','garden_tools',3),
('baby','kids',0),
('baby','toys',1),
('baby','strollers',2),
('baby','cribs',3),
('baby','feeding',4),
('baby','baby_care',5),
('baby','child_seats',6),
('baby','learning_play',7),
('baby','other',8),
('sports','sports',0),
('sports','bicycles',1),
('sports','fitness',2),
('sports','ball_sports',3),
('sports','gaming',4),
('sports','music',5),
('sports','camping',6),
('sports','fishing',7),
('sports','board_games',8),
('sports','other',9)
) n(category,id,position)
WHERE s.category=n.category AND s.id=n.id
AND NOT EXISTS (SELECT 1 FROM public.listings l WHERE l.category=s.category AND l.subcategory=s.id);
COMMIT;
