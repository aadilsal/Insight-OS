# Run InsightOS Locally

This guide explains how to run both backend and frontend in development.

## Prerequisites

- Python 3.10+
- Node.js 18+
- npm 9+
- Optional frontend `.env.local` values depending on your deployment setup

## 1. Run Backend (FastAPI)

From the repository root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

If you stay at repository root instead of `cd backend`, run:

```powershell
pip install -r backend/requirements.txt
```

Health check:

- Open `http://localhost:8000/health`
- Expected response: `{ "status": "ok" }`

## 2. Configure Frontend Environment

Create `frontend/.env.local` with values appropriate for your environment.

Optional setup:

```env
NEXT_PUBLIC_CONVEX_URL=https://your-project.convex.cloud
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

Common local values used in this project:

- `NEXT_PUBLIC_CONVEX_URL`: optional. Enables the Convex provider if you are using Convex.
- `NEXT_PUBLIC_API_BASE_URL`: optional. Overrides the frontend API helper. If omitted, development defaults to `http://localhost:8000`.

Do not commit real secrets to source control.

## 3. Run Frontend (Next.js)

Open a second terminal from repository root:

```powershell
cd frontend
npm install
npm run dev
```

Open:

- `http://localhost:3000`

## 4. Development Flow

1. Open `http://localhost:3000/signin` and sign in with any email address.
2. Upload a `.sql` schema in the Upload page.
  - You can download the built-in sample from `http://localhost:3000/sample_ecommerce.sql`.
3. Preview schema quality checks before initialization.
4. Choose either direct initialization or background upload job.
5. Run natural-language query generation in the Query page.
6. Run SQL safely via backend `/query` endpoint.
7. Generate CFO report directly or through a background job.
8. Build warehouse design from the Warehouse page.

## 5. Auth, Tenancy, and Job Model

- Sign-in creates a backend session token that is persisted to local JSON storage for single-instance deployments.
- Every uploaded database is assigned to the signed-in user.
- Query, query plan, and CFO access are denied for users who do not own the target database.
- Background jobs are persisted to local JSON storage and can be polled through `/jobs/{job_id}`.
- Uploaded databases are temporary SQLite files and are cleaned up after their TTL expires.

## Troubleshooting

- Backend fails to start:
  - Ensure virtual environment is activated.
  - Re-run `pip install -r requirements.txt`.
- Frontend redirects to `/signin` repeatedly:
  - Confirm backend is running and sign-in succeeds.
  - Clear localStorage if you have stale auth state.
- `401` or `403` responses from backend:
  - `401` usually means no valid `x-auth-token` was sent.
  - `403` usually means the signed-in user is trying to access another user's database or job.
- Convex generated file errors (for example `@/convex/_generated/api` missing):
  - The app now runs without Convex codegen by using local session storage for upload/query history.
  - If you want Convex persistence, initialize Convex and run code generation in `frontend` (typically `npx convex dev`).
- Frontend API errors:
  - Confirm backend is running on `http://localhost:8000`.
  - Current frontend code defaults to `http://localhost:8000` in development through the frontend API helper.
  - In production, the frontend defaults to same-origin `/api` unless `NEXT_PUBLIC_API_BASE_URL` is set.
  - If DevTools Network shows `200` but UI still shows `Failed to fetch`, this is usually CORS. Ensure backend is running with `CORSMiddleware` enabled.
- Background jobs never finish:
  - Confirm the backend process is still running, because job execution still happens in the backend process.
  - Refresh and inspect the Upload or CFO page status banner.
- Port conflict:
  - Change frontend port with `npm run dev -- -p 3001`.
  - Change backend port and update frontend API URLs accordingly.
- Playwright browser missing locally:
  - Run `cd frontend` then `npx playwright install chromium`.
