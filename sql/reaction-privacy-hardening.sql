-- Keep raw reaction rows private: they contain auth_id, emoji, and timestamps.
-- The public app uses the SECURITY DEFINER reaction_counts RPC for aggregate
-- counts and the caller's own reaction, so direct table SELECT is unnecessary.
REVOKE SELECT ON TABLE public.reactions FROM PUBLIC, anon, authenticated;
