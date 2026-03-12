## Docker / docker-compose

Quick steps to build and run the app + postgres locally using Docker Compose.

1) Create an `.env` file with any external secrets (optional):

```
AI_INTEGRATIONS_GEMINI_API_KEY=YOUR_KEY
AI_INTEGRATIONS_GEMINI_BASE_URL=https://api.example.com
```

2) Build and run:

```bash
docker compose build --progress=plain
docker compose up -d
```

3) Check logs:

```bash
docker compose logs -f app
```

4) Run DB migrations (locally):

```bash
docker compose exec app npx drizzle-kit push
```

Notes:
- The `Dockerfile` runs `npm run build` which builds the client and bundles the server to `dist`.
- The `docker-compose.yml` exposes port `5000`.
- If you prefer to run behind `nginx`, build the image and deploy behind your reverse proxy.
