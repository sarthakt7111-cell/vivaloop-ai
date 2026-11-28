# Contributing to VivaLoop

We welcome contributions to **VivaLoop – AI Adaptive Viva Examiner**!

## Development Workflow

1. Fork the repository and create a feature branch:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Follow the local setup instructions in `README.md` for `backend/` and `frontend/`.
3. Keep AI agent prompts and structured Pydantic schemas modular inside `backend/app/agents/` and `backend/app/schemas/`.
4. Never commit `.env`, `.env.local`, API keys, or local `.db` files.
5. Run backend tests and frontend build checks before opening a Pull Request:
   ```bash
   cd backend && PYTHONPATH=. .venv/bin/python -m unittest discover -s ../tests
   cd frontend && npm run build
   ```

## Pull Request Guidelines

- Use clear, conventional commit messages (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`).
- Describe the problem, the architectural change, and how you verified it.
