# Wazn Monorepo

Welcome to the Wazn monorepo. This project is structured using `pnpm` workspaces and `Turborepo` to manage the frontend, backend, and shared code.

## 🏗️ Architecture

```text
GitHub
   │
   └── wazn monorepo
          │
          ├── apps/frontend (Vite + React)
          │       ↓
          │     Vercel
          │
          ├── apps/backend (Fastify + Node)
          │       ↓
          │     Render
          │
          └── packages/* (ui, shared, etc.)
                  ↓
             Shared Code
```

- **Frontend**: The user-facing application built with React and Vite. Independent deployment to Vercel.
- **Backend**: The API server built with Fastify. Independent deployment to Render.
- **Packages**: Shared code, UI components, types, and configurations reused across applications.

## 🚀 Local Setup

### Prerequisites
- Node.js (v20+)
- `pnpm` (v9+)
- Docker (for local database)

### Installation
1. Install Wazn workspace dependencies from the root directory:
   ```bash
   pnpm install
   ```
2. Set up environment variables:
   - **Wazn Backend**: Copy `apps/backend/.env.example` to `apps/backend/.env`.
   - **Wazn Frontend**: Copy `apps/frontend/.env.example` to `apps/frontend/.env.local`.

### Local Development Workflow

**Terminal 1 — Frontend:**
```bash
pnpm dev:frontend
```
Starts Wazn frontend at `http://localhost:5173`.

**Terminal 2 — Backend Services & Databases:**
```bash
docker compose up -d
```
Starts all backend containers with hot-reloading and isolated databases:
- `api` (`wazn-api`) — Wazn Fastify API on `http://localhost:4000`
- `db` (`wazn-db`) — Wazn PostgreSQL on `localhost:5434`
- `redis` (`wazn-redis`) — Wazn Redis on `localhost:6380`

### Stopping Everything
- **Frontend**: Press `Ctrl+C` in Terminal 1.
- **Backend Services**:
  ```bash
  docker compose down
  ```

### Troubleshooting
- **Docker container dependency or lockfile mismatch**: Rebuild containers with `docker compose up -d --build`.
- **View backend logs**: `docker compose logs -f api`.

Targeted execution:
- **Wazn Frontend Only**: `pnpm dev:frontend`
- **Wazn Backend Only**: `pnpm dev:backend`
- **Full Turbo Dev**: `pnpm dev:all`

### Building and Testing
- **Build Everything**: `pnpm build`
- **Typecheck**: `pnpm typecheck`
- **Test**: `pnpm test`
- **Lint**: `pnpm lint`

## 🌍 Deployment

### 1. Frontend (Vercel)
The frontend is designed to be deployed to Vercel with zero-configuration.
- **Framework Preset**: Vite
- **Root Directory**: `apps/frontend`
- **Build Command**: `pnpm turbo run build --filter wazn-frontend` (Vercel automatically detects Turbo)
- **Environment Variables**: Make sure to set `VITE_API_URL` to your production backend URL (e.g., `https://api.wazn.app/api/v1`).

### 2. Backend (Render)
The backend is configured via `render.yaml`.
- Connect your GitHub repository to Render and it will automatically detect the Blueprint (`render.yaml`).
- Make sure to populate all environment variables inside Render dashboard:
  - `DATABASE_URL`
  - `JWT_SECRET`
  - `COOKIE_SECRET`
  - `ALLOWED_ORIGIN` (Your Vercel URL)
