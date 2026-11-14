-- =====================================================================
-- LOVE LETTER UPGRADE (v2, secure) — run once in Supabase > SQL Editor.
-- Safe to run again (idempotent). Fixes the security holes of v1:
--   * v1 let ANY anonymous visitor unlock premium templates for ANY user
--     and write directly to the tables. v2 uses auth.uid() and RLS.
-- Premium check uses public.premium / public._is_premium() from
-- premium-upgrade.sql, so Premium templates need real Premium.
-- =====================================================================

-- ---------- tables ----------
CREATE TABLE IF NOT EXISTS love_letter_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_name TEXT NOT NULL,
    template_description TEXT,
    background_color TEXT DEFAULT '#FFF0F5',
    text_color TEXT DEFAULT '#8B0000',
    border_color TEXT DEFAULT '#8B0000',
    seal_color TEXT DEFAULT '#FF6B6B',
    seal_icon TEXT DEFAULT '❤️',
    is_premium BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS love_letter_templates_name_key ON love_letter_templates(template_name);

CREATE TABLE IF NOT EXISTS user_love_letters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT NOT NULL,
    template_id UUID REFERENCES love_letter_templates(id) ON DELETE SET NULL,
    custom_message TEXT,
    is_unlocked BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT false,
    unlock_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, template_id)
);

CREATE TABLE IF NOT EXISTS sent_love_letters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL,
    sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    template_id UUID REFERENCES love_letter_templates(id) ON DELETE SET NULL,
    custom_color TEXT,
    seal_used TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------- row level security: owners only, RPCs do the work ----------
ALTER TABLE love_letter_templates   ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_love_letters       ENABLE ROW LEVEL SECURITY;
ALTER TABLE sent_love_letters       ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ll_templates_read ON love_letter_templates;
CREATE POLICY ll_templates_read ON love_letter_templates
    FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS ll_user_own ON user_love_letters;
CREATE POLICY ll_user_own ON user_love_letters
    FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS ll_sent_own ON sent_love_letters;
CREATE POLICY ll_sent_own ON sent_love_letters
    FOR ALL TO authenticated USING (sender_id = auth.uid()) WITH CHECK (sender_id = auth.uid());

-- v1 gave anon direct write access to these tables: take it away.
REVOKE ALL ON love_letter_templates FROM anon, authenticated;
REVOKE ALL ON user_love_letters FROM anon, authenticated;
REVOKE ALL ON sent_love_letters FROM anon, authenticated;
GRANT SELECT ON love_letter_templates TO anon, authenticated;
GRANT SELECT ON user_love_letters TO authenticated;
GRANT SELECT ON sent_love_letters TO authenticated;

-- ---------- templates ----------
CREATE OR REPLACE FUNCTION init_love_letter_templates()
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    INSERT INTO love_letter_templates (template_name, template_description, background_color, text_color, border_color, seal_color, seal_icon, is_premium, is_active)
    VALUES
        ('Classic Love', 'Traditional red and white love letter', '#FFF0F5', '#8B0000', '#DC143C', '#FF6B6B', '❤️', false, true),
        ('Pink Rose', 'Soft pink with rose seal', '#FFE4E1', '#DB7093', '#FF69B4', '#FF1493', '🌹', false, true),
        ('Golden Love', 'Elegant gold on cream', '#FFF8DC', '#8B4513', '#FFD700', '#FFA500', '💍', false, true),
        ('Purple Passion', 'Deep purple passion', '#F0E6FF', '#4B0082', '#800080', '#9370DB', '💜', false, true),
        ('Blue Romance', 'Cool blue romance', '#E6F2FF', '#1E90FF', '#4169E1', '#6495ED', '💙', false, true),
        ('Vintage Scroll', 'Ancient parchment look', '#F5F5DC', '#8B4513', '#A0522D', '#D2691E', '📜', false, true),
        ('Sunset Love', 'Warm sunset colors', '#FFE4B5', '#FF4500', '#FF8C00', '#FFD700', '🌅', false, true),
        ('Moonlight', 'Cool moonlight theme', '#F0F8FF', '#708090', '#2F4F4F', '#A9A9A9', '🌙', false, true),
        ('Royal Love', 'Regal purple and gold', '#F8F0FF', '#4B0082', '#9400D3', '#FFD700', '👑', true, true),
        ('Diamond', 'Sparkling diamond theme', '#FFFFFF', '#000000', '#C0C0C0', '#FFFFFF', '✨', true, true),
        ('Eternal Love', 'Timeless black and gold', '#000000', '#FFD700', '#FFD700', '#FFD700', '∞', true, true),
        ('Secret Admirer', 'Mysterious dark theme', '#1A1A2E', '#E94560', '#16213E', '#E94560', '👁️', true, true)
    ON CONFLICT (template_name) DO NOTHING;
END;
$$;

