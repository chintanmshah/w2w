### Backend Dockerfile - multi-stage build for Node + TypeScript
# Stage 1: build
FROM --platform=$BUILDPLATFORM node:20-bullseye-slim AS build
WORKDIR /app

# Install dependencies
COPY package.json package-lock.json* ./
RUN npm install --production=false

# Copy source and compile
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# Stage 2: runtime
FROM --platform=$TARGETPLATFORM node:20-bullseye-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production

# Copy only production deps and dist
COPY package.json package-lock.json* ./
RUN npm install --production=true
COPY --from=build /app/dist ./dist

EXPOSE 3001
CMD ["node", "dist/index.js"]
