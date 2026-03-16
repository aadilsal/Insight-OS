# Testing And CI

This guide covers local validation and the CI pipeline currently configured for InsightOS.

## Local Backend Tests

From the repository root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install -r requirements-dev.txt
python -m pytest -q
```

Current backend tests cover:

- Health check endpoint.
- SQL preview flow.
- Upload, query, and query-plan flow.
- Strict cross-user tenancy rejection.

## Local Frontend Lint

From the repository root:

```powershell
cd frontend
npm install
npm run lint
```

Lint currently reports only non-blocking warnings from generated Convex files.

## Local Frontend Production Build

From the repository root:

```powershell
cd frontend
npm install
npm run build
```

This validates the production bundle and should pass before deployment.

## Local Playwright E2E

From the repository root:

```powershell
cd frontend
npm install
npx playwright install chromium
npm run e2e
```

Notes:

- The first Playwright run requires browser binaries to be installed locally.
- The configured smoke test validates the sign-in flow using a mocked `/auth/sign-in` response.
- Playwright automatically starts the Next.js app on `http://127.0.0.1:3000` using the local web server setting in `playwright.config.ts`.

## CI Pipeline

GitHub Actions currently runs four jobs:

- `backend-tests`: installs Python dependencies and runs `pytest -q`.
- `frontend-lint`: installs frontend dependencies and runs `npm run lint`.
- `frontend-build`: installs frontend dependencies and runs `npm run build`.
- `frontend-e2e`: installs frontend dependencies, installs Playwright Chromium, and runs `npm run e2e`.

The workflow file is located at `.github/workflows/ci.yml`.

## Recommended Validation Before Deploying

Run these checks locally before pushing:

```powershell
cd backend
python -m pytest -q

cd ..\frontend
npm run lint
npm run build
npm run e2e
```

If `npm run e2e` fails due to missing browser binaries, rerun:

```powershell
npx playwright install chromium
```