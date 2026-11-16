-- =====================================================================
-- LOVE SITES v3 (Love Letter Creator) — Supabase > SQL Editor.
-- Safe to run again (idempotent). Requires premium-upgrade.sql.
-- v2: theme song (song_title, song_artist, song_url)
-- v3.1: premium themes now include diamond + secret (Love Letter Templates merged)
-- v17.2 (audit fix): get_love_site HINDI na nagpapadala ng message kapag may quiz —
--         may bagong unlock_love_site RPC na may attempt limit at cooldown, at
--         mas malakas na random slug (128-bit). Negative days rejected.
-- v3: sender_name (signed letters) + animation (animated reveal:
--     hearts, confetti, sparkle, petals, fireworks, golden, scroll,
--     typewriter, fade, slide, bounce)
-- =====================================================================

-- ---------- tables ----------
CREATE TABLE IF NOT EXISTS love_sites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL DEFAULT 'A letter for you',
    recipient_name TEXT,
    sender_name TEXT,
    message TEXT NOT NULL,
    theme TEXT NOT NULL DEFAULT 'rose',
    animation TEXT,
    song_title TEXT,
    song_artist TEXT,
    song_url TEXT,
    quiz_question TEXT,
    quiz_answer TEXT,
    expires_at TIMESTAMPTZ,
    views INTEGER NOT NULL DEFAULT 0,
    reply_count INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- upgrade path kung na-run mo na ang lumang bersyon
ALTER TABLE love_sites ADD COLUMN IF NOT EXISTS song_title TEXT;
ALTER TABLE love_sites ADD COLUMN IF NOT EXISTS song_artist TEXT;
ALTER TABLE love_sites ADD COLUMN IF NOT EXISTS song_url TEXT;
ALTER TABLE love_sites ADD COLUMN IF NOT EXISTS sender_name TEXT;
ALTER TABLE love_sites ADD COLUMN IF NOT EXISTS animation TEXT;

CREATE TABLE IF NOT EXISTS love_site_replies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    site_id UUID NOT NULL REFERENCES love_sites(id) ON DELETE CASCADE,
    sender_name TEXT,
    reply_text TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_love_sites_owner ON love_sites(owner_id);
CREATE INDEX IF NOT EXISTS idx_love_sites_slug ON love_sites(slug);
CREATE INDEX IF NOT EXISTS idx_love_replies_site ON love_site_replies(site_id);

-- ---------- row level security: owner only, public viewing via RPC ----------
ALTER TABLE love_sites        ENABLE ROW LEVEL SECURITY;
ALTER TABLE love_site_replies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ls_owner_all ON love_sites;
CREATE POLICY ls_owner_all ON love_sites
    FOR ALL TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS lsr_owner_read ON love_site_replies;
CREATE POLICY lsr_owner_read ON love_site_replies
    FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM love_sites s WHERE s.id = site_id AND s.owner_id = auth.uid()));

REVOKE ALL ON love_sites FROM anon, authenticated;
REVOKE ALL ON love_site_replies FROM anon, authenticated;
GRANT SELECT ON love_sites TO authenticated;
GRANT SELECT ON love_site_replies TO authenticated;

-- ---------- helpers ----------
CREATE OR REPLACE FUNCTION ls_new_slug()
RETURNS TEXT
LANGUAGE sql VOLATILE AS $
    -- v17.2: 128-bit cryptographically random slug (dating 10 hex chars lang mula md5)
    SELECT encode(extensions.gen_random_bytes(16), 'hex');
$;

