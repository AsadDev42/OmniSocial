# syntax=docker/dockerfile:1
# PZ-102: Lean 1-Command Self-Hosted OmniSocial Container ($0/mo, SQLite WAL)

FROM node:22-alpine AS deps
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json* ./
RUN npm ci --omit=dev

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    DATABASE_PATH=/data/omnisocial.sqlite \
    MEDIA_STORAGE_DIR=/data/media \
    OMNI_SCHEDULER_MODE=active

RUN mkdir -p /data && chown -R node:node /data

COPY --from=deps /app/backend/node_modules ./backend/node_modules
COPY backend/package.json backend/package-lock.json backend/cli.js backend/mcp-server.js ./backend/
COPY backend/src ./backend/src
COPY backend/vendor ./backend/vendor
COPY backend/scripts ./backend/scripts
COPY packages ./packages
COPY *.html *.webmanifest *.js *.css *.png favicon.ico favicon.svg robots.txt sitemap.xml llms.txt llms-full.txt ./
COPY website ./website
COPY brand ./brand
COPY vendor ./vendor

RUN chown -R node:node /app

# Starts as root only to hand /data to the node user, then drops root (start-container.js).

EXPOSE 3000
# Mount a disk at /data. No VOLUME line here: Railway refuses to build with one.

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "backend/src/start-container.js"]
