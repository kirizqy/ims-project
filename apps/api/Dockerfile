FROM node:22-bookworm-slim AS base

ENV CI=true
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN corepack enable

FROM base AS deps

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json

RUN corepack pnpm install --frozen-lockfile

FROM deps AS build

COPY apps/api apps/api

RUN corepack pnpm --filter @inventory/api prisma:generate
RUN corepack pnpm --filter @inventory/api build

FROM base AS runner

ENV NODE_ENV=production
ENV PORT=4000

COPY --from=build /app /app

EXPOSE 4000

CMD ["corepack", "pnpm", "--filter", "@inventory/api", "start"]
