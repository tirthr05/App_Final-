# Aurora Knowledge Bot — Frontend

React + Vite + MUI frontend for the internal RAG knowledge bot.

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment (local dev)
```bash
cp .env.example .env
```
For local dev, leave `VITE_API_BASE_URL` empty — Vite proxies all API calls to `http://127.0.0.1:8000` automatically.

### 3. Start the backend first
Make sure your FastAPI backend is running on port 8000.

### 4. Run the frontend
```bash
npm run dev
```
Visit http://localhost:5173

---

## No secret keys required in the frontend

The frontend does **not** need a `SECRET_KEY`. That is a backend-only concern.

The only environment variable is `VITE_API_BASE_URL` which is just the URL of your backend — leave it empty for local dev.

---

## Project Structure

```
src/
├── api/
│   └── client.js          ← Axios instance + auth interceptors
├── auth/
│   └── auth.js            ← Token storage + JWT role decoding
├── theme/
│   └── theme.js           ← MUI Aurora theme (dark/light)
├── components/
│   ├── AuroraShell.jsx    ← App layout shell (navbar + background)
│   ├── ProtectedRoute.jsx ← Auth + admin route guard
│   ├── DocList.jsx        ← Document list sidebar
│   ├── UploadDialog.jsx   ← File upload modal
│   ├── ChatPanel.jsx      ← Chat messages + input
│   └── SourcesDrawer.jsx  ← Sources side drawer
├── pages/
│   ├── Login.jsx          ← Login page
│   ├── Workspace.jsx      ← Main workspace
│   └── Admin.jsx          ← Admin dashboard
├── App.jsx
├── main.jsx
└── index.css
```

---

## Production Build

```bash
npm run build
```

Set `VITE_API_BASE_URL=https://your-backend.com` in `.env` before building for production.
