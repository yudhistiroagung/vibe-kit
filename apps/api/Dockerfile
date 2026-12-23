FROM oven/bun:1.3-slim AS pruner
WORKDIR /app
COPY . .
RUN bunx turbo prune @vibe-kit/api --docker

FROM oven/bun:1.3-slim AS installer
WORKDIR /app
COPY --from=pruner /app/out/json/ .
RUN --mount=type=cache,id=bun,target=/root/.bun/install/cache \
  bun install --frozen-lockfile --ignore-scripts

FROM installer AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=pruner /app/out/full/ .
COPY --from=pruner /app/tsconfig.base.json ./tsconfig.base.json

EXPOSE 3000
CMD ["bun", "run", "apps/api/src/index.ts"]
