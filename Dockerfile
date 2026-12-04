# syntax=docker/dockerfile:1

# Runs `next start` rather than Next's `output: "standalone"` server: with
# standalone, next-intl's /cat -> /ca rewrite is re-run as an external request
# when the Host is a real domain, and /cat ends up redirected to /en/ca.

# Node 25+ no longer bundles corepack, so pnpm is installed with npm, pinned to
# the "packageManager" version in package.json.
FROM node:26-alpine AS base
RUN npm install -g pnpm@12.18.0
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

FROM base AS build
RUN pnpm install --frozen-lockfile
COPY . .
# NEXT_PUBLIC_* values are inlined into the browser bundle at build time,
# so the API URL must be passed as a build argument, not at runtime.
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

FROM base AS prod-deps
# --ignore-scripts skips "prepare" (husky), which is a dev-only tool.
RUN pnpm install --frozen-lockfile --prod --ignore-scripts

# Read at runtime, not at build (set them on the container):
#   API_URL          the API as this server reaches it (the sources page), e.g. http://api:4000 inside compose;
#                    without it, NEXT_PUBLIC_API_URL.
#   BOT_SIGNING_KEY  IndudexBot's private key (indudex-scrapper's), signing /.well-known/http-message-signatures-directory;
#                    without it, that address answers 404.
FROM node:26-alpine AS run
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/package.json /app/next.config.ts ./
COPY --from=build --chown=node:node /app/.next ./.next
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node_modules/.bin/next", "start", "-H", "0.0.0.0", "-p", "3000"]
