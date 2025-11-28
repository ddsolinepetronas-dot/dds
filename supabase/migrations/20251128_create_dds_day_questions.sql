-- Migration: Create DDS Day Questions table
-- Description: Table to store questions drawn for a specific DDS session on a given day
-- This table represents the subset of questions randomly selected or drawn for a particular
-- DDS session on a specific date from the main question bank (dds_questions table).
-- It also stores the content information for the day that will be displayed to employees.

CREATE TABLE public.dds_day_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dds_session_id UUID REFERENCES public.dds_sessions(id) ON DELETE CASCADE NOT NULL,
  question_id UUID REFERENCES public.dds_questions(id) ON DELETE CASCADE NOT NULL,
  question_order INTEGER NOT NULL,
  drawn_date DATE DEFAULT CURRENT_DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  title TEXT,
  description TEXT,
  content_text TEXT,
  video_url TEXT
);

-- Enable RLS
ALTER TABLE public.dds_day_questions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for dds_day_questions
CREATE POLICY "Anyone can view day questions for active DDS"
  ON public.dds_day_questions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.dds_sessions
      WHERE dds_sessions.id = dds_day_questions.dds_session_id
      AND dds_sessions.is_active = true
    )
  );

CREATE POLICY "Admins can create day questions"
  ON public.dds_day_questions FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "Admins can update day questions"
  ON public.dds_day_questions FOR UPDATE
  TO authenticated
  USING (is_admin());

CREATE POLICY "Admins can delete day questions"
  ON public.dds_day_questions FOR DELETE
  TO authenticated
  USING (is_admin());

-- Create indexes for better performance
CREATE INDEX idx_dds_day_questions_session ON public.dds_day_questions(dds_session_id);
CREATE INDEX idx_dds_day_questions_question ON public.dds_day_questions(question_id);
CREATE INDEX idx_dds_day_questions_date ON public.dds_day_questions(drawn_date);

-- Unique constraint: a question can only appear once per session per day
CREATE UNIQUE INDEX idx_dds_day_questions_unique
  ON public.dds_day_questions(dds_session_id, question_id, drawn_date);

-- Add comment to table
COMMENT ON TABLE public.dds_day_questions IS 'Questions drawn for a specific DDS session on a given day from the question bank';