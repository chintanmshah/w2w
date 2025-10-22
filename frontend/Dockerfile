### Frontend Dockerfile - build with node and serve with nginx
# Stage 1: build with node
FROM --platform=$BUILDPLATFORM node:20-bullseye-slim AS build
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY . ./
RUN npm run build

# Stage 2: serve with nginx
FROM --platform=$TARGETPLATFORM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html

# Remove default conf and add a simple config that serves index.html for SPA
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
