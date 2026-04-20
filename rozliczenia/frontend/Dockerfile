# Stage 1: build Angular application
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files and install dependencies first (layer cache optimization)
COPY package.json package-lock.json ./
RUN npm ci

# Copy source and build
COPY . .
RUN npm run build

# Stage 2: serve with nginx (unprivileged — nie wymaga root, port 8080)
FROM nginxinc/nginx-unprivileged:stable-alpine

# Copy compiled Angular app (Angular 19 outputs to browser/ subdirectory)
COPY --from=builder /app/dist/rozliczenia-frontend/browser /usr/share/nginx/html

# Replace default nginx config with our custom one (proxy + SPA fallback)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
