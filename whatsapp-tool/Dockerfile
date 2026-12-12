# WhatsApp tool: ONE image that serves the API and the dashboard on one port.
# Build context is this folder (whatsapp-tool/). Works on any Docker host
# (Render, Railway, Fly.io, a VPS). Listens on $PORT (default 4000).
#
#   docker build -t whatsapp-tool .
#   docker run -p 4000:4000 -e JWT_SECRET=... -e OWNER_EMAIL=... -e OWNER_PASSWORD=... \
#              -e DATABASE_URL=postgres://... whatsapp-tool

FROM node:22-alpine AS build
WORKDIR /repo

# Dependencies first so they stay cached until a manifest changes.
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/package.json
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm ci

# Build shared types, the API and the dashboard, then drop dev dependencies.
COPY packages packages
COPY apps apps
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
ENV NODE_ENV=production \
    PORT=4000
WORKDIR /repo

COPY --from=build /repo/package.json ./package.json
COPY --from=build /repo/node_modules ./node_modules
COPY --from=build /repo/packages/shared/package.json packages/shared/package.json
COPY --from=build /repo/packages/shared/dist packages/shared/dist
COPY --from=build /repo/apps/api/package.json apps/api/package.json
COPY --from=build /repo/apps/api/dist apps/api/dist
COPY --from=build /repo/apps/api/migrations apps/api/migrations
COPY --from=build /repo/apps/web/dist apps/web/dist

WORKDIR /repo/apps/api
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/index.js"]
