# VivaLoop — AI Adaptive Viva Examiner

> **Stop Memorizing. Start Understanding.**  
> *An AI-powered adaptive examination platform that evaluates conceptual understanding through interactive voice and text examinations, detects misconceptions, asks intelligent follow-up questions, and tracks long-term knowledge mastery.*

[![License: MIT](https://img.shields.io/badge/License-MIT-7c3aed.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.9+-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%26_RLS-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)

---

## 1. Project Overview

**VivaLoop** is an adaptive AI oral examination and conceptual assessment platform built to simulate a rigorous university viva, technical interview, or Socratic oral defense. Instead of rewarding rote memorization or keyword-matching multiple-choice quizzes, VivaLoop challenges learners with one focused question at a time, probes incomplete reasoning with targeted follow-ups, and builds a longitudinal **Visual Knowledge Map** backed by repeated assessment evidence.

---

## 2. Problem Statement

Traditional digital assessments—multiple-choice quizzes, flashcards, and generic AI chatbots—suffer from three structural flaws:
- **Recognition over Comprehension**: Students can guess or memorize surface patterns without understanding underlying mechanisms or failure modes.
- **Agreeable AI Chatbots**: General-purpose chat interfaces often validate vague answers or reveal the solution before the learner reasons through it.
- **No Longitudinal Evidence**: Passing a single quiz marks a topic "complete" even when conceptual gaps remain.

---

## 3. Our Solution

VivaLoop replaces passive quizzes with an **active, adaptive oral examiner**:
- **Socratic Examiner Persona**: Asks one question at a time, withholds the ideal answer during the exam, and probes superficial or ambiguous responses.
- **6-Dimension Conceptual Grading**: Evaluates *Conceptual Understanding*, *Technical Accuracy*, *Depth of Explanation*, *Logical Reasoning*, *Practical Application*, and *Clarity of Communication* using structured Pydantic outputs.
- **Evidence-Weighted Mastery**: Tracks concepts across multiple sessions; a concept is never marked `Mastered` from a single lucky answer.

---

## 4. Key Features

- **Source-Grounded Viva Creation**: Upload PDF or DOCX study materials, paste lecture notes, enter custom topics, or choose from curated domain banks.
- **Interactive AI Viva Room**: 3-panel examination workspace with live session timer, adaptive difficulty indicator, conversation history, live evaluation signals, and auto-saved session notes.
- **Voice & Text Examination Modes**: Real-time browser Speech-to-Text (`SpeechRecognition`), spoken AI questions (`SpeechSynthesis`), and Web Audio API microphone waveform metering with seamless text fallback.
- **Adaptive Follow-Up Engine**: Escalates difficulty on strong reasoning, asks clarification/application probes on partial answers, and steps down to prerequisite concepts on misconceptions.
- **Diagnostic Performance Reports**: Competency radar chart, question trajectory bar chart, strongest/weakest concepts, misconceptions detected, and Markdown export.
- **Visual Knowledge Map**: Interactive SVG concept graph showing `Mastered`, `Developing`, `Weak`, and `Not Tested` states with prerequisite edges and attempt history.
- **Clearly Labelled Demo Mode**: Instant exploration with sample history and real-time evaluation when external LLM API keys are not configured.

---

## 5. How VivaLoop Works

1. **Ground**: Upload a PDF/DOCX or select a subject/topic. The Document Processing Agent extracts text, builds overlapping chunks, and indexes key concepts.
2. **Examine**: Enter the AI Viva Room. The Question Generation & Examiner Agents deliver one difficulty-calibrated question at a time via voice or text.
3. **Evaluate & Adapt**: Each answer is scored across 6 dimensions. The Adaptive Learning Agent adjusts difficulty and decides whether to ask a follow-up probe or advance to a new concept.
4. **Synthesize**: Upon completion, the Report Generation Agent compiles a diagnostic report and updates the learner's Knowledge Map.

---

## 6. System Architecture (Mermaid)

### Overall System Architecture

```mermaid
flowchart LR
    User["Learner Browser (Next.js + Voice Web APIs)"] -->|"HTTPS / JWT"| API["FastAPI Backend"]
    API --> Auth["Auth & Security (JWT / Supabase Auth)"]
    API --> DocAgent["Document Agent (PyMuPDF / python-docx / TF-IDF RAG)"]
    API --> Orch["Viva Orchestrator"]
    Orch --> QAgent["Question Generation Agent"]
    Orch --> EvalAgent["Answer Evaluation Agent (6-Dim JSON)"]
    Orch --> AdaptAgent["Adaptive Learning Agent"]
    Orch --> RepAgent["Report Generation Agent"]
    QAgent --> LLM["LLM Client (OpenAI / Gemini / Demo Engine)"]
    EvalAgent --> LLM
    RepAgent --> LLM
    API --> DB["PostgreSQL / Supabase (SQLite Local Dev)"]
```

### AI Examination Workflow

```mermaid
sequenceDiagram
    participant L as Learner
    participant UI as AI Viva Room
    participant API as FastAPI Viva Router
    participant Eval as Evaluation Agent
    participant Adapt as Adaptive Agent

    UI->>API: POST /api/viva/sessions
    API-->>UI: Question 1 (Calibrated Difficulty)
    L->>UI: Spoken / Typed Answer
    UI->>API: POST /api/viva/sessions/{id}/answer
    API->>Eval: Evaluate across 6 dimensions + RAG context
    Eval-->>API: Structured AnswerEvaluation JSON
    API->>Adapt: Update ConceptMastery + Compute Next Difficulty
    Adapt-->>API: Follow-up Probe or Next Primary Question
    API-->>UI: Feedback + Next Question (or Final Report)
```

### Adaptive Question Generation Workflow

```mermaid
flowchart TD
    Ans["Student Answer Evaluated (Score 0-100)"] --> Check{"Score Band?"}
    Check -->|"Score >= 82"| Up["Escalate Difficulty (+1 level if Adaptive On)"]
    Check -->|"58 <= Score < 82"| Mid["Ask Clarification or Application Follow-Up"]
    Check -->|"Score < 48"| Down["Step Down Difficulty & Probe Prerequisite Concept"]
    Up --> Dedup["Check Asked Questions & Tested Concepts"]
    Mid --> Dedup
    Down --> Dedup
    Dedup --> NextQ["Emit Non-Redundant Next Question"]
```

---

## 7. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Recharts, Lucide Icons |
| **Voice** | Web Speech API (`SpeechRecognition` & `SpeechSynthesis`), Web Audio API (`AnalyserNode`) |
| **Backend** | Python 3.9+, FastAPI, Pydantic v2, SQLAlchemy 2.0, PyJWT |
| **Document & RAG** | PyMuPDF (`pymupdf`), `python-docx`, TF-IDF Cosine Retrieval |
| **Database & Auth** | Supabase PostgreSQL + Row-Level Security (`supabase/schema.sql`), SQLite for zero-config local dev |
| **Deployment** | Vercel (Frontend), Render (Backend), Supabase (Database) |

---

## 8. Project Folder Structure

```text
vivaloop-ai/
├── backend/
│   ├── app/
│   │   ├── agents/          # Modular AI agents (Document, Question, Evaluation, Adaptive, Examiner, Report)
│   │   ├── core/            # Config, SQLAlchemy DB, PBKDF2 + JWT security
│   │   ├── models/          # ORM models
│   │   ├── routers/         # FastAPI endpoints (auth, materials, viva, dashboard)
│   │   ├── schemas/         # Pydantic v2 request/response & structured AI schemas
│   │   └── main.py          # FastAPI app entrypoint
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/             # Landing, Auth, Dashboard, Create Viva, Viva Room, Results, Knowledge Map, History, Settings
│   │   ├── components/      # Shared AppShell navigation
│   │   ├── context/         # AuthContext
│   │   ├── hooks/           # useVoiceViva (STT, TTS, Web Audio meter)
│   │   └── lib/             # Typed REST API client
│   ├── .env.local.example
│   └── package.json
├── supabase/
│   └── schema.sql           # Production PostgreSQL schema with RLS policies
├── docs/
│   └── ARCHITECTURE.md      # Detailed agent & deployment documentation
├── tests/
│   └── test_api_e2e.py      # End-to-end FastAPI test suite
├── .env.example
├── .gitignore
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE
└── SECURITY.md
```

---

## 9. Installation & Local Setup

### Prerequisites
- Node.js 20+ & npm
- Python 3.9+

### Backend Setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8010
```

> **Zero-Config Local Mode**: Leave `DATABASE_URL` empty to use local SQLite (`backend/vivaloop.db`). Leave `OPENAI_API_KEY` and `GEMINI_API_KEY` empty to run in clearly labelled **Demo Mode**.

### Frontend Setup

```bash
cd frontend
cp .env.local.example .env.local
# Ensure NEXT_PUBLIC_API_URL matches your backend port (e.g. http://localhost:8010)
npm install
npm run dev
```

Open `http://localhost:3000`.

---

## 10. Environment Variables

See [`.env.example`](.env.example) and [`backend/.env.example`](backend/.env.example):

- `NEXT_PUBLIC_API_URL`: Backend base URL for the Next.js client.
- `DATABASE_URL`: PostgreSQL / Supabase connection string (optional locally).
- `JWT_SECRET_KEY`: Secret key for JWT signing.
- `AI_PROVIDER`: `auto` | `openai` | `gemini` | `demo`.
- `OPENAI_API_KEY` / `GEMINI_API_KEY`: Optional LLM API keys for live structured evaluation.
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: Optional Supabase configuration.

---

## 11. API Documentation Overview

When the backend is running, interactive OpenAPI docs are available at `/docs`:

- `GET /api/health` — Service health and active AI provider mode
- `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/demo-session`, `GET /api/auth/me`
- `POST /api/materials/upload` — Upload PDF/DOCX/TXT/MD for RAG indexing
- `POST /api/viva/sessions` — Initialize an adaptive viva session
- `POST /api/viva/sessions/{id}/answer` — Evaluate answer and generate next adaptive probe
- `POST /api/viva/sessions/{id}/complete` — Finalize session and synthesize report
- `GET /api/dashboard/summary`, `GET /api/knowledge-map`, `GET /api/recommendations`

---

## 12. Database Schema Overview

Defined in [`supabase/schema.sql`](supabase/schema.sql):
- `users`: Account identity, auth provider, and voice/theme preferences.
- `study_materials`: Extracted text, overlapping RAG chunks, and extracted concepts.
- `viva_sessions`: Session metadata, difficulty trajectory, elapsed time, and final `report_json`.
- `viva_questions` & `viva_answers`: Sequential questions, transcripts, and 6-dimension `evaluation_json`.
- `concept_mastery`: Longitudinal mastery score, attempt count, confidence, common mistakes, and status.
- `learning_recommendations`: Prioritized revision actions.

---

## 13. Screenshots

> *Placeholder section — add screenshots after capturing your local or deployed UI.*

- `[Screenshot Placeholder: Landing Page & Interactive Viva Simulator]`
- `[Screenshot Placeholder: 3-Panel AI Viva Room with Voice Waveform]`
- `[Screenshot Placeholder: Results Radar Chart & Knowledge Map]`

---

## 14. Roadmap & Future Scope

### Roadmap
- **Phase 1 (Implemented)**: Landing page, auth, dashboard, topic-based viva, 6-dimension evaluation, final reports.
- **Phase 2 (Implemented)**: PDF/DOCX RAG grounding, adaptive follow-up questions, session history, visual knowledge map.
- **Phase 3 (Implemented & Evolving)**: Browser voice STT/TTS, longitudinal mastery tracking, Markdown/link report sharing.

### Future Scope
- Vector embeddings (pgvector) for multi-document semantic retrieval across entire course textbooks.
- Whisper / ElevenLabs server-side audio pipelines for studio-grade multilingual oral exams.
- Institutional cohort dashboards, rubric customization, and LTI/LMS integrations.

---

## 15. Security Considerations

See [`SECURITY.md`](SECURITY.md). All LLM keys and JWT secrets remain strictly on the backend, file uploads are validated by extension and size, passwords use PBKDF2-HMAC-SHA256 with random salts, and `supabase/schema.sql` enforces Row-Level Security (RLS) per user.

---

## 16. Contributing & License

- Contributions are welcome! Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
- Licensed under the **MIT License** — see [`LICENSE`](LICENSE).
