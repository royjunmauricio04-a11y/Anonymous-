-- Love Letter Studio v3 document persistence.
-- Additive migration; review before applying to the shared Supabase project.
ALTER TABLE love_sites ADD COLUMN IF NOT EXISTS document JSONB;

CREATE OR REPLACE FUNCTION ls_safe_document(p_document JSONB)
RETURNS JSONB LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE v JSONB;
BEGIN
  IF p_document IS NULL OR jsonb_typeof(p_document) <> 'object' THEN RETURN NULL; END IF;
  IF jsonb_typeof(p_document->'pages') <> 'array' THEN RETURN NULL; END IF;
  SELECT jsonb_build_object(
    'version',3,
    'quality',CASE WHEN p_document->>'quality' IN ('performance','balanced','quality') THEN p_document->>'quality' ELSE 'balanced' END,
    'pages',COALESCE(jsonb_agg(page ORDER BY ord),'[]'::jsonb)
  ) INTO v
  FROM jsonb_array_elements(p_document->'pages') WITH ORDINALITY AS x(page,ord)
  WHERE ord <= 20;
  RETURN v;
END;
$$;

CREATE OR REPLACE FUNCTION create_love_site_with_document(
  p_title TEXT,p_recipient TEXT,p_message TEXT,p_theme TEXT,p_quiz_question TEXT,p_quiz_answer TEXT,p_days INTEGER,
  p_song_title TEXT,p_song_artist TEXT,p_song_url TEXT,p_sender_name TEXT,p_animation TEXT,p_document JSONB)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r JSON; v_id UUID;
BEGIN
  r:=public.create_love_site(p_title,p_recipient,p_message,p_theme,p_quiz_question,p_quiz_answer,p_days,p_song_title,p_song_artist,p_song_url,p_sender_name,p_animation);
  v_id:=(r->>'id')::UUID;
  UPDATE love_sites SET document=public.ls_safe_document(p_document),updated_at=NOW() WHERE id=v_id AND owner_id=auth.uid();
  RETURN r;
END;
$$;

CREATE OR REPLACE FUNCTION update_love_site_with_document(
  p_id UUID,p_title TEXT,p_recipient TEXT,p_message TEXT,p_theme TEXT,p_quiz_question TEXT,p_quiz_answer TEXT,p_days INTEGER,p_is_active BOOLEAN,
  p_song_title TEXT,p_song_artist TEXT,p_song_url TEXT,p_sender_name TEXT,p_animation TEXT,p_document JSONB)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  PERFORM public.update_love_site(p_id,p_title,p_recipient,p_message,p_theme,p_quiz_question,p_quiz_answer,p_days,p_is_active,p_song_title,p_song_artist,p_song_url,p_sender_name,p_animation);
  UPDATE love_sites SET document=public.ls_safe_document(p_document),updated_at=NOW() WHERE id=p_id AND owner_id=auth.uid();
END;
$$;

CREATE OR REPLACE FUNCTION get_my_love_sites()
RETURNS JSON LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_result JSON;
BEGIN
  IF auth.uid() IS NULL THEN RETURN '[]'::json; END IF;
  SELECT COALESCE(json_agg(json_build_object(
    'id',s.id,'slug',s.slug,'title',s.title,'recipient_name',s.recipient_name,'sender_name',s.sender_name,'message',s.message,
    'theme',s.theme,'animation',s.animation,'song_title',s.song_title,'song_artist',s.song_artist,'song_url',s.song_url,
    'quiz_question',s.quiz_question,'document',s.document,'expires_at',s.expires_at,'views',s.views,'reply_count',s.reply_count,
    'is_active',s.is_active,'created_at',s.created_at) ORDER BY s.created_at DESC),'[]'::json)
  INTO v_result FROM love_sites s WHERE s.owner_id=auth.uid();
  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION get_love_site(p_slug TEXT,p_viewer_key TEXT DEFAULT NULL)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s love_sites%ROWTYPE; v_key TEXT:=left(btrim(COALESCE(p_viewer_key,'')),80);
