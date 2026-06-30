# Step 1: Use official Node.js Alpine image for minimal footprint
FROM node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Install build dependencies for native modules (better-sqlite3)
RUN apk add --no-base --virtual .build-deps python3 make g++

# Copy package descriptors
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy full source code
COPY . .

# Build Vite frontend static production bundle into dist/
RUN npm run build

# Step 2: Production Container
FROM node:20-alpine AS runner

WORKDIR /app

# Set production environment
ENV NODE_ENV=production
ENV PORT=8080

# Copy node_modules, dist, and source files from builder stage
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server
COPY --from=builder /app/uploads ./uploads

# Expose Cloud Run standard port 8080
EXPOSE 8080

# Start production server
CMD ["node", "server/index.js"]
