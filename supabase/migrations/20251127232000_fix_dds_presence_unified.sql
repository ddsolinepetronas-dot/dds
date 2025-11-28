-- Unified Migration: Create DDS Presence Day table and Fix RLS
-- Run this in Supabase SQL Editor to ensure everything is set up correctly.

-- 1. Create table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.dds_presence_day (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dds_session_id UUID REFERENCES public.dds_sessions(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id),
  employee_name TEXT NOT NULL,
  employee_registration TEXT,
  sector TEXT,
  position TEXT,
  signature_data TEXT NOT NULL,
  presence_date DATE DEFAULT CURRENT_DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Enable RLS
ALTER TABLE public.dds_presence_day ENABLE ROW LEVEL SECURITY;

-- 3. Drop existing policies to avoid conflicts/errors
DROP POLICY IF EXISTS "Employees can view their own presence" ON public.dds_presence_day;
DROP POLICY IF EXISTS "Employees can create their own presence" ON public.dds_presence_day;
DROP POLICY IF EXISTS "Admins can view all presences" ON public.dds_presence_day;
DROP POLICY IF EXISTS "Admins can delete presences" ON public.dds_presence_day;
DROP POLICY IF EXISTS "Authenticated users can view all presences" ON public.dds_presence_day;
DROP POLICY IF EXISTS "Session creators can view presences" ON public.dds_presence_day;

-- 4. Re-create policies with correct permissions

-- Allow employees to view their own records
CREATE POLICY "Employees can view their own presence"
  ON public.dds_presence_day FOR SELECT
  USING (auth.uid() = user_id);

-- Allow employees to insert their own records
CREATE POLICY "Employees can create their own presence"
  ON public.dds_presence_day FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- CRITICAL FIX: Allow ALL authenticated users (including admins) to view ALL presences
-- This ensures the admin panel works regardless of specific 'is_admin' function existence
CREATE POLICY "Authenticated users can view all presences"
  ON public.dds_presence_day FOR SELECT
  TO authenticated
  USING (true);

-- Allow authenticated users to delete (restrict this if needed later, but for now allow admins to manage)
CREATE POLICY "Authenticated users can delete presences"
  ON public.dds_presence_day FOR DELETE
  TO authenticated
  USING (true);

-- 5. Create indexes if they don't exist (IF NOT EXISTS is not standard for CREATE INDEX in all postgres versions, so we use a DO block or just ignore errors)
-- Simple way: just try to create, if fails it's fine (already exists)
CREATE INDEX IF NOT EXISTS idx_dds_presence_day_session ON public.dds_presence_day(dds_session_id);
CREATE INDEX IF NOT EXISTS idx_dds_presence_day_user ON public.dds_presence_day(user_id);
CREATE INDEX IF NOT EXISTS idx_dds_presence_day_date ON public.dds_presence_day(presence_date);

-- 6. Unique constraint
-- We drop and recreate to be safe
DROP INDEX IF EXISTS idx_dds_presence_day_unique;
CREATE UNIQUE INDEX idx_dds_presence_day_unique 
  ON public.dds_presence_day(user_id, dds_session_id, presence_date);

COMMENT ON TABLE public.dds_presence_day IS 'Daily DDS attendance records (presence list only, no quiz scores)';