-- ---------- unlock (server-side Premium check) ----------
CREATE OR REPLACE FUNCTION unlock_love_letter(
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
    SELECT is_premium INTO v_premium FROM love_letter_templates WHERE id = p_template_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'template_not_found' USING ERRCODE = 'P0002'; END IF;
    IF v_premium AND NOT COALESCE(public._is_premium(auth.uid()), false) THEN
        RAISE EXCEPTION 'premium_required' USING ERRCODE = 'P0001';
    END IF;
    INSERT INTO user_love_letters (user_id, username, template_id, is_unlocked, is_active, unlock_date)
    VALUES (auth.uid(), COALESCE(p_username, ''), p_template_id, true, false, NOW())
    ON CONFLICT (user_id, template_id)
    DO UPDATE SET is_unlocked = true, unlock_date = NOW(), updated_at = NOW();
END;
$$;

-- ---------- activate (owner only) ----------
CREATE OR REPLACE FUNCTION activate_love_letter(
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
    UPDATE user_love_letters
    SET is_active = COALESCE(p_is_active, true), updated_at = NOW()
    WHERE user_id = auth.uid() AND template_id = p_template_id;
END;
$$;

-- ---------- read (always the logged-in user's own data) ----------
CREATE OR REPLACE FUNCTION get_user_love_letters(p_user_id UUID)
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
                'background_color', t.background_color,
                'text_color', t.text_color,
                'border_color', t.border_color,
                'seal_color', t.seal_color,
                'seal_icon', t.seal_icon,
                'is_premium', t.is_premium,
                'is_active', COALESCE(ull.is_active, false),
                'is_unlocked', COALESCE(ull.is_unlocked, false),
                'unlock_date', ull.unlock_date
            ))
            FROM love_letter_templates t
            LEFT JOIN user_love_letters ull ON t.id = ull.template_id AND ull.user_id = auth.uid()
            WHERE t.is_active = true
        ), '[]'::json),
        'active_template', (
            SELECT json_build_object(
                'id', t.id,
                'name', t.template_name,
                'background_color', t.background_color,
                'text_color', t.text_color,
                'border_color', t.border_color,
                'seal_color', t.seal_color,
                'seal_icon', t.seal_icon
            )
            FROM user_love_letters ull
            JOIN love_letter_templates t ON ull.template_id = t.id
            WHERE ull.user_id = auth.uid() AND ull.is_active = true
            LIMIT 1
        )
    ) INTO v_result;
    RETURN v_result;
END;
$$;

-- ---------- record a sent letter (sender must be yourself) ----------
CREATE OR REPLACE FUNCTION record_love_letter(
    p_message_id UUID,
    p_sender_id UUID,
    p_template_id UUID,
    p_custom_color TEXT,
    p_seal_used TEXT
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF auth.uid() IS NULL OR p_sender_id IS DISTINCT FROM auth.uid() THEN
        RAISE EXCEPTION 'login_required' USING ERRCODE = '42501';
    END IF;
    INSERT INTO sent_love_letters (message_id, sender_id, template_id, custom_color, seal_used)
    VALUES (p_message_id, auth.uid(), p_template_id, p_custom_color, p_seal_used);
END;
$$;

-- ---------- permissions: RPCs only, execute for logged-in users ----------
REVOKE ALL ON FUNCTION init_love_letter_templates() FROM public, anon;
REVOKE ALL ON FUNCTION unlock_love_letter(UUID, TEXT, UUID) FROM public, anon;
REVOKE ALL ON FUNCTION activate_love_letter(UUID, UUID, BOOLEAN) FROM public, anon;
REVOKE ALL ON FUNCTION get_user_love_letters(UUID) FROM public, anon;
REVOKE ALL ON FUNCTION record_love_letter(UUID, UUID, UUID, TEXT, TEXT) FROM public, anon;
GRANT EXECUTE ON FUNCTION init_love_letter_templates() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION unlock_love_letter(UUID, TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION activate_love_letter(UUID, UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_love_letters(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION record_love_letter(UUID, UUID, UUID, TEXT, TEXT) TO authenticated;

-- ---------- indexes ----------
CREATE INDEX IF NOT EXISTS idx_user_love_letters_user_id ON user_love_letters(user_id);
CREATE INDEX IF NOT EXISTS idx_user_love_letters_template_id ON user_love_letters(template_id);
CREATE INDEX IF NOT EXISTS idx_sent_love_letters_message_id ON sent_love_letters(message_id);
CREATE INDEX IF NOT EXISTS idx_sent_love_letters_sender_id ON sent_love_letters(sender_id);

SELECT init_love_letter_templates();

COMMENT ON TABLE love_letter_templates IS 'Available love letter templates (public read)';
COMMENT ON TABLE user_love_letters IS 'Per-user unlocked/active love letter templates (owner only via RLS)';
COMMENT ON TABLE sent_love_letters IS 'Which messages used which love letter templates (owner only via RLS)';
