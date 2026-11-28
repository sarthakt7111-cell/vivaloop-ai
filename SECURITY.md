# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in **VivaLoop**, please **do not** open a public issue with exploit details. Instead, report it privately to the repository maintainer via GitHub Security Advisories or private contact.

## Security Practices in VivaLoop

- **No Secrets in Client Code**: All LLM API keys (`OPENAI_API_KEY`, `GEMINI_API_KEY`) and `JWT_SECRET_KEY` remain strictly on the FastAPI backend.
- **Row-Level Security (RLS)**: `supabase/schema.sql` enforces user-level isolation across all tables (`study_materials`, `viva_sessions`, `viva_questions`, `viva_answers`, `concept_mastery`, `learning_recommendations`).
- **Upload Validation**: File uploads are restricted by extension (`.pdf`, `.docx`, `.txt`, `.md`) and size (`15MB` default limit).
- **Password Hashing**: Passwords are hashed using PBKDF2-HMAC-SHA256 with per-user 16-byte random salts.
