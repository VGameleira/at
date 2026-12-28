# syntax=docker/dockerfile:1

# The full image has the toolchain needed when better-sqlite3 has no prebuilt
# binary for the platform.
FROM node:24-bookworm AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && cd build && npm ci --omit=dev

FROM node:24-bookworm-slim
ENV NODE_ENV=production \
    TZ=UTC \
    HOST=0.0.0.0 \
    PORT=3333 \
    LOG_LEVEL=info \
    SESSION_DRIVER=cookie \
    DB_DATABASE=/data/db.sqlite3
WORKDIR /app
COPY --from=build --chown=node:node /app/build ./
RUN mkdir /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 3333
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/health`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["sh", "-c", "node ace migration:run --force && exec node bin/server.js"]
