# PrepPilot

PrepPilot is a React + Vite frontend with a local Node.js backend for resume-based prep planning, resume builder output, job-role question banks, and a live mock interview simulation.

## Features

- Signup, login, and authenticated dashboard.
- Resume/profile upload.
- Prep plan generation.
- Resume builder output.
- Job-role and top-company question banks.
- Backend-powered mock interview sessions.
- Live mock interview simulation with camera and microphone.
- Interviewer question audio.
- Voice conversation mode: interviewer speaks, then listens for the candidate answer.
- Auto answer: records a spoken answer and submits it automatically when browser speech recognition is supported.
- Responsive mock interview UI for desktop, tablet, and mobile.

## Requirements

- Node.js 20 or newer.
- npm.
- A browser with camera/microphone permission enabled.

Voice answer features depend on browser support for `SpeechRecognition` or `webkitSpeechRecognition`. Chrome and Edge usually support this better than Firefox.

## Run In VS Code

1. Open VS Code.
2. Open this folder:

   ```text
   C:\Users\uttam\OneDrive\Desktop\prep-ai-frontend
   ```

3. Open the VS Code terminal:

   ```text
   Terminal > New Terminal
   ```

4. Install dependencies if needed:

   ```powershell
   npm.cmd install
   ```

5. Start frontend and backend together:

   ```powershell
   npm.cmd run dev:all
   ```

6. Open the frontend URL shown by Vite, usually:

   ```text
   http://localhost:5173
   ```

The `dev:all` script starts the backend on an available API port and passes that API URL to Vite.

## Run Backend Only

```powershell
npm.cmd run dev:backend
```

Default backend URL:

```text
http://localhost:5000
```

If another process is already using `5000`, use `dev:all`; it automatically chooses an open backend port.

## Run Production Build With Backend

Build the frontend:

```powershell
npm.cmd run build
```

Start the backend/static server:

```powershell
npm.cmd start
```

Open:

```text
http://localhost:5000
```

In the current local session, the app may already be running at:

```text
http://localhost:5001
```

## Mock Interview Flow

1. Sign up or log in.
2. Upload a resume/profile.
3. Go to the `Mock interview` card.
4. Click `Start`.
5. Allow camera and microphone permissions.
6. Keep `Voice conversation` enabled for automatic interviewer/candidate audio.
7. Use `Auto answer` to record and submit a spoken answer manually.
8. Click `End` to generate the interview report.

## Useful Commands

```powershell
npm.cmd run dev
npm.cmd run dev:backend
npm.cmd run dev:all
npm.cmd run build
npm.cmd run lint
npm.cmd run test:api
```

Use `npm.cmd` in PowerShell because some Windows systems block `npm.ps1` through execution policy.

## Important Files

- `src/pages/Dashboard.jsx`: dashboard, live mock interview, camera/mic/audio/voice flow.
- `src/lib/api.js`: frontend API client.
- `backend/server.js`: backend entry point.
- `backend/src/routes/api.js`: API routes.
- `backend/src/services/interview.js`: interview question bank and scoring.
- `scripts/dev.js`: starts frontend and backend together.
- `scripts/smoke-api.js`: backend smoke test.

