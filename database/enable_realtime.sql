-- ==============================================================================
-- CED GRANT MANAGEMENT — ENABLE SUPABASE REALTIME REPLICATION
-- Run this in your Supabase SQL Editor if you want changes made directly
-- inside the Supabase Table Editor (dashboard) to stream live to the web app.
-- ==============================================================================

-- 1. Ensure the publication exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;
END $$;

-- 2. Add application tables to the realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.ivp_app_state;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ivp_applications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ivp_members;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ivp_users;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ivp_notifications;

-- 3. Set replica identity to full (ensures entire row is emitted on updates)
ALTER TABLE public.ivp_app_state REPLICA IDENTITY FULL;
ALTER TABLE public.ivp_applications REPLICA IDENTITY FULL;
ALTER TABLE public.ivp_members REPLICA IDENTITY FULL;
ALTER TABLE public.ivp_users REPLICA IDENTITY FULL;
ALTER TABLE public.ivp_notifications REPLICA IDENTITY FULL;
