#!/bin/bash
# Git commit script for Replit → Docker/systemd migration

echo "=== VENIFlow: Replit Removal & Docker/systemd Setup ==="
echo ""
echo "Changes to be committed:"
echo "✓ Removed: .replit (Replit config)"
echo "✓ Removed: @replit/* devDependencies from package.json"
echo "✓ Removed: package-lock.json (will regenerate on npm install)"
echo "✓ Updated: vite.config.ts (removed Replit plugin logic)"
echo "✓ Added: Dockerfile (multi-stage build)"
echo "✓ Added: docker-compose.yml (app + postgres)"
echo "✓ Added: .dockerignore"
echo "✓ Added: README_DOCKER.md"
echo "✓ Added: veniflow.service (systemd unit)"
echo "✓ Added: README_SYSTEMD.md (full deployment guide)"
echo "✓ Updated: .env.example (with proper vars)"
echo "✓ Updated: .gitignore (added .env, logs, etc.)"
echo ""

# Stage changes
git add -A

# Show staged changes
echo "Staged changes:"
git diff --cached --name-status
echo ""

# Commit
read -p "Commit? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  git commit -m "feat: Migrate from Replit to Docker & systemd deployment

- Remove Replit-specific config (.replit) and devDependencies
- Add multi-stage Dockerfile for production builds
- Add docker-compose.yml for local/remote deployment (app + PostgreSQL)
- Add systemd service unit (veniflow.service) for traditional Ubuntu deployments
- Add comprehensive deployment guides (README_DOCKER.md, README_SYSTEMD.md)
- Clean up vite.config.ts (remove Replit plugin conditionals)
- Update .env.example with proper environment variables
- Enhance .gitignore for production safety

BREAKING CHANGE: App now requires external AI/Gemini API keys (no Replit AI integration)
Deployment: Use 'docker compose up' or systemd + nginx on Ubuntu"
  
  echo ""
  echo "✓ Commit successful"
  echo ""
  echo "Next steps:"
  echo "1. Push to remote: git push origin main"
  echo "2. On Ubuntu server:"
  echo "   - Option A (Docker): docker compose build && docker compose up -d"
  echo "   - Option B (systemd): Follow README_SYSTEMD.md steps"
else
  echo "Commit cancelled"
  git reset HEAD
fi
