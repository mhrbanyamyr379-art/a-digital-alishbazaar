ALTER TABLE public.messages ADD COLUMN audio_path text, ADD COLUMN audio_duration integer;
ALTER TABLE public.messages DROP CONSTRAINT messages_type_chk;
ALTER TABLE public.messages ADD CONSTRAINT messages_type_chk CHECK (type IN ('text','image','listing','audio'));
ALTER TABLE public.messages ADD CONSTRAINT messages_audio_chk CHECK ((type = 'audio' AND ((deleted_at IS NOT NULL AND audio_path IS NULL AND audio_duration IS NULL) OR (audio_path IS NOT NULL AND audio_duration IS NOT NULL AND audio_duration BETWEEN 1 AND 300 AND image_paths = '{}'::text[] AND body IS NULL))) OR (type <> 'audio' AND audio_path IS NULL AND audio_duration IS NULL));
CREATE POLICY "Chat audio participant upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='chat-audio' AND (storage.foldername(name))[2]=auth.uid()::text AND EXISTS (SELECT 1 FROM public.conversations c WHERE c.id::text=(storage.foldername(name))[1] AND auth.uid() IN (c.buyer_id,c.seller_id)));
CREATE POLICY "Chat audio live participant read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='chat-audio' AND EXISTS (SELECT 1 FROM public.messages m JOIN public.conversations c ON c.id=m.conversation_id WHERE m.audio_path=objects.name AND m.deleted_at IS NULL AND NOT (auth.uid()=ANY(m.deleted_for)) AND auth.uid() IN (c.buyer_id,c.seller_id)));
CREATE POLICY "Chat audio uploader delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='chat-audio' AND (storage.foldername(name))[2]=auth.uid()::text);
CREATE FUNCTION public.guard_chat_audio() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.type='audio' AND NEW.deleted_at IS NULL THEN
  IF NEW.audio_path IS NULL OR NEW.audio_duration IS NULL OR NEW.audio_duration NOT BETWEEN 1 AND 300 OR NEW.audio_path !~ ('^' || NEW.conversation_id::text || '/' || NEW.sender_id::text || '/[0-9a-f-]{36}\.(webm|ogg|m4a)$') THEN RAISE EXCEPTION 'Invalid voice message'; END IF;
  IF NOT EXISTS(SELECT 1 FROM storage.objects o WHERE o.bucket_id='chat-audio' AND o.name=NEW.audio_path AND (o.metadata->>'size')::bigint BETWEEN 1 AND 5242880 AND o.metadata->>'mimetype' IN ('audio/webm','audio/ogg','audio/mp4')) THEN RAISE EXCEPTION 'Voice file unavailable'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_chat_audio() FROM PUBLIC;
CREATE TRIGGER trg_guard_chat_audio BEFORE INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.guard_chat_audio();
CREATE OR REPLACE FUNCTION public.on_message_insert() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _conv public.conversations%ROWTYPE; _recipient uuid; _preview text; _sender_name text;
BEGIN
 SELECT * INTO _conv FROM public.conversations WHERE id=NEW.conversation_id;
 IF NOT FOUND THEN RETURN NEW; END IF;
 NEW.delivered_at:=now();
 IF NEW.sender_id=_conv.buyer_id THEN _recipient:=_conv.seller_id; ELSE _recipient:=_conv.buyer_id; END IF;
 _preview:=CASE NEW.type WHEN 'image' THEN '📷' WHEN 'listing' THEN '🔗' WHEN 'audio' THEN '🎤' ELSE COALESCE(NEW.body,'') END;
 UPDATE public.conversations SET last_message=_preview,last_message_at=NEW.created_at,buyer_unread=CASE WHEN _recipient=buyer_id THEN buyer_unread+1 ELSE buyer_unread END,seller_unread=CASE WHEN _recipient=seller_id THEN seller_unread+1 ELSE seller_unread END,archived_by_buyer=CASE WHEN _recipient=buyer_id THEN false ELSE archived_by_buyer END,archived_by_seller=CASE WHEN _recipient=seller_id THEN false ELSE archived_by_seller END WHERE id=NEW.conversation_id;
 SELECT display_name INTO _sender_name FROM public.profiles WHERE id=NEW.sender_id;
 INSERT INTO public.notifications(user_id,type,title,body,link,conversation_id,listing_id,actor_id) VALUES (_recipient,'message',COALESCE(_sender_name,'Message'),LEFT(_preview,120),'/chat/'||NEW.conversation_id::text,NEW.conversation_id,_conv.listing_id,NEW.sender_id);
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.push_outbox_enqueue() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE _conv public.conversations%ROWTYPE; _recipient uuid; _preview text;
BEGIN
 SELECT * INTO _conv FROM public.conversations WHERE id=NEW.conversation_id;
 IF NOT FOUND THEN RETURN NEW; END IF;
 IF NEW.sender_id=_conv.buyer_id THEN _recipient:=_conv.seller_id; ELSIF NEW.sender_id=_conv.seller_id THEN _recipient:=_conv.buyer_id; ELSE RETURN NEW; END IF;
 IF EXISTS(SELECT 1 FROM public.user_push_tokens WHERE user_id=_recipient) THEN
 _preview:=CASE NEW.type WHEN 'image' THEN '📷 تصویر' WHEN 'listing' THEN '🔗 آگهی' WHEN 'audio' THEN '🎤 پیام صوتی' ELSE COALESCE(NEW.body,'') END;
 INSERT INTO public.push_outbox(message_id,conversation_id,sender_id,recipient_id,preview,status,attempts) VALUES(NEW.id,NEW.conversation_id,NEW.sender_id,_recipient,pg_catalog.left(_preview,120),'pending',0) ON CONFLICT(message_id,recipient_id) DO NOTHING;
 END IF;
 RETURN NEW;
EXCEPTION WHEN OTHERS THEN RAISE WARNING 'push_outbox_enqueue error for message %: %',NEW.id,SQLERRM; RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.delete_message_for_everyone(_message_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _m public.messages%ROWTYPE;
BEGIN
 SELECT * INTO _m FROM public.messages WHERE id=_message_id;
 IF NOT FOUND THEN RETURN; END IF;
 UPDATE public.messages SET deleted_at=now(),body=NULL,image_paths='{}'::text[],audio_path=NULL,audio_duration=NULL WHERE id=_message_id;
END $$;