-- ---------- create a love site ----------
DROP FUNCTION IF EXISTS create_love_site(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER);
DROP FUNCTION IF EXISTS create_love_site(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION create_love_site(
    p_title TEXT,
    p_recipient TEXT,
    p_message TEXT,
    p_theme TEXT,
    p_quiz_question TEXT,
    p_quiz_answer TEXT,
    p_days INTEGER,
    p_song_title TEXT,
    p_song_artist TEXT,
    p_song_url TEXT,
    p_sender_name TEXT,
    p_animation TEXT
)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_user UUID := auth.uid();
    v_premium BOOLEAN;
    v_slug TEXT;
    v_id UUID;
    v_tries INT := 0;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'login_required' USING ERRCODE = '42501'; END IF;
    v_premium := COALESCE(public._is_premium(v_user), false);

    IF p_message IS NULL OR btrim(p_message) = '' OR char_length(p_message) > 5000 THEN
        RAISE EXCEPTION 'bad_message' USING ERRCODE = '22023';
    END IF;
    -- v17.4 (B13): server-side field validation — hindi na ma-bypass ang browser maxlength
    IF p_title IS NOT NULL AND char_length(btrim(p_title)) > 80 THEN RAISE EXCEPTION 'bad_field' USING ERRCODE = '22023'; END IF;
    IF p_recipient IS NOT NULL AND char_length(btrim(p_recipient)) > 40 THEN RAISE EXCEPTION 'bad_field' USING ERRCODE = '22023'; END IF;
    IF p_sender_name IS NOT NULL AND char_length(btrim(p_sender_name)) > 40 THEN RAISE EXCEPTION 'bad_field' USING ERRCODE = '22023'; END IF;
    IF p_theme IS NOT NULL AND btrim(p_theme) <> '' AND btrim(p_theme) !~ '^[a-z0-9_-]{1,30}$' THEN RAISE EXCEPTION 'bad_field' USING ERRCODE = '22023'; END IF;
    IF p_animation IS NOT NULL AND btrim(p_animation) <> '' AND btrim(p_animation) !~ '^[a-z0-9_-]{1,30}$' THEN RAISE EXCEPTION 'bad_field' USING ERRCODE = '22023'; END IF;
    IF (COALESCE(p_quiz_question, '') <> '') <> (COALESCE(p_quiz_answer, '') <> '') THEN
        RAISE EXCEPTION 'bad_quiz' USING ERRCODE = '22023';
    END IF;
    IF COALESCE(p_quiz_question, '') <> '' AND (char_length(btrim(p_quiz_question)) > 200 OR char_length(btrim(p_quiz_answer)) > 100) THEN
        RAISE EXCEPTION 'bad_quiz' USING ERRCODE = '22023';
    END IF;
    IF p_theme IS NOT NULL AND p_theme IN ('royal','aurora','eternal','diamond','secret') AND NOT v_premium THEN
        RAISE EXCEPTION 'premium_theme' USING ERRCODE = 'P0001';
    END IF;
    IF p_song_url IS NOT NULL AND btrim(p_song_url) <> '' THEN
        IF char_length(p_song_url) > 600 OR left(btrim(p_song_url), 5) <> 'https' THEN
            RAISE EXCEPTION 'bad_song' USING ERRCODE = '22023';
        END IF;
    END IF;
    IF p_days IS NOT NULL AND p_days < 0 THEN RAISE EXCEPTION 'bad_days' USING ERRCODE = '22023'; END IF;
    IF NOT v_premium THEN
        IF (SELECT count(*) FROM love_sites WHERE owner_id = v_user AND is_active) >= 2 THEN
            RAISE EXCEPTION 'free_site_limit' USING ERRCODE = 'P0001';
        END IF;
        IF COALESCE(p_days, 0) > 30 THEN RAISE EXCEPTION 'expiry_limit' USING ERRCODE = 'P0001'; END IF;
    ELSIF COALESCE(p_days, 0) > 3650 THEN
        RAISE EXCEPTION 'expiry_limit' USING ERRCODE = '22023';
    END IF;

    LOOP
        v_tries := v_tries + 1;
        v_slug := ls_new_slug();
        BEGIN
            INSERT INTO love_sites (owner_id, slug, title, recipient_name, sender_name, message, theme,
                                    animation, song_title, song_artist, song_url,
                                    quiz_question, quiz_answer, expires_at)
            VALUES (v_user, v_slug,
                    COALESCE(NULLIF(btrim(p_title), ''), 'A letter for you'),
                    NULLIF(btrim(p_recipient), ''),
                    NULLIF(btrim(p_sender_name), ''),
                    btrim(p_message),
                    COALESCE(NULLIF(btrim(p_theme), ''), 'rose'),
                    NULLIF(btrim(p_animation), ''),
                    NULLIF(btrim(p_song_title), ''),
                    NULLIF(btrim(p_song_artist), ''),
                    NULLIF(btrim(p_song_url), ''),
                    NULLIF(btrim(p_quiz_question), ''),
                    NULLIF(btrim(p_quiz_answer), ''),
                    CASE WHEN COALESCE(p_days, 0) > 0 THEN NOW() + make_interval(days => p_days) ELSE NULL END)
            RETURNING id INTO v_id;
            EXIT;
        EXCEPTION WHEN unique_violation THEN
            IF v_tries >= 4 THEN RAISE; END IF;
        END;
    END LOOP;

    RETURN json_build_object('id', v_id, 'slug', v_slug);
END;
$$;

-- ---------- my sites ----------
CREATE OR REPLACE FUNCTION get_my_love_sites()
RETURNS JSON
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_result JSON;
BEGIN
    IF auth.uid() IS NULL THEN RETURN '[]'::json; END IF;
    SELECT COALESCE(json_agg(json_build_object(
        'id', s.id, 'slug', s.slug, 'title', s.title, 'recipient_name', s.recipient_name,
        'sender_name', s.sender_name, 'message', s.message, 'theme', s.theme, 'animation', s.animation,
        'song_title', s.song_title, 'song_artist', s.song_artist, 'song_url', s.song_url,
        'quiz_question', s.quiz_question,
        'expires_at', s.expires_at, 'views', s.views, 'reply_count', s.reply_count,
        'is_active', s.is_active, 'created_at', s.created_at
    ) ORDER BY s.created_at DESC), '[]'::json)
    INTO v_result
    FROM love_sites s WHERE s.owner_id = auth.uid();
    RETURN v_result;
END;
$$;

-- ---------- update (owner only) ----------
DROP FUNCTION IF EXISTS update_love_site(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, BOOLEAN);
DROP FUNCTION IF EXISTS update_love_site(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, BOOLEAN, TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION update_love_site(
    p_id UUID, p_title TEXT, p_recipient TEXT, p_message TEXT, p_theme TEXT,
    p_quiz_question TEXT, p_quiz_answer TEXT, p_days INTEGER, p_is_active BOOLEAN,
    p_song_title TEXT, p_song_artist TEXT, p_song_url TEXT,
    p_sender_name TEXT, p_animation TEXT
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_premium BOOLEAN;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'login_required' USING ERRCODE = '42501'; END IF;
    IF NOT EXISTS (SELECT 1 FROM love_sites WHERE id = p_id AND owner_id = auth.uid()) THEN
        RAISE EXCEPTION 'not_found' USING ERRCODE = 'P0002';
    END IF;
    v_premium := COALESCE(public._is_premium(auth.uid()), false);
    IF p_theme IS NOT NULL AND p_theme IN ('royal','aurora','eternal','diamond','secret') AND NOT v_premium THEN
        RAISE EXCEPTION 'premium_theme' USING ERRCODE = 'P0001';
    END IF;
    IF p_message IS NOT NULL AND (btrim(p_message) = '' OR char_length(p_message) > 5000) THEN
        RAISE EXCEPTION 'bad_message' USING ERRCODE = '22023';
    END IF;
    -- v17.4 (B13): server-side field validation — hindi na ma-bypass ang browser maxlength
    IF p_title IS NOT NULL AND char_length(btrim(p_title)) > 80 THEN RAISE EXCEPTION 'bad_field' USING ERRCODE = '22023'; END IF;
    IF p_recipient IS NOT NULL AND char_length(btrim(p_recipient)) > 40 THEN RAISE EXCEPTION 'bad_field' USING ERRCODE = '22023'; END IF;
    IF p_sender_name IS NOT NULL AND char_length(btrim(p_sender_name)) > 40 THEN RAISE EXCEPTION 'bad_field' USING ERRCODE = '22023'; END IF;
    IF p_theme IS NOT NULL AND btrim(p_theme) <> '' AND btrim(p_theme) !~ '^[a-z0-9_-]{1,30}$' THEN RAISE EXCEPTION 'bad_field' USING ERRCODE = '22023'; END IF;
    IF p_animation IS NOT NULL AND btrim(p_animation) <> '' AND btrim(p_animation) !~ '^[a-z0-9_-]{1,30}$' THEN RAISE EXCEPTION 'bad_field' USING ERRCODE = '22023'; END IF;
    IF p_quiz_question IS NOT NULL AND p_quiz_answer IS NOT NULL AND (char_length(btrim(p_quiz_question)) > 200 OR char_length(btrim(p_quiz_answer)) > 100) THEN
        RAISE EXCEPTION 'bad_quiz' USING ERRCODE = '22023';
    END IF;
    IF p_song_url IS NOT NULL AND btrim(p_song_url) <> '' THEN
        IF char_length(p_song_url) > 600 OR left(btrim(p_song_url), 5) <> 'https' THEN
            RAISE EXCEPTION 'bad_song' USING ERRCODE = '22023';
        END IF;
    END IF;
    IF p_days IS NOT NULL THEN
        IF p_days < 0 THEN RAISE EXCEPTION 'bad_days' USING ERRCODE = '22023'; END IF;
        IF NOT v_premium AND p_days > 30 THEN RAISE EXCEPTION 'expiry_limit' USING ERRCODE = 'P0001'; END IF;
        IF v_premium AND p_days > 3650 THEN RAISE EXCEPTION 'expiry_limit' USING ERRCODE = '22023'; END IF;
    END IF;

    UPDATE love_sites SET
        title = COALESCE(NULLIF(btrim(p_title), ''), title),
        recipient_name = COALESCE(p_recipient, recipient_name),
        sender_name = COALESCE(p_sender_name, sender_name),
        message = COALESCE(NULLIF(btrim(p_message), ''), message),
        theme = COALESCE(NULLIF(btrim(p_theme), ''), theme),
        animation = COALESCE(p_animation, animation),
        song_title = COALESCE(p_song_title, song_title),
        song_artist = COALESCE(p_song_artist, song_artist),
        song_url = COALESCE(p_song_url, song_url),
        quiz_question = COALESCE(p_quiz_question, quiz_question),
        quiz_answer = COALESCE(p_quiz_answer, quiz_answer),
        expires_at = CASE WHEN p_days IS NULL THEN expires_at
                          WHEN p_days <= 0 THEN NULL
                          ELSE NOW() + make_interval(days => p_days) END,
        is_active = COALESCE(p_is_active, is_active),
        updated_at = NOW()
    WHERE id = p_id AND owner_id = auth.uid();
END;
$$;

-- ---------- delete (owner only) ----------
CREATE OR REPLACE FUNCTION delete_love_site(p_id UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'login_required' USING ERRCODE = '42501'; END IF;
    DELETE FROM love_sites WHERE id = p_id AND owner_id = auth.uid();
END;
$$;

-- ---------- public view (recipient opens the link) ----------
DROP FUNCTION IF EXISTS get_love_site(TEXT);
CREATE OR REPLACE FUNCTION get_love_site(p_slug TEXT, p_viewer_key TEXT DEFAULT NULL)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $
DECLARE s love_sites%ROWTYPE; v_key TEXT := left(btrim(COALESCE(p_viewer_key, '')), 80);
BEGIN
    SELECT * INTO s FROM love_sites WHERE slug = COALESCE(p_slug, '') LIMIT 1;
    IF NOT FOUND OR NOT s.is_active THEN
        RETURN json_build_object('found', false);
    END IF;
    IF s.expires_at IS NOT NULL AND s.expires_at <= NOW() THEN
        RETURN json_build_object('found', true, 'expired', true, 'title', s.title);
    END IF;
    -- v17.4 (B15): dedupe — isang bilang kada viewer kada oras (kapag may viewer key)
    IF v_key <> '' THEN
        INSERT INTO love_view_hits (slug, viewer_key) VALUES (s.slug, v_key)
        ON CONFLICT (slug, viewer_key) DO UPDATE SET at = NOW()
             WHERE love_view_hits.at < NOW() - INTERVAL '1 hour';
        IF FOUND THEN UPDATE love_sites SET views = views + 1 WHERE id = s.id; END IF;
    ELSE
        UPDATE love_sites SET views = views + 1 WHERE id = s.id;
    END IF;
    -- v17.2 QUIZ FIX: kapag may quiz, HINDI isinasama ang message (o kahit anong content)
    -- sa public lookup. Ang sulat ay ibinibigay lang ng unlock_love_site pagkatapos
    -- sagutan nang tama ang quiz (may attempt limit at cooldown).
    IF s.quiz_question IS NOT NULL AND s.quiz_answer IS NOT NULL THEN
        RETURN json_build_object(
            'found', true, 'expired', false, 'locked', true,
            'title', s.title, 'theme', s.theme,
            'quiz_question', s.quiz_question,
            'expires_at', s.expires_at
        );
    END IF;
    RETURN json_build_object(
        'found', true, 'expired', false, 'locked', false,
        'title', s.title, 'recipient_name', s.recipient_name, 'sender_name', s.sender_name,
        'message', s.message, 'theme', s.theme, 'animation', s.animation,
        'song_title', s.song_title, 'song_artist', s.song_artist, 'song_url', s.song_url,
        'expires_at', s.expires_at
    );
END;
$;

-- ---------- public quiz check (never sends the answer to the browser) ----------
CREATE OR REPLACE FUNCTION check_love_site_quiz(p_slug TEXT, p_answer TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_ok BOOLEAN;
BEGIN
    SELECT lower(btrim(quiz_answer)) = lower(btrim(COALESCE(p_answer, '')))
    INTO v_ok
    FROM love_sites
    WHERE slug = COALESCE(p_slug, '') AND quiz_answer IS NOT NULL AND is_active
      AND (expires_at IS NULL OR expires_at > NOW())
    LIMIT 1;
    RETURN COALESCE(v_ok, false);
END;
$;

-- ---------- v17.2: server-side quiz unlock (dito lang dumadaan ang message) ----------
CREATE TABLE IF NOT EXISTS love_quiz_attempts (
    slug TEXT PRIMARY KEY,
    fails INTEGER NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ
);
REVOKE ALL ON love_quiz_attempts FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS love_view_hits (
    slug TEXT NOT NULL,
    viewer_key TEXT NOT NULL,
    at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (slug, viewer_key)
);
REVOKE ALL ON love_view_hits FROM anon, authenticated;

CREATE OR REPLACE FUNCTION unlock_love_site(p_slug TEXT, p_answer TEXT)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $
DECLARE s love_sites%ROWTYPE; a love_quiz_attempts%ROWTYPE;
BEGIN
    SELECT * INTO s FROM love_sites
    WHERE slug = COALESCE(p_slug, '') AND quiz_answer IS NOT NULL AND is_active
    LIMIT 1;
    IF NOT FOUND THEN RETURN json_build_object('found', false); END IF;
    IF s.expires_at IS NOT NULL AND s.expires_at <= NOW() THEN
        RETURN json_build_object('found', true, 'expired', true, 'title', s.title);
    END IF;
    -- attempt limit: 5 maling sagot = 10 minutong cooldown bago ulit
    SELECT * INTO a FROM love_quiz_attempts WHERE slug = s.slug;
    IF FOUND AND a.locked_until IS NOT NULL AND a.locked_until > NOW() THEN
        RETURN json_build_object('found', true, 'expired', false, 'locked', true, 'cooldown', true,
                                 'title', s.title, 'quiz_question', s.quiz_question);
    END IF;
    IF lower(btrim(COALESCE(p_answer, ''))) <> lower(btrim(s.quiz_answer)) THEN
        INSERT INTO love_quiz_attempts (slug, fails, locked_until) VALUES (s.slug, 1, NULL)
        ON CONFLICT (slug) DO UPDATE
            SET fails = love_quiz_attempts.fails + 1,
                locked_until = CASE WHEN love_quiz_attempts.fails + 1 >= 5
                                    THEN NOW() + INTERVAL '10 minutes'
                                    ELSE love_quiz_attempts.locked_until END;
        RETURN json_build_object('found', true, 'expired', false, 'locked', true,
                                 'title', s.title, 'quiz_question', s.quiz_question);
    END IF;
    DELETE FROM love_quiz_attempts WHERE slug = s.slug;
    RETURN json_build_object(
        'found', true, 'expired', false, 'locked', false,
        'title', s.title, 'recipient_name', s.recipient_name, 'sender_name', s.sender_name,
        'message', s.message, 'theme', s.theme, 'animation', s.animation,
        'song_title', s.song_title, 'song_artist', s.song_artist, 'song_url', s.song_url,
        'expires_at', s.expires_at
    );
END;
$;

-- ---------- public reply ----------
CREATE OR REPLACE FUNCTION reply_love_site(p_slug TEXT, p_name TEXT, p_text TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id UUID;
BEGIN
    IF p_text IS NULL OR btrim(p_text) = '' OR char_length(p_text) > 1000 THEN
        RAISE EXCEPTION 'bad_reply' USING ERRCODE = '22023';
    END IF;
    IF p_name IS NOT NULL AND char_length(btrim(p_name)) > 40 THEN
        RAISE EXCEPTION 'bad_reply' USING ERRCODE = '22023';
    END IF;
    SELECT id INTO v_id FROM love_sites
    WHERE slug = COALESCE(p_slug, '') AND is_active AND (expires_at IS NULL OR expires_at > NOW())
    LIMIT 1;
    IF v_id IS NULL THEN RAISE EXCEPTION 'not_found' USING ERRCODE = 'P0002'; END IF;
    -- v17.4 (B10): anti-spam — hanggang 10 replies kada oras kada sulat
    IF (SELECT count(*) FROM love_site_replies WHERE site_id = v_id AND created_at > NOW() - INTERVAL '1 hour') >= 10 THEN
        RAISE EXCEPTION 'reply_busy' USING ERRCODE = '54000';
    END IF;
    INSERT INTO love_site_replies (site_id, sender_name, reply_text)
    VALUES (v_id, NULLIF(btrim(COALESCE(p_name, '')), ''), btrim(p_text));
    UPDATE love_sites SET reply_count = reply_count + 1 WHERE id = v_id;
END;
$$;

-- ---------- replies for the owner ----------
CREATE OR REPLACE FUNCTION get_love_site_replies(p_id UUID)
RETURNS JSON
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_result JSON;
BEGIN
    IF auth.uid() IS NULL THEN RETURN '[]'::json; END IF;
    IF NOT EXISTS (SELECT 1 FROM love_sites WHERE id = p_id AND owner_id = auth.uid()) THEN
        RETURN '[]'::json;
    END IF;
    SELECT COALESCE(json_agg(json_build_object(
        'sender_name', r.sender_name, 'reply_text', r.reply_text, 'created_at', r.created_at
    ) ORDER BY r.created_at DESC), '[]'::json)
    INTO v_result
    FROM love_site_replies r WHERE r.site_id = p_id;
    RETURN v_result;
END;
$$;

-- ---------- permissions ----------
REVOKE ALL ON FUNCTION ls_new_slug() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION create_love_site(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT, TEXT) FROM public, anon;
REVOKE ALL ON FUNCTION get_my_love_sites() FROM public, anon;
REVOKE ALL ON FUNCTION update_love_site(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT) FROM public, anon;
REVOKE ALL ON FUNCTION delete_love_site(UUID) FROM public, anon;
REVOKE ALL ON FUNCTION get_love_site(TEXT) FROM public;
REVOKE ALL ON FUNCTION get_love_site(TEXT, TEXT) FROM public;
REVOKE ALL ON FUNCTION check_love_site_quiz(TEXT, TEXT) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION reply_love_site(TEXT, TEXT, TEXT) FROM public;
REVOKE ALL ON FUNCTION get_love_site_replies(UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION create_love_site(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_my_love_sites() TO authenticated;
GRANT EXECUTE ON FUNCTION update_love_site(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION delete_love_site(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_love_site(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_love_site(TEXT, TEXT) TO anon, authenticated;
-- Deliberately no client grant for check_love_site_quiz: use the throttled unlock_love_site RPC.
REVOKE ALL ON FUNCTION unlock_love_site(TEXT, TEXT) FROM public;
GRANT EXECUTE ON FUNCTION unlock_love_site(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION reply_love_site(TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_love_site_replies(UUID) TO authenticated;

COMMENT ON TABLE love_sites IS 'Love Letter Creator: shareable letter pages with sender name, theme, animation, theme song, quiz, replies, expiry (owner only via RLS, public view via get_love_site RPC)';
COMMENT ON TABLE love_site_replies IS 'Recipient replies to a love site (written via reply_love_site RPC, read by owner only)';
