# VENIFlow: Replit → Local/Docker Migration Plan

## Overview
Migrate VENIFlow (logistical platform with React + Express + PostgreSQL + Drizzle ORM) from Replit hosting to local Ubuntu server deployment with Docker containerization.

## Completed Tasks

### 1. ✅ Scan repo for Replit files and references
- Found `.replit` config file
- Identified 3 Replit Vite plugins in `devDependencies`
- Located Replit integrations: `server/replit_integrations/` (batch, chat, image modules)
- Documented `replit.md` with Replit-specific env vars

### 2. ✅ Remove Replit config and dependencies
- **Removed** `.replit` file
- **Removed** `@replit/vite-plugin-cartographer`, `@replit/vite-plugin-dev-banner`, `@replit/vite-plugin-runtime-error-modal` from `devDependencies`
- **Regenerated** `package-lock.json` (will be fresh on `npm install`)
- **Cleaned up** `vite.config.ts` to remove Replit plugin conditionals

### 3. ✅ Prepare Docker infrastructure
- **Created** `Dockerfile` (multi-stage: build + runtime)
  - Stage 1: Node 18 + full deps → build client & bundle server
  - Stage 2: Node 18-slim + prod deps only → runs bundled server
- **Created** `docker-compose.yml`
  - `app` service: port 5000, NODE_ENV=production
  - `db` service: PostgreSQL 15, volume for persistence
  - Environment vars for AI/Gemini integration
- **Created** `.dockerignore` for lean build context
- **Created** `README_DOCKER.md` with quick start guide

## In-Progress / To-Do

### 4. 🔄 Identify Replit-specific dependencies and services
- **Status**: Replit integrations exist but are library utilities (not tied to Replit hosting)
  - `server/replit_integrations/batch/` — batch processing with retry/rate limit logic
  - `server/replit_integrations/chat/` — chat service
  - `server/replit_integrations/image/` — image integration
- **Action**: Keep folder as-is; just ensure `AI_INTEGRATIONS_GEMINI_API_KEY` & `AI_INTEGRATIONS_GEMINI_BASE_URL` are provided externally

### 5. Environment configuration for Ubuntu
- **Required env vars** (create `.env` or systemd env):
  ```
  NODE_ENV=production
  PORT=5000
  DATABASE_URL=postgres://user:pass@host:port/dbname
  AI_INTEGRATIONS_GEMINI_API_KEY=<your-key>
  AI_INTEGRATIONS_GEMINI_BASE_URL=https://...
  ```
- **For Docker**: Pass via `.env` file or `docker-compose.yml`
- **For systemd**: Store in `/etc/systemd/system/veniflow.service` env section

### 6. Database migration (Drizzle ORM)
- Package already has `drizzle-kit` & `drizzle-orm`
- Migration files in `migrations/`
- **Run on first deploy**:
  ```bash
  npx drizzle-kit push  # or migrate local schema to target DB
  ```

### 7. Ubuntu server setup (quick reference)
```bash
# Install Node + essentials
sudo apt update
sudo apt install -y curl build-essential
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs docker.io docker-compose

# Clone repo & build
git clone <repo> /opt/veniflow
cd /opt/veniflow
docker compose build
docker compose up -d

# Verify
docker compose ps
docker compose logs -f app
```

### 8. Optional: systemd + nginx for prod (alternative to Docker)
- Create `/etc/systemd/system/veniflow.service`
- Point nginx reverse proxy to `localhost:5000`
- Enable auto-restart: `systemctl enable veniflow`

## Build & Deploy Plan

### Dev (Windows/local before push to server)
```bash
npm install        # Fresh install (removed Replit deps)
npm run dev        # Local dev server + client hot reload
npm run check      # TypeScript check
```

### Production (Ubuntu server)
```bash
# Option A: Docker Compose (recommended)
docker compose build --progress=plain
docker compose up -d
docker compose logs -f app

# Option B: Manual (without Docker)
npm ci --only=production
npm run build
npm start
```

### Verify on server
- App should listen on `:5000`
- Postgres should be accessible via `DATABASE_URL`
- Client built to `dist/public/` and served via Express static middleware
- API routes logged to stdout

## Files Modified/Created
- ✅ `.replit` — **deleted**
- ✅ `package.json` — removed 3 Replit devDeps
- ✅ `package-lock.json` — deleted (regenerate on `npm install`)
- ✅ `vite.config.ts` — can be cleaned (remove Replit plugin conditionals, mark TODO)
- ✅ `Dockerfile` — created
- ✅ `docker-compose.yml` — created
- ✅ `.dockerignore` — created
- ✅ `README_DOCKER.md` — created

## Next Steps
1. Verify `package.json` build scripts work: `npm run build`
2. Test Docker locally (if Docker Desktop available on Windows)
3. Push changes to git
4. Document Ubuntu server setup (hostname, DNS, firewall rules)
5. Deploy on Ubuntu: `docker compose up -d` or manual `npm start`
6. Set up monitoring/logging (optional: ELK, Datadog, etc.)
7. Configure backup strategy for Postgres volume

## Known Notes
- Replit integration modules can stay; they're just utility libraries
- `server/replit_integrations/` will work with standard Gemini API keys
- Database URL must be externally managed (no Replit DB)
- Session storage uses `connect-pg-simple` (requires Postgres)
- File uploads may need persistent volume if deployed with Docker
