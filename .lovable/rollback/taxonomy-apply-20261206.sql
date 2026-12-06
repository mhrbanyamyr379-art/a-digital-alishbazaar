WITH taxonomy AS (
INSERT INTO public.subcategories(category,id,position) VALUES
('fashion','mens',0),
('fashion','womens',1),
('fashion','kids',2),
('fashion','shoes',3),
('fashion','bags',4),
('fashion','watches',5),
('fashion','jewelry',6),
('fashion','traditional',7),
('fashion','cosmetics',8),
('fashion','skin_hair',9),
('fashion','personal_care',10),
('fashion','other',11),
('home','furniture',0),
('home','tables_chairs',1),
('home','beds',2),
('home','kitchen',3),
('home','cookware',4),
('home','decor',5),
('home','carpets',6),
('home','curtains',7),
('home','home_appliances',8),
('home','bedding',9),
('home','other',10),
('agriculture','plants',0),
('agriculture','trees',1),
('agriculture','pots',2),
('agriculture','garden_tools',3),
('agriculture','irrigation',4),
('agriculture','farm_land',5),
('agriculture','crops',6),
('agriculture','seeds',7),
('agriculture','fertilizer',8),
('agriculture','farm_machinery',9),
('agriculture','farm_tools',10),
('agriculture','other',11),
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
ON CONFLICT (category,id) DO UPDATE SET position=EXCLUDED.position
RETURNING category,id
), moved AS (
UPDATE public.listings SET category='property',subcategory='garden'
WHERE id IN ('38653d4f-36dc-4187-827f-d9356576ed4c','c25eefc7-e035-4e89-9a51-f8b0d1f6b0b4')
AND category='home' AND subcategory IS NULL
AND EXISTS (SELECT 1 FROM taxonomy)
RETURNING id,category,subcategory,custom_subcategory
)
SELECT jsonb_build_object('taxonomy_rows',(SELECT count(*) FROM taxonomy),'transferred_listings',(SELECT jsonb_agg(to_jsonb(moved)) FROM moved));
