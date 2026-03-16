# InsightOS Frontend

This frontend is a Next.js application for the InsightOS analytics experience. It provides:

- Sign-in flow for protected pages.
- SQL upload and schema preview.
- Natural-language query generation and execution.
- Background job polling for upload and CFO workflows.
- Warehouse design and reporting UI.

## Local Development

From the `frontend` directory:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

The sign-in screen is available at `http://localhost:3000/signin`.

## Required Environment

For local development, no frontend environment variable is strictly required.

Optional variables:

```env
NEXT_PUBLIC_CONVEX_URL=https://your-project.convex.cloud
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

- `NEXT_PUBLIC_CONVEX_URL` enables the Convex provider if you are using Convex.
- `NEXT_PUBLIC_API_BASE_URL` overrides the API base. In production, the frontend now defaults to same-origin `/api`.

## Quality Checks

Run lint:

```bash
npm run lint
```

Run Playwright smoke tests:

```bash
npx playwright install chromium
npm run e2e
```

## Notes

- API requests are built through `lib/api.ts`.
- Auth token and user session data are stored in browser localStorage.
- Upload and CFO pages support both direct execution and background job polling.

See the root project docs for full-stack setup and deployment guidance.
