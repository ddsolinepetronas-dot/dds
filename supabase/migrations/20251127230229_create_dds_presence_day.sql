-- Migration: Create DDS Presence Day table
-- Description: Separate table for daily DDS attendance (employee presence list)
-- This table stores only the daily DDS presence records, separate from dds_participations
-- which stores participation records with quiz scores.

-- Create DDS Presence Day table (lista de presença do DDS do dia)
CREATE TABLE public.dds_presence_day (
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

-- Enable RLS
ALTER TABLE public.dds_presence_day ENABLE ROW LEVEL SECURITY;

-- RLS Policies for dds_presence_day
CREATE POLICY "Employees can view their own presence"
  ON public.dds_presence_day FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Employees can create their own presence"
  ON public.dds_presence_day FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all presences"
  ON public.dds_presence_day FOR SELECT
  TO authenticated
  USING (is_admin());

CREATE POLICY "Admins can delete presences"
  ON public.dds_presence_day FOR DELETE
  TO authenticated
  USING (is_admin());

-- Create indexes for better performance
CREATE INDEX idx_dds_presence_day_session ON public.dds_presence_day(dds_session_id);
CREATE INDEX idx_dds_presence_day_user ON public.dds_presence_day(user_id);
CREATE INDEX idx_dds_presence_day_date ON public.dds_presence_day(presence_date);

-- Unique constraint: one presence per user per session per day
CREATE UNIQUE INDEX idx_dds_presence_day_unique 
  ON public.dds_presence_day(user_id, dds_session_id, presence_date);

-- Add comment to table
COMMENT ON TABLE public.dds_presence_day IS 'Daily DDS attendance records (presence list only, no quiz scores)';
