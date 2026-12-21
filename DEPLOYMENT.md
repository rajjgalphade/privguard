# PrivGuard — Free Production Deployment Guide

Recommended zero-cost stack verified for **Next.js 16 + FastAPI + PostgreSQL** with minimal ops friction:

- **Frontend:** [Vercel](https://vercel.com) (Hobby Free) — native Next.js 16 App Router support
- **Backend API:** [Render](https://render.com) (Free Web Service via `render.yaml`) — lightweight `requirements.prod.txt` (~95 MB RAM)
- **PostgreSQL Database:** [Neon](https://neon.tech) (Free Serverless Postgres — persistent storage across deploys)
- **Email Verification OTPs:** Gmail App Password or [Brevo](https://www.brevo.com) Free SMTP (300 emails/day)

---

## Step 1 — Push Repository to GitHub
```bash
git init
git add .
git commit -m "Prepare PrivGuard for production deployment"
# Create a GitHub repository and push:
git remote add origin https://github.com/<your-username>/privguard.git
git branch -M main
git push -u origin main
```

## Step 2 — Create Free PostgreSQL Database (Neon)
1. Sign in to [Neon](https://neon.tech) and create a new project (`privguard-prod`).
2. Copy the **Connection String** (`postgresql://...sslmode=require`). This will be your `DATABASE_URL`.

## Step 3 — Deploy Backend API (Render Free Web Service)
1. In [Render](https://dashboard.render.com), click **New + -> Blueprint** (or **Web Service**) and connect your GitHub repo.
2. Root Directory: `backend`
   - **Build Command:** `pip install -r requirements.prod.txt`
   - **Start Command:** `alembic upgrade head && python seed.py && uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/health`
3. Set these **Environment Variables**:
   - `DATABASE_URL` = *(your Neon Postgres URL)*
   - `API_SECRET_TOKEN` = *(generate a strong 32+ char random string)*
   - `ALLOW_LOCAL_DEV` = `false`
   - `AI_PROVIDER` = `gemini`
   - `GEMINI_API_KEY` = *(your Gemini API key)*
   - `ADMIN_EMAIL` = `rajgalphade085@gmail.com` *(or your admin email)*
   - `ADMIN_PASSWORD` = *(your chosen strong admin password)*
   - `SMTP_HOST` = `smtp.gmail.com`
   - `SMTP_PORT` = `587`
   - `SMTP_USER` = *(your SMTP email)*
   - `SMTP_PASS` = *(your Gmail App Password or Brevo SMTP key)*
   - `SMTP_FROM` = *(your sender email)*
   - `ALLOWED_ORIGINS` = `https://<your-app>.vercel.app` *(update right after Step 4)*

4. Verify backend health at `https://<your-render-service>.onrender.com/health` -> `{"status":"ok","database":"connected"}`.

## Step 4 — Deploy Frontend (Vercel Free)
1. In [Vercel](https://vercel.com/new), import the same GitHub repo.
2. Set **Root Directory** to `frontend` (leave Build Command as `npm run build`).
3. Add **Environment Variable**:
   - `NEXT_PUBLIC_API_URL` = `https://<your-render-service>.onrender.com/api/v1`
4. Deploy. Copy your live URL (`https://<your-app>.vercel.app`) and paste it into Render's `ALLOWED_ORIGINS`, then redeploy/restart the backend service once.
