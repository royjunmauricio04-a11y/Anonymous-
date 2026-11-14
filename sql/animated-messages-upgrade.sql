-- =====================================================================
-- ANIMATED MESSAGES UPGRADE (v2, secure) — run once in Supabase > SQL Editor.
-- Safe to run again (idempotent). Fixes the security holes of v1:
--   * v1 let ANY anonymous visitor unlock premium templates for ANY user
--     and write directly to the tables. v2 uses auth.uid() and RLS.
-- Premium check uses public.premium / public._is_premium() from
-- premium-upgrade.sql, so Premium templates need real Premium.
-- =====================================================================

-- ---------- tables ----------
CREATE TABLE IF NOT EXISTS animated_message_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_name TEXT NOT NULL,
    template_description TEXT,
    animation_type TEXT NOT NULL, -- 'fade', 'slide', 'bounce', 'heart', 'confetti', 'sparkle', 'love_letter', 'typewriter'
    color_scheme TEXT DEFAULT '#E5334B',
    is_premium BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS animated_message_templates_name_key ON animated_message_templates(template_name);

CREATE TABLE IF NOT EXISTS user_animated_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT NOT NULL,
    template_id UUID REFERENCES animated_message_templates(id) ON DELETE SET NULL,
    is_unlocked BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT false,
    unlock_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, template_id)
);

CREATE TABLE IF NOT EXISTS sent_animated_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL,
    sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    template_id UUID REFERENCES animated_message_templates(id) ON DELETE SET NULL,
    animation_type TEXT,
    custom_color TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------- row level security: owners only, RPCs do the work ----------
ALTER TABLE animated_message_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_animated_messages     ENABLE ROW LEVEL SECURITY;
ALTER TABLE sent_animated_messages     ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS am_templates_read ON animated_message_templates;
CREATE POLICY am_templates_read ON animated_message_templates
    FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS am_user_own ON user_animated_messages;
CREATE POLICY am_user_own ON user_animated_messages
    FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS am_sent_own ON sent_animated_messages;
CREATE POLICY am_sent_own ON sent_animated_messages
    FOR ALL TO authenticated USING (sender_id = auth.uid()) WITH CHECK (sender_id = auth.uid());

-- v1 gave anon direct write access to these tables: take it away.
REVOKE ALL ON animated_message_templates FROM anon, authenticated;
REVOKE ALL ON user_animated_messages FROM anon, authenticated;
REVOKE ALL ON sent_animated_messages FROM anon, authenticated;
GRANT SELECT ON animated_message_templates TO anon, authenticated;
GRANT SELECT ON user_animated_messages TO authenticated;
GRANT SELECT ON sent_animated_messages TO authenticated;

-- ---------- templates ----------
CREATE OR REPLACE FUNCTION init_animated_templates()
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    INSERT INTO animated_message_templates (template_name, template_description, animation_type, color_scheme, is_premium, is_active)
    VALUES
        ('Love Letter', 'Beautiful love letter with seal animation', 'love_letter', '#E5334B', false, true),
        ('Floating Hearts', 'Hearts float up from the message', 'heart', '#FF6B6B', false, true),
        ('Confetti Burst', 'Colorful confetti explodes on open', 'confetti', '#FFD700', false, true),
        ('Sparkle Effect', 'Sparkles shimmer across the message', 'sparkle', '#FF69B4', false, true),
        ('Typewriter', 'Message appears as if being typed', 'typewriter', '#E5334B', false, true),
        ('Fade In', 'Message gently fades in', 'fade', '#9C8F7A', false, true),
        ('Slide Up', 'Message slides up from bottom', 'slide', '#228B22', false, true),
        ('Bounce', 'Message bounces into view', 'bounce', '#4169E1', false, true),
        ('Rose Petals', 'Rose petals fall around the message', 'petals', '#FF1493', true, true),
        ('Fireworks', 'Fireworks display when opened', 'fireworks', '#FF4500', true, true),
        ('Golden Letter', 'Message appears with gold foil effect', 'golden', '#FFD700', true, true),
        ('Vintage Scroll', 'Message unfurls like an ancient scroll', 'scroll', '#8B4513', true, true)
    ON CONFLICT (template_name) DO NOTHING;
END;
$$;

