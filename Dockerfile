# check=skip=SecretsUsedInArgOrEnv
# foodies-web: React + Vite static app, served by nginx.
# Vite inlines VITE_* variables at build time, so they are build args. The anon key is public by design
# (RLS protects the data), hence the build-check skip above.
#   docker build -t foodies-web \
#     --build-arg VITE_AGENT_URL=http://localhost:8080 \
#     --build-arg VITE_SUPABASE_URL=https://<ref>.supabase.co \
#     --build-arg VITE_SUPABASE_ANON_KEY=<anon key> .
#   docker run --rm -p 8081:8080 foodies-web

# ---- build
FROM node:22.21.1-alpine3.22 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_AGENT_URL
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_USE_MOCKS=false
RUN npm run build

# ---- serve: unprivileged nginx (listens on 8080), SPA fallback to index.html
FROM nginxinc/nginx-unprivileged:1.28.0-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
