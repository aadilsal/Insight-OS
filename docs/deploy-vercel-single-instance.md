# Deploy InsightOS to a Single Vercel Project

This guide shows how to deploy frontend and backend under one Vercel project/domain.

The repository now includes the baseline Vercel entrypoint files described below:

- `api/index.py`
- `vercel.json`

## Goal

- Frontend and API share one domain, for example:
  - Frontend: `https://your-app.vercel.app`
  - API: `https://your-app.vercel.app/api/*`

## Important Current State

The frontend now builds API requests through a central helper and injects auth headers from browser state.

The application also currently depends on:

- File-backed backend auth sessions on local disk.
- File-backed backend background job registry on local disk.
- Temporary SQLite database files stored on local disk.

For single-domain Vercel deployment, API traffic now resolves cleanly to same-origin paths such as `/api/...`, but the local-disk state model is still not a strong fit for Vercel serverless execution.

## Recommended Monorepo Layout for Vercel

Keep this repository as monorepo and add:

```text
insight-os/
  api/
    index.py
  backend/
    main.py
    requirements.txt
  frontend/
    ...
  vercel.json
```

## 1. `api/index.py`

The repository already includes a small ASGI entrypoint that imports the FastAPI app from backend and strips the `/api` prefix before dispatching requests.

```python
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.append(str(BACKEND_DIR))

from main import app
```

Vercel Python runtime will serve this app as serverless endpoint(s).

## 2. `vercel.json`

The repository root now includes this routing configuration:

```json
{
  "version": 2,
  "builds": [
    { "src": "api/index.py", "use": "@vercel/python" },
    { "src": "frontend/package.json", "use": "@vercel/next" }
  ],
  "routes": [
    { "src": "/api/(.*)", "dest": "/api/index.py" },
    { "src": "/(.*)", "dest": "/frontend/$1" }
  ]
}
```

If your Vercel account or framework settings differ, use equivalent rewrites in Vercel project settings.

## 3. Frontend API Base Strategy

The frontend helper in `frontend/lib/api.ts` now defaults to same-origin `/api` in production and `http://localhost:8000` in development unless `NEXT_PUBLIC_API_BASE_URL` is set.

Recommended production behavior:

- `/api/upload-sql`
- `/api/generate-sql`
- `/api/query`
- `/api/query-plan`
- `/api/cfo-report`
- `/api/jobs/upload-sql`
- `/api/jobs/cfo-report`
- `/api/jobs/{job_id}`
- `/api/create-warehouse`

The frontend also sends auth state through `x-auth-token`, so same-origin deployment helps avoid unnecessary CORS complexity.

You can still override this by defining:

- `NEXT_PUBLIC_API_BASE_URL`

If omitted in production, same-origin `/api` is used automatically.

## 4. Configure Vercel Project

1. Import the Git repository into Vercel.
2. Set root directory to repository root.
3. Build/deploy using `vercel.json`.
4. Add required environment variables, especially any Convex frontend settings if you still use Convex.
5. Do not store real secrets in committed `.env.local` files.

## 5. Validate Deployment

After deploy:

- Open `/` and verify pages load.
- Test `GET /api/health`.
- Upload a schema and run the query/CFO/warehouse flows.

## Operational Notes

- Vercel serverless functions are stateless and have execution limits.
- SQLite temp DB usage will be fragile for persistent or multi-request workloads on serverless infrastructure.
- File-backed auth sessions on local disk will not be durable across cold starts or scale-out instances.
- File-backed background jobs on local disk may still be interrupted if the serverless instance is recycled.
- For production-grade analytics workloads, move to managed persistent storage and durable job infrastructure.

## Recommended Production Replacements

For a serious single-Vercel deployment, replace:

- In-memory auth sessions with JWT or durable session storage.
- In-memory jobs with a queue or durable workflow system.
- Temporary local SQLite databases with managed database storage or durable object storage plus a processing layer.

## Quick Checklist

- [x] Add `api/index.py`
- [x] Add `vercel.json`
- [ ] Ensure frontend API helper resolves to `/api/*` in production
- [ ] Provide required frontend environment variables
- [ ] Replace in-memory auth/session strategy for production use
- [ ] Replace in-memory background jobs for production use
- [ ] Replace temp local SQLite strategy for production use
- [ ] Deploy one Vercel project from repo root
- [ ] Verify `/api/health` and end-to-end flows
