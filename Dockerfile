FROM node:24-alpine AS base

RUN apk add --no-cache libc6-compat

FROM base AS deps

WORKDIR /pinegenapp

COPY package.json package-lock.json* .npmrc* ./


RUN \
  if [ -f package-lock.json ]; then npm ci --fetch-retries=5 --fetch-retry-mintimeout=20000 --fetch-retry-maxtimeout=120000 --no-audit --prefer-offline; \
  else echo "package-lock.json not found." && exit 1; \
  fi

FROM base AS builder
WORKDIR /pinegenapp

COPY --from=deps /pinegenapp/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

ARG APP_VERSION
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_STRAPI_URL
ARG NEXT_PUBLIC_BACKEND_URL
ARG NEXT_PUBLIC_MAIN_DOMAIN
ARG NEXT_PUBLIC_SUPPORT_CHAT_URL
ARG NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ARG NEXT_PUBLIC_GOOGLE_CALENDAR_BOOKING_URL

ENV APP_VERSION=${APP_VERSION}
ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}
ENV NEXT_PUBLIC_STRAPI_URL=${NEXT_PUBLIC_STRAPI_URL}
ENV NEXT_PUBLIC_BACKEND_URL=${NEXT_PUBLIC_BACKEND_URL}
ENV NEXT_PUBLIC_MAIN_DOMAIN=${NEXT_PUBLIC_MAIN_DOMAIN}
ENV NEXT_PUBLIC_SUPPORT_CHAT_URL=${NEXT_PUBLIC_SUPPORT_CHAT_URL}
ENV NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=${NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY}
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=${NEXT_PUBLIC_GOOGLE_CLIENT_ID}
ENV NEXT_PUBLIC_GOOGLE_CALENDAR_BOOKING_URL=${NEXT_PUBLIC_GOOGLE_CALENDAR_BOOKING_URL}
ENV NODE_ENV=production
ENV CI=true

# Build the application
RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /pinegenapp

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

ARG APP_VERSION
ENV APP_VERSION=${APP_VERSION}

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 --ingroup nodejs nextjs

# Copy the content with proper non-root ownership
COPY --from=builder --chown=nextjs:nodejs /pinegenapp/public ./public
COPY --from=builder --chown=nextjs:nodejs /pinegenapp/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /pinegenapp/.next/static ./.next/static

# Create secrets directory with proper non-root permissions for runtime secret mounts
RUN mkdir -p /pinegenapp/secrets && chown -R nextjs:nodejs /pinegenapp/secrets

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
