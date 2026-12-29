-- Run with the privileged Lovable Cloud SQL tool; all fixtures roll back.
BEGIN;
DO $$ DECLARE seller uuid; reporter uuid; pair record; lid uuid; denied boolean; n integer;
BEGIN
 SELECT id INTO seller FROM public.profiles WHERE NOT is_banned AND id NOT IN(SELECT user_id FROM public.user_roles WHERE role IN('admin','moderator')) LIMIT 1;
 SELECT id INTO reporter FROM public.profiles WHERE NOT is_banned AND id<>seller AND id NOT IN(SELECT user_id FROM public.user_roles WHERE role IN('admin','moderator')) LIMIT 1;
 SELECT category,id INTO pair FROM public.subcategories LIMIT 1;
 PERFORM set_config('request.jwt.claim.sub',seller::text,true);
 INSERT INTO public.listings(seller_id,title,description,price,category,subcategory,province,status) VALUES(seller,'Rollback report test','Regression fixture',10,pair.category,pair.id,'kabul','active') RETURNING id INTO lid;
 PERFORM set_config('request.jwt.claim.sub',reporter::text,true);
 INSERT INTO public.reports(reporter_id,listing_id,reason) VALUES(reporter,lid,'scam');
 INSERT INTO public.reports(reporter_id,reported_user_id,reason) VALUES(reporter,seller,'Misconduct in conversation');
 IF (SELECT count(*) FROM public.reports WHERE reporter_id=reporter AND (listing_id=lid OR reported_user_id=seller))<>2 THEN RAISE EXCEPTION 'Listing report blocked user report'; END IF;
 denied:=false; BEGIN INSERT INTO public.reports(reporter_id,reported_user_id,reason) VALUES(reporter,seller,'Repeated user report'); EXCEPTION WHEN unique_violation THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Duplicate user report accepted'; END IF;
 FOR n IN 1..18 LOOP
  PERFORM set_config('request.jwt.claim.sub',seller::text,true);
  INSERT INTO public.listings(seller_id,title,description,price,category,subcategory,province,status) VALUES(seller,'Rollback rate fixture '||n,'Regression fixture',10,pair.category,pair.id,'kabul','active') RETURNING id INTO lid;
  PERFORM set_config('request.jwt.claim.sub',reporter::text,true);
  INSERT INTO public.reports(reporter_id,listing_id,reason) VALUES(reporter,lid,'fake');
 END LOOP;
 PERFORM set_config('request.jwt.claim.sub',seller::text,true);
 INSERT INTO public.listings(seller_id,title,description,price,category,subcategory,province,status) VALUES(seller,'Rollback rate overflow','Regression fixture',10,pair.category,pair.id,'kabul','active') RETURNING id INTO lid;
 PERFORM set_config('request.jwt.claim.sub',reporter::text,true);
 denied:=false; BEGIN INSERT INTO public.reports(reporter_id,listing_id,reason) VALUES(reporter,lid,'fake'); EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'report rate limit' THEN RAISE; END IF; denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Report rate limit failed'; END IF;
END $$;
ROLLBACK;
