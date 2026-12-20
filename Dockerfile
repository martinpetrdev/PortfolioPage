# Install dependencies
FROM node:26-alpine AS installer

WORKDIR /app
ENV CI=true

RUN npm i -g pnpm@latest-11

# Copy only the lockfile, workspace config and package.json
COPY package.json /app/
COPY pnpm-lock.yaml /app/
COPY pnpm-workspace.yaml /app/

RUN pnpm install --frozen-lockfile

# Build
FROM node:26-alpine AS builder

WORKDIR /app
ENV CI=true

RUN npm i -g pnpm@latest-11

# Copy node_modules and dependencies structure
COPY --from=installer /app ./
# Copy source files
COPY . /app/

RUN pnpm run build

# Production runner
FROM node:26-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

COPY --from=builder /app/.next/standalone /app/
COPY --from=builder /app/.next/static /app/.next/static
COPY --from=builder /app/public* /app/public

EXPOSE 3000

CMD ["node", "server.js"]