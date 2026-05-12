FROM node:22-bookworm-slim

ENV CI=true

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json

RUN corepack pnpm install --frozen-lockfile

COPY apps/api apps/api

RUN corepack pnpm --filter @inventory/api prisma:generate
RUN corepack pnpm --filter @inventory/api build

EXPOSE 4000

CMD ["sh", "-c", "corepack pnpm --filter @inventory/api exec prisma migrate deploy && corepack pnpm --filter @inventory/api prisma:seed && corepack pnpm --filter @inventory/api start"]
