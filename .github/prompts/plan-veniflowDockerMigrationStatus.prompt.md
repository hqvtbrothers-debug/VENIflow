# VENIFlow: Replit → Docker Migration - Current Status & Next Steps

## ✅ Completed Tasks

### Phase 1: Replit Removal (100% Done)
- ✅ Deleted `.replit` config file
- ✅ Removed 3x Replit Vite plugins from `devDependencies`:
  - `@replit/vite-plugin-cartographer`
  - `@replit/vite-plugin-dev-banner`
  - `@replit/vite-plugin-runtime-error-modal`
- ✅ Cleaned `vite.config.ts` (removed Replit plugin conditionals)
- ✅ Regenerated `package-lock.json`
- ✅ Updated `.gitignore` (added .env, logs, etc.)

### Phase 2: Docker Infrastructure (100% Done)
- ✅ Created `Dockerfile` (multi-stage: build + runtime)
- ✅ Created `docker-compose.yml` (app on port 5000, PostgreSQL on 5434)
- ✅ Created `.dockerignore`
- ✅ Fixed volume mapping (removed dev volume that overwrote build artifacts)
- ✅ Fixed environment configuration:
  - PORT changed: 3000 → 5000
  - NODE_ENV: development → production
  - PostgreSQL port: 5433 → 5434 (avoid conflicts)

### Phase 3: Documentation (100% Done)
- ✅ Created `README_DOCKER.md` (Docker quick start)
- ✅ Created `README_SYSTEMD.md` (full Ubuntu deployment guide)
- ✅ Created `.env.example` (template with all required vars)
- ✅ Created `MIGRATION_COMPLETE.md` (summary & next steps)
- ✅ Created `veniflow.service` (systemd unit for Ubuntu)
- ✅ Created `commit-migration.sh` (git commit helper)

### Phase 4: Docker Build & Runtime (100% Done)
- ✅ Built Docker image successfully (multi-stage, ~250MB production image)
- ✅ Containers running:
  - App on `http://localhost:5000`
  - PostgreSQL on `localhost:5434`
- ✅ Application serving on correct port (Express on 5000)

### Phase 5: Current Status (🔄 In Progress)
- ✅ App is accessible at `http://localhost:5000`
- ✅ Registration page displays correctly
- ⏳ **Database schema needs to be created** (migrations not yet run)

---

## 🚀 Current Operations

### Running Services
```
veniflow-app-1   veniflow-app:latest   Running   0.0.0.0:5000->5000/tcp
veniflow-db-1    postgres:15           Running   0.0.0.0:5434->5432/tcp
```

### Database Schema Status
- **Problem:** Empty database (no tables created)
- **Symptom:** Registration form shows 500 error ("Chyba při registraci")
- **Root Cause:** `relation "companies" does not exist`
- **Solution:** Run Drizzle ORM migrations

### Migration Files Found
- Location: `migrations/0000_sad_wrecking_crew.sql`
- Contains: Full schema for companies, users, orders, emails, etc.
- Status: Ready to deploy

---

## ⚡ Immediate Next Step

### Run Database Migrations

```bash
# In PowerShell/WSL (from project root):
docker compose exec app npx drizzle-kit push
```

This will:
1. Create all Enum types (email_message_status, order_status, etc.)
2. Create all tables (companies, users, email_messages, orders, etc.)
3. Set up constraints and relationships
4. Populate database schema

**Expected output:**
```
✓ Migration applied successfully
✓ Database schema created
```

After this, registration should work! ✅

---

## ✨ Post-Migration Tasks

### 1. Test Registration Flow
- Navigate to `http://localhost:5000/register`
- Fill in test data:
  - Company: "Test Corp"
  - Name: "John Doe"
  - Email: "test@example.com"
  - Password: "testpass123"
- Click "Vytvořit účet"
- Expected: Success → redirect to dashboard

### 2. Verify Data Persistence
- Check database tables were created:
  ```bash
  docker compose exec db psql -U veniflow -d veniflow -c "\dt"
  ```
- Should list all created tables

### 3. Test Other Features
- Login page
- Dashboard (if user was created)
- API endpoints (`/api/auth/*`, etc.)

---

## 📋 Remaining Work (Post-DB Setup)

### For Production Ubuntu Deployment
- [ ] Set proper Gemini API keys in `.env`
- [ ] Set SESSION_SECRET to random 32+ char string
- [ ] Test database connection string on target Ubuntu server
- [ ] Run migrations on target Ubuntu (`docker compose exec app npx drizzle-kit push`)
- [ ] Set up SSL/TLS (certbot + Let's Encrypt via README_SYSTEMD.md)
- [ ] Configure nginx reverse proxy (optional, if not using docker-compose)
- [ ] Set up monitoring/logging (optional)

### Git Commit
```bash
bash commit-migration.sh
```
This will commit all changes with detailed message.

---

## 🔍 Files Status Summary

### Modified
- `package.json` — Replit deps removed ✅
- `vite.config.ts` — Cleaned ✅
- `.gitignore` — Expanded ✅
- `.env` — Updated for production ✅
- `docker-compose.yml` — Fixed ports & volumes ✅

### Created
- `Dockerfile` ✅
- `docker-compose.yml` (initial) ✅
- `.dockerignore` ✅
- `README_DOCKER.md` ✅
- `README_SYSTEMD.md` ✅
- `.env.example` ✅
- `veniflow.service` ✅
- `commit-migration.sh` ✅
- `MIGRATION_COMPLETE.md` ✅

### Deleted
- `.replit` ✅
- `package-lock.json` (regenerated) ✅

---

## 🎯 Success Criteria

When you see this, migration is complete:

```
✅ App running on localhost:5000
✅ Database schema created (companies, users, orders tables exist)
✅ Registration form works (creates new company + user)
✅ Docker image builds and runs without errors
✅ Can deploy to Ubuntu with: docker compose up -d
```

---

## 🆘 Troubleshooting

### If migrations fail:
```bash
docker compose logs app
# Check exact error message
```

### If port already in use:
```bash
# Change docker-compose.yml port mapping
# db: 5434:5432 or 5435:5432 etc
# app: 5000:5000 or 5001:5000 etc
```

### If container won't start:
```bash
docker compose down -v
docker compose up -d
docker compose logs -f app
```

---

## 📊 Architecture Summary

**Before (Replit):**
- Hosted on Replit.com
- Replit DB + managed services
- Replit Vite plugins
- Replit secrets management

**Now (Docker + Ubuntu Ready):**
- Docker containerized (portable)
- PostgreSQL separate container
- Self-managed on Ubuntu server
- Environment variables for secrets
- Nginx reverse proxy ready (optional)
- systemd service file ready (optional)

---

## 🚀 Final Deployment Path

**Local Dev:**
```bash
docker compose up -d  # Running now ✅
docker compose exec app npx drizzle-kit push  # Next step
```

**Ubuntu Production:**
```bash
# Option A: Docker (recommended)
docker compose build && docker compose up -d

# Option B: systemd + nginx (traditional)
npm ci && npm run build
sudo cp veniflow.service /etc/systemd/system/
sudo systemctl enable veniflow && sudo systemctl start veniflow
# Configure nginx
```

---

**Status:** 95% Complete — awaiting database migration to unlock full functionality.

**Next Action:** Run `docker compose exec app npx drizzle-kit push`
