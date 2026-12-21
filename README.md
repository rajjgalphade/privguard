# PrivGuard

**Enterprise Privacy Compliance & Dark-Pattern Auditing Platform** mapped to **EU GDPR (2016/679)**, **India DPDPA 2023**, and **UX Dark Pattern Guidelines**.

- **Live Web App:** https://privguard-audit.vercel.app
- **API Health Endpoint:** https://privguard-api-pz83.onrender.com/health

---

## Core Capabilities

- **Multi-Mode Auditing:** Audit live public website URLs (SSRF-protected crawler), uploaded policy files (`.pdf`, `.txt`, `.md`), or pasted legal drafts.
- **Instant 60-Second Readiness Check:** Interactive browser-based readiness self-assessment across consent, notice, erasure rights, children's data, DPO/grievance contact, and breach SLA.
- **Statutory Citation Engine:** Maps findings to specific **GDPR Articles**, **DPDPA 2023 Sections**, quoted policy clauses, severity ratings, and actionable remediation steps (powered by Gemini 2.5 Flash with deterministic rules fallback).
- **Compliance Workspace:** Overview scorecards, audit history, evidence explorer, remediation tracker (`Open` -> `In Progress` -> `Resolved`), executive PDF report exports, and admin workspace/team controls.
- **Security & Multi-Tenancy:**
  - Verified email registration & password-reset OTPs (HTTPS email bridge / SMTP)
  - `bcrypt` password hashing and signed JWT sessions
  - PostgreSQL Row-Level Security (`app.current_tenant`) and server-side RBAC
  - Strict SSRF URL validation (blocks localhost, private/CGNAT IP ranges, IPv6-mapped loopbacks, and cloud metadata hosts in production)
  - Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) and endpoint rate limiting (`slowapi`)

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js 16 (App Router, TypeScript), Tailwind CSS, React Query, Zustand |
| **Backend** | FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2, `httpx`, `lxml`, `pypdf` |
| **AI / Analysis** | `langchain-google-genai` (Gemini 2.5 Flash) + deterministic legal rules engine |
| **Database** | PostgreSQL (Neon serverless in production, SQLite supported for local dev) |
| **Hosting** | Vercel (Frontend) + Render (Backend API) + Neon (PostgreSQL) |

---

## Repository Structure

```text
├── backend/
│   ├── alembic/             # Database schema & PostgreSQL RLS migrations
│   ├── core/                # Contextvars, structured logging, middleware, rate limiter
│   ├── data/                # Statutory reference texts (GDPR, DPDPA 2023)
│   ├── routers/             # Auth, users, roles, documents, evidence, remediation, audit logs
│   ├── schemas/             # Pydantic request/response contracts
│   ├── services/            # Tenant-scoped business logic
│   ├── tests/               # Backend API, auth, RBAC, RLS, and SSRF tests
│   ├── agents.py            # Gemini + statutory rules compliance analyzer
│   ├── main.py              # FastAPI app, audit routes, background tasks
│   ├── scraper.py           # SSRF-safe policy crawler
│   ├── security.py          # Password hashing & JWT verification
│   ├── ssrf_protection.py   # URL & IP validation against SSRF
│   ├── seed.py              # Initial organization, role, and admin bootstrap
│   └── requirements.prod.txt
├── frontend/
│   ├── src/app/             # Next.js App Router pages (/, /privacy, /terms, /login, /register, workspace)
│   ├── src/api/             # Typed Axios API clients
│   ├── src/components/      # Shared UI primitives, ThemeToggle, QuickReadinessChecker
│   └── src/lib/             # Client-side PDF report generator
├── dummy-target-site/       # Sample policy page for local scanner testing
├── DEPLOYMENT.md            # Free cloud deployment guide (Neon + Render + Vercel)
├── render.yaml              # Render Web Service blueprint
└── docker-compose.yml       # Local containerized setup
```

---

## Local Development

### Prerequisites
- Python 3.11+
- Node.js 20+

### 1. Backend Setup
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# In backend/.env set DATABASE_URL=sqlite:///./enterprise.db and ALLOW_LOCAL_DEV=true
alembic upgrade head
python seed.py
```

### 2. Frontend Setup
```powershell
cd frontend
npm install
```

### 3. Run All Services Together
From the repository root (`E:\Projects\privacy-auditor`):
```powershell
npm install
npm run dev
```
This starts:
- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:8080
- **Sample Target Site:** http://localhost:8000

---

## Production Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for full configuration of **Neon PostgreSQL**, **Render Web Service** ([render.yaml](./render.yaml)), and **Vercel**.
