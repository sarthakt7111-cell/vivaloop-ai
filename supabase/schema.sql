-- VivaLoop Production Database Schema (Supabase / PostgreSQL)
-- Includes tables, foreign keys, indexes, and Row-Level Security (RLS) policies.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users table
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT,
    auth_provider TEXT NOT NULL DEFAULT 'email',
    avatar_url TEXT,
    preferences JSONB NOT NULL DEFAULT '{"voice_enabled": true, "voice_rate": 1.0, "voice_name": "default", "theme": "dark", "email_notifications": true}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Study Materials table
CREATE TABLE IF NOT EXISTS public.study_materials (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    file_url TEXT,
    source_type TEXT NOT NULL DEFAULT 'notes', -- 'pdf' | 'docx' | 'notes' | 'topic'
    extracted_text TEXT NOT NULL,
    chunks_json JSONB DEFAULT '[]'::jsonb,
    concepts_json JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_study_materials_user_id ON public.study_materials(user_id);

-- 3. Viva Sessions table
CREATE TABLE IF NOT EXISTS public.viva_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    material_id UUID REFERENCES public.study_materials(id) ON DELETE SET NULL,
    subject TEXT NOT NULL,
    topic TEXT NOT NULL,
    difficulty TEXT NOT NULL DEFAULT 'Intermediate',
    initial_difficulty TEXT NOT NULL DEFAULT 'Intermediate',
    question_style TEXT NOT NULL DEFAULT 'Conceptual',
    mode TEXT NOT NULL DEFAULT 'Text', -- 'Voice' | 'Text'
    adaptive_difficulty BOOLEAN NOT NULL DEFAULT TRUE,
    total_questions INTEGER NOT NULL DEFAULT 5,
    status TEXT NOT NULL DEFAULT 'in_progress', -- 'in_progress' | 'completed' | 'abandoned'
    duration INTEGER NOT NULL DEFAULT 15, -- minutes configured
    elapsed_seconds INTEGER NOT NULL DEFAULT 0,
    overall_score NUMERIC(5,2),
    report_json JSONB,
    session_notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_viva_sessions_user_id ON public.viva_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_viva_sessions_status ON public.viva_sessions(status);

-- 4. Viva Questions table
CREATE TABLE IF NOT EXISTS public.viva_questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES public.viva_sessions(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    concept TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    question_type TEXT NOT NULL DEFAULT 'primary', -- 'primary' | 'followup' | 'clarification' | 'prerequisite'
    sequence_number INTEGER NOT NULL,
    examiner_context TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_viva_questions_session_id ON public.viva_questions(session_id);

-- 5. Viva Answers table
CREATE TABLE IF NOT EXISTS public.viva_answers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    question_id UUID NOT NULL REFERENCES public.viva_questions(id) ON DELETE CASCADE,
    transcript TEXT NOT NULL,
    evaluation_json JSONB NOT NULL,
    score NUMERIC(5,2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_viva_answers_question_id ON public.viva_answers(question_id);

-- 6. Concept Mastery table
CREATE TABLE IF NOT EXISTS public.concept_mastery (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    concept TEXT NOT NULL,
    description TEXT DEFAULT '',
    prerequisites_json JSONB DEFAULT '[]'::jsonb,
    common_mistakes_json JSONB DEFAULT '[]'::jsonb,
    score_history_json JSONB DEFAULT '[]'::jsonb,
    mastery_score NUMERIC(5,2) NOT NULL DEFAULT 0,
    confidence NUMERIC(4,3) NOT NULL DEFAULT 0,
    attempts INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'not_tested', -- 'mastered' | 'developing' | 'weak' | 'not_tested'
    last_tested_at TIMESTAMPTZ,
    UNIQUE(user_id, subject, concept)
);

CREATE INDEX IF NOT EXISTS idx_concept_mastery_user_id ON public.concept_mastery(user_id);

-- 7. Learning Recommendations table
CREATE TABLE IF NOT EXISTS public.learning_recommendations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    concept TEXT NOT NULL,
    recommendation TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'medium',
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'in_progress' | 'completed'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_recommendations_user_id ON public.learning_recommendations(user_id);

-- ==========================================
-- Row-Level Security (RLS) Policies
-- ==========================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.viva_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.viva_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.viva_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.concept_mastery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_recommendations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users manage own study materials" ON public.study_materials
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users manage own viva sessions" ON public.viva_sessions
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users manage own viva questions" ON public.viva_questions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.viva_sessions s
            WHERE s.id = viva_questions.session_id AND s.user_id = auth.uid()
        )
    );

CREATE POLICY "Users manage own viva answers" ON public.viva_answers
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.viva_questions q
            JOIN public.viva_sessions s ON s.id = q.session_id
            WHERE q.id = viva_answers.question_id AND s.user_id = auth.uid()
        )
    );

CREATE POLICY "Users manage own concept mastery" ON public.concept_mastery
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users manage own recommendations" ON public.learning_recommendations
    FOR ALL USING (auth.uid() = user_id);