BEGIN
  SELECT * INTO s FROM love_sites WHERE slug=COALESCE(p_slug,'') LIMIT 1;
  IF NOT FOUND OR NOT s.is_active THEN RETURN json_build_object('found',false); END IF;
  IF s.expires_at IS NOT NULL AND s.expires_at<=NOW() THEN RETURN json_build_object('found',true,'expired',true,'title',s.title); END IF;
  IF v_key<>'' THEN
    INSERT INTO love_view_hits(slug,viewer_key) VALUES(s.slug,v_key) ON CONFLICT(slug,viewer_key) DO UPDATE SET at=NOW() WHERE love_view_hits.at<NOW()-INTERVAL '1 hour';
    IF FOUND THEN UPDATE love_sites SET views=views+1 WHERE id=s.id; END IF;
  ELSE UPDATE love_sites SET views=views+1 WHERE id=s.id; END IF;
  IF s.quiz_question IS NOT NULL AND s.quiz_answer IS NOT NULL THEN
    RETURN json_build_object('found',true,'expired',false,'locked',true,'title',s.title,'theme',s.theme,'quiz_question',s.quiz_question,'expires_at',s.expires_at);
  END IF;
  RETURN json_build_object('found',true,'expired',false,'locked',false,'title',s.title,'recipient_name',s.recipient_name,'sender_name',s.sender_name,'message',s.message,'theme',s.theme,'animation',s.animation,'song_title',s.song_title,'song_artist',s.song_artist,'song_url',s.song_url,'document',s.document,'expires_at',s.expires_at);
END;
$$;

CREATE OR REPLACE FUNCTION unlock_love_site(p_slug TEXT,p_answer TEXT)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s love_sites%ROWTYPE; a love_quiz_attempts%ROWTYPE;
BEGIN
  SELECT * INTO s FROM love_sites WHERE slug=COALESCE(p_slug,'') AND quiz_answer IS NOT NULL AND is_active LIMIT 1;
  IF NOT FOUND THEN RETURN json_build_object('found',false); END IF;
  IF s.expires_at IS NOT NULL AND s.expires_at<=NOW() THEN RETURN json_build_object('found',true,'expired',true,'title',s.title); END IF;
  SELECT * INTO a FROM love_quiz_attempts WHERE slug=s.slug;
  IF FOUND AND a.locked_until IS NOT NULL AND a.locked_until>NOW() THEN RETURN json_build_object('found',true,'expired',false,'locked',true,'cooldown',true,'title',s.title,'quiz_question',s.quiz_question); END IF;
  IF lower(btrim(COALESCE(p_answer,'')))<>lower(btrim(s.quiz_answer)) THEN
    INSERT INTO love_quiz_attempts(slug,fails,locked_until) VALUES(s.slug,1,NULL) ON CONFLICT(slug) DO UPDATE SET fails=love_quiz_attempts.fails+1,locked_until=CASE WHEN love_quiz_attempts.fails+1>=5 THEN NOW()+INTERVAL '10 minutes' ELSE love_quiz_attempts.locked_until END;
    RETURN json_build_object('found',true,'expired',false,'locked',true,'title',s.title,'quiz_question',s.quiz_question);
  END IF;
  DELETE FROM love_quiz_attempts WHERE slug=s.slug;
  RETURN json_build_object('found',true,'expired',false,'locked',false,'title',s.title,'recipient_name',s.recipient_name,'sender_name',s.sender_name,'message',s.message,'theme',s.theme,'animation',s.animation,'song_title',s.song_title,'song_artist',s.song_artist,'song_url',s.song_url,'document',s.document,'expires_at',s.expires_at);
END;
$$;

GRANT EXECUTE ON FUNCTION create_love_site_with_document(TEXT,TEXT,TEXT,TEXT,TEXT,TEXT,INTEGER,TEXT,TEXT,TEXT,TEXT,TEXT,JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION update_love_site_with_document(UUID,TEXT,TEXT,TEXT,TEXT,TEXT,TEXT,INTEGER,BOOLEAN,TEXT,TEXT,TEXT,TEXT,TEXT,JSONB) TO authenticated;
REVOKE ALL ON FUNCTION ls_safe_document(JSONB) FROM PUBLIC;