-- ---------- unlock (server-side Premium check) ----------
CREATE OR REPLACE FUNCTION unlock_animation_template(
    p_user_id UUID,
    p_username TEXT,
    p_template_id UUID
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_premium BOOLEAN;
BEGIN
    -- the logged-in user is the only one who can unlock for themselves
    IF auth.uid() IS NULL OR p_user_id IS DISTINCT FROM auth.uid() THEN
        RAISE EXCEPTION 'login_required' USING ERRCODE = '42501';
    END IF;
    SELECT is_premium INTO v_premium FROM animated_message_templates WHERE id = p_template_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'template_not_found' USING ERRCODE = 'P0002'; END IF;
    IF v_premium AND NOT COALESCE(public._is_premium(auth.uid()), false) THEN
        RAISE EXCEPTION 'premium_required' USING ERRCODE = 'P0001';
    END IF;
    INSERT INTO user_animated_messages (user_id, username, template_id, is_unlocked, is_active, unlock_date)
    VALUES (auth.uid(), COALESCE(p_username, ''), p_template_id, true, false, NOW())
    ON CONFLICT (user_id, template_id)
    DO UPDATE SET is_unlocked = true, unlock_date = NOW(), updated_at = NOW();
END;
$$;

-- ---------- activate (owner only) ----------
CREATE OR REPLACE FUNCTION activate_animation_template(
    p_user_id UUID,
    p_template_id UUID,
    p_is_active BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF auth.uid() IS NULL OR p_user_id IS DISTINCT FROM auth.uid() THEN
        RAISE EXCEPTION 'login_required' USING ERRCODE = '42501';
    END IF;
    UPDATE user_animated_messages
    SET is_active = COALESCE(p_is_active, true), updated_at = NOW()
    WHERE user_id = auth.uid() AND template_id = p_template_id;
END;
$$;

-- ---------- read (always the logged-in user's own data) ----------
CREATE OR REPLACE FUNCTION get_user_animations(p_user_id UUID)
RETURNS JSON
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_result JSON;
BEGIN
    IF auth.uid() IS NULL OR p_user_id IS DISTINCT FROM auth.uid() THEN
        RETURN json_build_object('templates', '[]'::json, 'active_template', NULL);
    END IF;
    SELECT json_build_object(
        'templates', COALESCE((
            SELECT json_agg(json_build_object(
                'id', t.id,
                'name', t.template_name,
                'description', t.template_description,
                'animation_type', t.animation_type,
                'color_scheme', t.color_scheme,
                'is_premium', t.is_premium,
                'is_active', COALESCE(uam.is_active, false),
                'is_unlocked', COALESCE(uam.is_unlocked, false),
                'unlock_date', uam.unlock_date
            ))
            FROM animated_message_templates t
            LEFT JOIN user_animated_messages uam ON t.id = uam.template_id AND uam.user_id = auth.uid()
            WHERE t.is_active = true
        ), '[]'::json),
        'active_template', (
            SELECT json_build_object(
                'id', t.id,
                'name', t.template_name,
                'animation_type', t.animation_type,
                'color_scheme', t.color_scheme
            )
            FROM user_animated_messages uam
            JOIN animated_message_templates t ON uam.template_id = t.id
            WHERE uam.user_id = auth.uid() AND uam.is_active = true
            LIMIT 1
        )
    ) INTO v_result;
    RETURN v_result;
END;
$$;

-- ---------- record a sent animated message (sender must be yourself) ----------
CREATE OR REPLACE FUNCTION record_animated_message(
    p_message_id UUID,
    p_sender_id UUID,
    p_template_id UUID,
    p_animation_type TEXT,
    p_custom_color TEXT
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF auth.uid() IS NULL OR p_sender_id IS DISTINCT FROM auth.uid() THEN
        RAISE EXCEPTION 'login_required' USING ERRCODE = '42501';
    END IF;
    INSERT INTO sent_animated_messages (message_id, sender_id, template_id, animation_type, custom_color)
    VALUES (p_message_id, auth.uid(), p_template_id, p_animation_type, p_custom_color);
END;
$$;

-- ---------- permissions: RPCs only, execute for logged-in users ----------
REVOKE ALL ON FUNCTION init_animated_templates() FROM public, anon;
REVOKE ALL ON FUNCTION unlock_animation_template(UUID, TEXT, UUID) FROM public, anon;
REVOKE ALL ON FUNCTION activate_animation_template(UUID, UUID, BOOLEAN) FROM public, anon;
REVOKE ALL ON FUNCTION get_user_animations(UUID) FROM public, anon;
REVOKE ALL ON FUNCTION record_animated_message(UUID, UUID, UUID, TEXT, TEXT) FROM public, anon;
GRANT EXECUTE ON FUNCTION init_animated_templates() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION unlock_animation_template(UUID, TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION activate_animation_template(UUID, UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_animations(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION record_animated_message(UUID, UUID, UUID, TEXT, TEXT) TO authenticated;

-- ---------- indexes ----------
CREATE INDEX IF NOT EXISTS idx_user_animations_user_id ON user_animated_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_user_animations_template_id ON user_animated_messages(template_id);
CREATE INDEX IF NOT EXISTS idx_sent_animations_message_id ON sent_animated_messages(message_id);
CREATE INDEX IF NOT EXISTS idx_sent_animations_sender_id ON sent_animated_messages(sender_id);

SELECT init_animated_templates();

COMMENT ON TABLE animated_message_templates IS 'Available animated message templates (public read)';
COMMENT ON TABLE user_animated_messages IS 'Per-user unlocked/active animation templates (owner only via RLS)';
COMMENT ON TABLE sent_animated_messages IS 'Which messages used which animations (owner only via RLS)';
