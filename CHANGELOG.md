# Changelog

All notable changes to **VivaLoop** will be documented in this file.

## [1.0.0] - 2026-11-28

### Added
- **Landing Page (`/`)**: 9-section SaaS landing page with interactive AI Viva simulator.
- **Authentication (`/auth`)**: Email signup/login, Google OAuth hook, forgot password, and Demo Mode.
- **Dashboard (`/dashboard`)**: KPI summary, weekly activity & subject performance charts, recommended next viva.
- **Viva Configurator (`/create-viva`)**: PDF/DOCX upload, pasted notes, custom topics, predefined subjects, and Adaptive Difficulty toggle.
- **AI Viva Room (`/viva/[sessionId]`)**: 3-panel examination interface with Web Speech API STT/TTS, Web Audio microphone meter, text fallback, and auto-saved notes.
- **Results (`/results/[sessionId]`)**: 6-dimension competency radar, trajectory chart, Q&A breakdown, and Markdown export.
- **Knowledge Map (`/knowledge-map`)** & **History (`/history`)** & **Settings (`/settings`)**.
- **Modular AI Agents**: Document Processing (RAG), Question Generation, Answer Evaluation, Adaptive Learning, Examiner, and Report Generation agents.
- **Supabase Schema**: Production PostgreSQL schema with RLS policies (`supabase/schema.sql`).
