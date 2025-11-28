
-- Migration: 20251029170449
-- Create DDS Sessions table (temas de DDS)
CREATE TABLE public.dds_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  content_text TEXT,
  video_url TEXT,
  is_active BOOLEAN DEFAULT false,
  questions_to_draw INTEGER DEFAULT 5,
  passing_score INTEGER DEFAULT 80,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create DDS Questions Bank (banco de questões por tema)
CREATE TABLE public.dds_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dds_session_id UUID REFERENCES public.dds_sessions(id) ON DELETE CASCADE NOT NULL,
  question TEXT NOT NULL,
  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  option_c TEXT NOT NULL,
  option_d TEXT NOT NULL,
  correct_answer TEXT NOT NULL CHECK (correct_answer IN ('A', 'B', 'C', 'D')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create DDS Participations (registro de participação com nota e assinatura)
CREATE TABLE public.dds_participations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dds_session_id UUID REFERENCES public.dds_sessions(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  employee_name TEXT NOT NULL,
  employee_registration TEXT,
  sector TEXT,
  position TEXT,
  score INTEGER NOT NULL,
  passing_score INTEGER NOT NULL,
  passed BOOLEAN NOT NULL,
  signature_data TEXT NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create DDS Answers (respostas dadas)
CREATE TABLE public.dds_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participation_id UUID REFERENCES public.dds_participations(id) ON DELETE CASCADE NOT NULL,
  question_id UUID REFERENCES public.dds_questions(id) ON DELETE CASCADE NOT NULL,
  selected_answer TEXT NOT NULL CHECK (selected_answer IN ('A', 'B', 'C', 'D')),
  is_correct BOOLEAN NOT NULL,
  answered_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.dds_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dds_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dds_participations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dds_answers ENABLE ROW LEVEL SECURITY;

-- RLS Policies for dds_sessions
CREATE POLICY "Anyone can view active DDS sessions"
  ON public.dds_sessions FOR SELECT
  USING (is_active = true OR auth.uid() = created_by);

CREATE POLICY "Authenticated users can create DDS sessions"
  ON public.dds_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own DDS sessions"
  ON public.dds_sessions FOR UPDATE
  USING (auth.uid() = created_by);

CREATE POLICY "Users can delete their own DDS sessions"
  ON public.dds_sessions FOR DELETE
  USING (auth.uid() = created_by);

-- RLS Policies for dds_questions
CREATE POLICY "Anyone can view questions for active DDS"
  ON public.dds_questions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.dds_sessions
      WHERE dds_sessions.id = dds_questions.dds_session_id
      AND (dds_sessions.is_active = true OR dds_sessions.created_by = auth.uid())
    )
  );

CREATE POLICY "Authenticated users can create questions"
  ON public.dds_questions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.dds_sessions
      WHERE dds_sessions.id = dds_questions.dds_session_id
      AND dds_sessions.created_by = auth.uid()
    )
  );

CREATE POLICY "Users can update questions for their DDS"
  ON public.dds_questions FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.dds_sessions
      WHERE dds_sessions.id = dds_questions.dds_session_id
      AND dds_sessions.created_by = auth.uid()
    )
  );

CREATE POLICY "Users can delete questions for their DDS"
  ON public.dds_questions FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.dds_sessions
      WHERE dds_sessions.id = dds_questions.dds_session_id
      AND dds_sessions.created_by = auth.uid()
    )
  );

-- RLS Policies for dds_participations
CREATE POLICY "Users can view their own participations"
  ON public.dds_participations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can create participations"
  ON public.dds_participations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- RLS Policies for dds_answers
CREATE POLICY "Users can view their own answers"
  ON public.dds_answers FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.dds_participations
      WHERE dds_participations.id = dds_answers.participation_id
      AND dds_participations.user_id = auth.uid()
    )
  );

CREATE POLICY "Authenticated users can create answers"
  ON public.dds_answers FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.dds_participations
      WHERE dds_participations.id = dds_answers.participation_id
      AND dds_participations.user_id = auth.uid()
    )
  );

-- Create trigger for updated_at on dds_sessions
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.dds_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Create indexes for better performance
CREATE INDEX idx_dds_sessions_active ON public.dds_sessions(is_active);
CREATE INDEX idx_dds_questions_session ON public.dds_questions(dds_session_id);
CREATE INDEX idx_dds_participations_user ON public.dds_participations(user_id);
CREATE INDEX idx_dds_participations_session ON public.dds_participations(dds_session_id);
CREATE INDEX idx_dds_answers_participation ON public.dds_answers(participation_id);

-- Migration: 20251029170523
-- Fix security issue: Add search_path to handle_updated_at function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public;

-- Migration: 20251030104958
-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'employee');

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Enable RLS
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), 'admin')
$$;

-- RLS Policies for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY "Admins can insert roles"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update roles"
ON public.user_roles
FOR UPDATE
TO authenticated
USING (public.is_admin());

CREATE POLICY "Admins can delete roles"
ON public.user_roles
FOR DELETE
TO authenticated
USING (public.is_admin());

-- Create profiles table for additional user information
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  registration TEXT,
  position TEXT,
  sector TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.is_admin());

-- Create trigger for updated_at
CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- Update DDS tables RLS policies to use is_admin function
DROP POLICY IF EXISTS "Authenticated users can create DDS sessions" ON public.dds_sessions;
DROP POLICY IF EXISTS "Users can update their own DDS sessions" ON public.dds_sessions;
DROP POLICY IF EXISTS "Users can delete their own DDS sessions" ON public.dds_sessions;

CREATE POLICY "Admins can create DDS sessions"
ON public.dds_sessions
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update DDS sessions"
ON public.dds_sessions
FOR UPDATE
TO authenticated
USING (public.is_admin());

CREATE POLICY "Admins can delete DDS sessions"
ON public.dds_sessions
FOR DELETE
TO authenticated
USING (public.is_admin());

-- Update DDS questions policies
DROP POLICY IF EXISTS "Authenticated users can create questions" ON public.dds_questions;
DROP POLICY IF EXISTS "Users can update questions for their DDS" ON public.dds_questions;
DROP POLICY IF EXISTS "Users can delete questions for their DDS" ON public.dds_questions;

CREATE POLICY "Admins can create questions"
ON public.dds_questions
FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update questions"
ON public.dds_questions
FOR UPDATE
TO authenticated
USING (public.is_admin());

CREATE POLICY "Admins can delete questions"
ON public.dds_questions
FOR DELETE
TO authenticated
USING (public.is_admin());

-- Migration: 20251101110613
-- Add policy for admins to view all participations for compliance monitoring
CREATE POLICY "Admins can view all participations" 
ON public.dds_participations 
FOR SELECT 
TO authenticated 
USING (is_admin());
