# Use Node 20 as base
FROM node:20-slim AS base

# Install pnpm
RUN npm install -g pnpm

# Set working directory
WORKDIR /app

# Stage 1: Install dependencies
FROM base AS deps

# Copy configuration files
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./

# Copy package.json files for workspaces to leverage Docker cache
COPY artifacts/api-server/package.json ./artifacts/api-server/
COPY lib/api-zod/package.json ./lib/api-zod/
COPY lib/api-spec/package.json ./lib/api-spec/
COPY lib/db/package.json ./lib/db/
COPY scripts/package.json ./scripts/

# Install dependencies (frozen-lockfile ensures exact versions)
RUN pnpm install --frozen-lockfile

# Stage 2: Build the application
FROM base AS builder
WORKDIR /app

# Copy all files from root
COPY . .

# Copy node_modules from deps stage
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/artifacts/api-server/node_modules ./artifacts/api-server/node_modules
COPY --from=deps /app/lib/api-zod/node_modules ./lib/api-zod/node_modules
COPY --from=deps /app/lib/api-spec/node_modules ./lib/api-spec/node_modules
COPY --from=deps /app/lib/db/node_modules ./lib/db/node_modules

# Build dependencies first (if needed, e.g., api-zod)
RUN pnpm --filter @workspace/api-zod run build || true

# Build api-server
RUN pnpm --filter @workspace/api-server run build

# Stage 3: Production runner
FROM node:20-slim AS runner
WORKDIR /app

# Set environment variables
ENV NODE_ENV=production
ENV PORT=8080

# Copy built artifacts
COPY --from=builder /app/artifacts/api-server/dist ./artifacts/api-server/dist
COPY --from=builder /app/artifacts/api-server/package.json ./artifacts/api-server/
COPY --from=builder /app/artifacts/api-server/eng.traineddata ./artifacts/api-server/

# Copy node_modules (required for tesseract.js since it's externalized)
# We use a trick to only copy production dependencies to keep the image small
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/artifacts/api-server/node_modules ./artifacts/api-server/node_modules

# Expose port
EXPOSE 8080

# Start command
WORKDIR /app/artifacts/api-server
CMD ["node", "--enable-source-maps", "dist/index.mjs"]
