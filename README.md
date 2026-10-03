# Email Intelligence Platform

> Discover publicly available information associated with an email address. Evidence-based results with full source transparency.

**⚠️ Important Disclaimer:** Results are labeled as "possible matches" and should not be treated as confirmed fact. This tool must not be used for stalking, harassment, or unauthorized surveillance.

---

## Architecture

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Next.js    │────▶│   FastAPI     │────▶│  PostgreSQL  │
│   Frontend   │     │   Backend     │     │   Database   │
│   :3000      │     │   :8000       │     │   :5432      │
└──────────────┘     └──────┬───────┘     └──────────────┘
                            │
                     ┌──────▼───────┐     ┌──────────────┐
                     │    Celery     │────▶│    Redis      │
                     │    Worker     │     │   :6379       │
                     └──────┬───────┘     └──────────────┘
                            │
                  ┌─────────┼─────────┐
                  ▼         ▼         ▼
             ┌────────┐ ┌────────┐ ┌────────┐
             │ GitHub │ │ Domain │ │  More  │
             │Collector│ │Collector│ │ (add) │
             └────────┘ └────────┘ └────────┘
```

## Quick Start

### Prerequisites
- Docker & Docker Compose

### Setup

```bash
# 1. Clone & configure
cp .env.example .env
# Edit .env with your settings (at minimum, change JWT_SECRET)

# 2. Start everything
docker compose up --build

# 3. Access
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

### Development (without Docker)

**Backend:**
```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
celery -A app.workers.celery_app worker --loglevel=info
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15, TypeScript, Tailwind CSS, Lucide Icons |
| Backend | Python 3.12, FastAPI, Pydantic, SQLAlchemy 2.0 |
| Database | PostgreSQL 16 |
| Cache/Queue | Redis 7 |
| Background Jobs | Celery |
| Migrations | Alembic |
| Auth | JWT + bcrypt |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/auth/signup` | Create account (requires ToS acceptance) |
| `POST` | `/api/v1/auth/login` | Authenticate |
| `POST` | `/api/v1/search` | Start email search job |
| `GET` | `/api/v1/search/{id}` | Poll search status + profiles |
| `GET` | `/api/v1/profile/{id}` | Get profile (user-authorized) |
| `GET` | `/api/v1/search/history` | Paginated search history |
| `POST` | `/api/v1/reports` | Report incorrect result |
| `POST` | `/api/v1/suppression-requests` | Request data removal |
| `GET` | `/api/v1/admin/stats` | Admin dashboard stats |
| `GET` | `/api/v1/admin/reports` | Admin report queue |

## Collectors

| Collector | Source | What it does |
|-----------|--------|-------------|
| GitHub | GitHub Search API | Finds user profiles by email, extracts name/company/bio |
| Domain | Website + Gravatar | Checks domain website metadata, Gravatar profile |

### Adding a New Collector

1. Create `backend/app/collectors/your_source.py`
2. Extend `BaseCollector` and implement `async def collect(self, email: str) -> CollectorResult`
3. Register in `backend/app/workers/tasks.py` → `COLLECTORS` list
4. Every piece of data MUST include `source_platform`, `source_url`, `confidence`, and `collected_at`

## Identity Resolution

Transparent, signal-based confidence scoring:

| Signal | Strength | Weight |
|--------|----------|--------|
| Same email | Strong | 0.95 |
| Same verified domain | Strong | 0.85 |
| Cross-linked profiles | Strong | 0.80 |
| Same username | Medium | 0.55 |
| Same company | Medium | 0.50 |
| Same name | Weak | 0.30 |
| Same location | Weak | 0.20 |

Scores are **never opaque** — they're always returned with contributing signals so the UI can explain why a confidence level was assigned.

## Security & Privacy

- All searched emails stored as SHA-256 hashes
- Profile access authorized via `search_profiles` join table (no bare ID lookups)
- Dual rate limiting: per-user (configurable by tier) + per-target (global)
- Suppression list for GDPR/data-broker-law removal requests
- Evidence retention auto-purge (configurable via `EVIDENCE_RETENTION_DAYS`)
- ToS acceptance mandatory at signup

## Legal / Compliance TODO

> **This section documents items requiring separate legal review before production deployment.**

- [ ] **Data-broker registration:** Several US states (CA, TX, VT, OR, and others) have data-broker registration requirements that may apply to this business model. Consult legal counsel to determine applicability.
- [ ] **Breach data sourcing:** If breach/exposure data is added in the future (e.g., HIBP API), this constitutes a materially different risk category and needs independent legal review.
- [ ] **GDPR Data Processing Agreement (DPA):** Required if processing EU residents' data.
- [ ] **CCPA/CPRA compliance:** California consumer privacy rights may impose additional obligations.
- [ ] **International data transfer:** If operating across borders, ensure compliance with applicable data transfer frameworks.

## Running Tests

```bash
cd backend
pip install pytest pytest-asyncio
pytest tests/ -v
```

## Environment Variables

See [`.env.example`](.env.example) for the full list of configuration options.

## License

Private — not licensed for redistribution.
