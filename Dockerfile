# Use the locked application dependencies; run as the image's unprivileged user.
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG SITE_URL=http://localhost:3000
ARG SITE_INDEXABLE=false
ENV SITE_URL=$SITE_URL SITE_INDEXABLE=$SITE_INDEXABLE NEXT_TELEMETRY_DISABLED=1
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ARG SITE_URL=http://localhost:3000
ARG SITE_INDEXABLE=false
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 SITE_URL=$SITE_URL SITE_INDEXABLE=$SITE_INDEXABLE DATA_DIR=/app/data BACKUP_DIR=/app/backups
COPY --from=build --chown=node:node /app /app
RUN mkdir -p /app/data /app/backups && chown node:node /app/data /app/backups && chmod 700 /app/data /app/backups
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:3000/vi').then(r=>{if(!r.ok)process.exitCode=1}).catch(()=>{process.exitCode=1})"
CMD ["node","node_modules/next/dist/bin/next","start","--hostname","0.0.0.0"]
