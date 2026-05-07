# PrepPilot Backend

This backend is built with Node.js only, so it does not need a separate backend dependency install.

## Run With Frontend

From the project root:

```powershell
npm.cmd run dev:all
```

The frontend will run with Vite and the backend will run on an available API port.

## Run Backend Only

```powershell
npm.cmd run dev:backend
```

Default API URL:

```text
http://localhost:5000
```

## Main Files

- `server.js`: backend entry point
- `src/app.js`: HTTP app setup
- `src/routes/api.js`: API endpoints
- `src/storage/db.js`: JSON database helpers
- `src/services/prepPlan.js`: prep plan generation
- `src/services/interview.js`: mock interview scoring
- `src/services/resumeBuilder.js`: generated resume-builder output
- `src/services/catalog.js`: job roles and top-company question banks
- `src/services/systemCheck.js`: backend readiness checks
- `src/utils/auth.js`: password hashing and auth tokens
- `src/http/body.js`: JSON and multipart parsing
- `src/static/serveStatic.js`: production frontend static serving

Runtime data is stored in `backend/data`, which is ignored by git and excluded from the downloadable zip.

## Feature Endpoints

- `GET /api/resume/builder`
- `GET /api/jobs/roles`
- `GET /api/questions/top-companies`
- `POST /api/interview/start`
- `POST /api/interview/:id/answer`
- `POST /api/interview/:id/end`
- `GET /api/interview/:id/report`
- `GET /api/interview/reports`
- `GET /api/system/check`
