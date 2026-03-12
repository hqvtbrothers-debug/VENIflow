
FROM node:20-bullseye-slim AS builder
WORKDIR /app

# install dependencies (use package.json only to allow missing lockfile)
COPY package.json ./
RUN npm install --no-audit --no-fund

# copy sources and build
COPY . .
RUN npm run build

FROM node:20-bullseye-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

# copy built artifacts and minimal production deps
COPY --from=builder /app/dist ./dist
COPY package.json ./
RUN npm install --production --no-audit --no-fund

EXPOSE 3000
CMD ["node", "dist/index.cjs"]
