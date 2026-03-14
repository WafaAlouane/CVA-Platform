# Build stage
# Set BUILD_BASE_HREF=/cva/ to serve app at http://host/cva (e.g. server deployment)
ARG BUILD_BASE_HREF=/
FROM node:18-alpine AS builder
WORKDIR /app
ARG BUILD_BASE_HREF=/

COPY package.json package-lock.json* .npmrc ./
RUN npm ci

COPY . .
# Build for root (/) or subpath (/cva/) depending on BUILD_BASE_HREF
RUN if [ "$BUILD_BASE_HREF" = "/cva/" ]; then \
      npm run build -- --configuration production --base-href /cva/ ; \
    else \
      npm run build:prod ; \
    fi
# Flatten dist if Angular put output in dist/<project-name>/ (e.g. dist/ngx-admin-demo/)
RUN if [ -d /app/dist/ngx-admin-demo ]; then mv /app/dist/ngx-admin-demo/* /app/dist/ && rmdir /app/dist/ngx-admin-demo; fi

# Runtime stage
FROM nginx:alpine
ARG BUILD_BASE_HREF=/
RUN rm -f /etc/nginx/conf.d/default.conf
# Place files at root or under /cva/ for subpath deployment
COPY --from=builder /app/dist /usr/share/nginx/html${BUILD_BASE_HREF}
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY nginx.cva.conf /etc/nginx/conf.d/cva.conf
RUN if [ "$BUILD_BASE_HREF" = "/cva/" ]; then cp /etc/nginx/conf.d/cva.conf /etc/nginx/conf.d/default.conf; fi
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
