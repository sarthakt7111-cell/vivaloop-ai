# VivaLoop Architecture & Deployment Guide

## 1. Modular AI Architecture

VivaLoop separates orchestration from evaluation across six focused agents in `backend/app/agents/`:

1. **Document Processing Agent (`document_agent.py`)**: Extracts text from PDFs (`pymupdf`) and DOCX (`python-docx`), splits content into overlapping chunks, extracts domain concepts, and ranks chunks via TF-IDF cosine similarity for RAG.
2. **Question Generation Agent (`question_agent.py`)**: Generates non-redundant questions calibrated to `Beginner | Intermediate | Advanced | Expert` and `Conceptual | Practical | Analytical | Interview-style`.
3. **Answer Evaluation Agent (`evaluation_agent.py`)**: Evaluates answers across 6 dimensions (`conceptual_understanding`, `technical_accuracy`, `depth_of_explanation`, `logical_reasoning`, `practical_application`, `clarity_of_communication`), identifies missing concepts and misconceptions, and returns strict `AnswerEvaluation` JSON.
4. **Adaptive Learning Agent (`adaptive_agent.py`)**: Escalates or steps down difficulty dynamically and updates `ConceptMastery` using repeated-evidence rules (at least 2 attempts, score >= 78, confidence >= 0.68 before marking `mastered`).
5. **Examiner Agent (`examiner_agent.py`)**: Bridges diagnostic feedback into the next probe without revealing full ideal answers prematurely.
6. **Report Generation Agent (`examiner_agent.py`)**: Synthesizes the final report with 4 headline scores, strongest/weakest concepts, misconceptions, and next-viva recommendations.

## 2. Production Deployment (Vercel + Render + Supabase)

### Database (Supabase)
1. Create a Supabase project and run `supabase/schema.sql` in the SQL Editor.
2. Copy the PostgreSQL connection string (`DATABASE_URL`), `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.

### Backend (Render)
- Root Directory: `backend`
- Build Command: `pip install -r requirements.txt`
- Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment Variables: `DATABASE_URL`, `JWT_SECRET_KEY`, `OPENAI_API_KEY` (or `GEMINI_API_KEY`), `FRONTEND_URL`

### Frontend (Vercel)
- Root Directory: `frontend`
- Framework Preset: `Next.js`
- Environment Variable: `NEXT_PUBLIC_API_URL=https://your-render-backend.onrender.com`
