# Una imagen para todo: "dev" la usa compose.yaml; la etapa final es producción.
FROM node:24.24.0-bookworm-slim AS base
WORKDIR /app
RUN chown node:node /app

# Desarrollo: el código llega montado; node_modules vive en un volumen propio (Linux, no el de Windows)
FROM base AS dev
USER node
RUN mkdir -p node_modules
EXPOSE 5173
CMD ["sh", "-c", "npm ci --no-fund && npm run dev -- --host 0.0.0.0"]

FROM base AS build
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev

FROM base AS prod
ENV NODE_ENV=production PORT=3000 DATABASE_PATH=/data/ortiiz.db
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/build ./build
RUN mkdir /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 3000
CMD ["node", "build"]
