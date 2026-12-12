<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/logo-header.png">
    <img src="public/logo-secondary.png" alt="PineGen AI" width="360">
  </picture>
</p>

<h3 align="center">AI-powered Pine Script generation for TradingView</h3>

<p align="center">
  Describe a trading strategy in plain language and PineGen AI turns it into ready-to-use Pine Script.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5">
  <img src="https://img.shields.io/badge/Node.js-24%20LTS-339933?logo=nodedotjs&logoColor=white" alt="Node.js 24 LTS">
  <img src="https://img.shields.io/badge/license-Proprietary%20%2B%20MIT%20action-lightgrey" alt="License: proprietary; the GitHub Action is MIT">
</p>

<p align="center">
  <a href="https://www.pinegen.ai">Website</a> ·
  <a href="https://pinegen-platform.vercel.app">Live on Vercel</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#documentation">Documentation</a>
</p>

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Variables](#environment-variables)
  - [Runtime Client Configuration](#runtime-client-configuration)
  - [Running Locally](#running-locally)
- [Available Scripts](#available-scripts)
- [Testing](#testing)
- [Building for Production](#building-for-production)
- [Docker](#docker)
- [Internationalization and Regional Sites](#internationalization-and-regional-sites)
- [Structured Data (Schema Platform)](#structured-data-schema-platform)
- [CI/CD and Deployment](#cicd-and-deployment)
- [GitHub Action: PineGen Vercel Deploy](#github-action-pinegen-vercel-deploy)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)

---

## Overview

PineGen AI is a web platform that helps traders, from first-time users to professional quantitative developers, generate, debug, refine and optimize **Pine Script** code for **TradingView** through natural-language conversation.

This repository contains the PineGen AI web platform:

- the public marketing website, including regional sites with local-currency pricing;
- the authenticated AI workspace, served at `/app`;
- the API layer for authentication, billing, referrals, support and content;
- the content management (CMS) editor, a separate Next.js application;
- the Cloudflare Worker that routes visitors to their regional site at the edge.

> [!NOTE]
> AI code generation, backtest optimization and plan pricing are provided by the **PineGen backend API**. It is a separate service and is not part of this repository. The web platform connects to it through the `BACKEND_URL` runtime setting.

## Key Features

| Area | Capabilities |
| --- | --- |
| **AI workspace** | Chat-based Pine Script generation with real-time streaming, conversation threads, a strategy prompt builder, voice input and a syntax-highlighted code editor |
| **Strategy optimizer** | Backtest optimization workspace that extracts strategy parameters, backtests candidate variants and reports the best result, with live progress |
| **Accounts** | Email and password or Google sign-in, email verification, one-time passcodes and guided onboarding |
| **Billing** | Subscription plans through Stripe or Paddle, extra-credit purchases, a self-service billing portal and webhook-driven account updates |
| **Growth programs** | Referral, affiliate and partner programs with credit rewards |
| **Support** | Real-time support chat, knowledge-base answers, help center, user manual and FAQ |
| **Content management** | CMS editor for page content and SEO metadata, blog and resources from a headless CMS, managed redirects for moved or renamed pages |
| **Global reach** | 15 regional sites with local-currency pricing, edge geo-routing and translated interface text |
| **Search visibility** | Server-rendered JSON-LD structured data, XML sitemaps, canonical URLs and `hreflang` alternates |
| **Operations** | Health and status endpoints, a public status page, Prometheus metrics and structured logging |

## Architecture

```mermaid
flowchart LR
    U([Visitors and users]) --> CF[Cloudflare edge<br/>geo-router worker]
    CF --> WEB[Next.js web platform<br/>marketing site · /app workspace · API routes]
    ED([Content editors]) --> CMS[CMS editor<br/>apps/cms]

    WEB --> BE[PineGen backend API<br/>AI generation · optimizer · pricing]
    WEB --> MDB[(MongoDB<br/>users · threads · usage · referrals)]
    WEB --> SB[(Supabase<br/>CMS content · support knowledge base)]
    WEB --> HC[Headless CMS<br/>blog and resources]
    WEB --> PAY[Stripe and Paddle<br/>payments and webhooks]
    WEB --> MAIL[Email delivery<br/>Resend]
    CMS --> SB
    U <-.-> WS[Socket.IO server<br/>support chat]
    WS --> MDB
```

| Component | Location | Responsibility |
| --- | --- | --- |
| Web platform | `app/`, `lib/`, `proxy.ts` | Next.js App Router application: marketing pages, the `/app` workspace and over 100 API route handlers |
| Request proxy | `proxy.ts` | Redirects, trailing-slash and locale normalization, CMS preview sessions and the origin fallback for geo-routing |
| CMS editor | `apps/cms/` | Standalone Next.js workspace (`@pinegen/cms`) for editing page content, SEO metadata and drafts |
| Geo-router | `cloudflare-workers/geo-router/` | Cloudflare Worker that sends visitors to their regional site using the `CF-IPCountry` header |
| Support chat server | `ws-server.js` | Standalone Socket.IO server for real-time support conversations |
| Data and email layer | `backend/` | Mongoose models, controllers and transactional email templates |

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Framework | Next.js 16 (App Router, standalone output), React 18, TypeScript 5 |
| Styling and motion | Tailwind CSS, Headless UI, Framer Motion, GSAP, Lottie |
| State management | Zustand |
| Code editing | Monaco Editor, CodeMirror |
| Data | MongoDB with Mongoose, Supabase (PostgreSQL) |
| Authentication | JWT sessions, Google Identity, NextAuth |
| Payments | Stripe, Paddle |
| Email | Resend, Zoho Mail |
| Real-time | Socket.IO |
| Internationalization | next-intl |
| Validation | Zod, Joi |
| Edge | Cloudflare Workers |
| Observability | Winston, Prometheus (`prom-client`) |
| Testing | Jest, React Testing Library, Mock Service Worker, Playwright |
| Delivery | Docker, Docker Compose, GitHub Actions |

## Repository Structure

```text
.
├── app/                    Next.js App Router
│   ├── app/                Authenticated AI workspace (chat, code, optimizer, settings)
│   ├── api/                API route handlers (auth, billing, webhooks, referrals, support, CMS, health)
│   ├── components/         Shared UI components
│   └── <region>/           Regional sites (us, uk, au, sg, ca, …)
├── apps/
│   └── cms/                CMS editor application (npm workspace @pinegen/cms)
├── backend/                Mongoose models, controllers and email templates
├── cloudflare-workers/     Edge geo-router (Cloudflare Worker)
├── config/                 Regions, SEO, redirects and URL configuration
├── data/                   Local CMS content snapshots (JSON)
├── docs/                   Engineering documentation
├── e2e/                    Playwright end-to-end tests
├── lib/                    Shared server and client libraries (schema, CMS, geo, referral, payments, logging)
├── messages/               Translation catalogs for next-intl
├── public/                 Static assets and the runtime client configuration
├── scripts/                Development, build, CMS seeding and maintenance scripts
├── src/                    Test utilities and Mock Service Worker handlers
├── test/                   Isolated test harness for the schema platform
├── types/                  Global TypeScript declarations
├── archive/                Retired route trees kept for reference (not served)
├── .env.example            Environment variable template
├── proxy.ts                Request proxy (redirects, locale handling, geo-routing fallback)
├── instrumentation.ts      Server start-up hooks
├── ws-server.js            Socket.IO support chat server
├── Dockerfile              Container image for the web platform
├── Dockerfile.cms          Container image for the CMS editor
└── docker-compose.yml      Local container orchestration
```

## Getting Started

### Prerequisites

| Requirement | Version | Notes |
| --- | --- | --- |
| [Node.js](https://nodejs.org/) | 24 LTS | Set in `.nvmrc` and `engines`. CI, Vercel and the container images use Node.js 24. |
| npm | 10 or later | The repository uses npm workspaces and a committed `package-lock.json`. |
| MongoDB | — | A local instance or a hosted cluster |
| Supabase project | — | Stores CMS content and the support knowledge base |
| [Stripe CLI](https://stripe.com/docs/stripe-cli) | Latest | Optional, for forwarding payment webhooks locally |
| [Docker](https://www.docker.com/) | Latest | Optional, for container builds |
| [Wrangler](https://developers.cloudflare.com/workers/wrangler/) | Latest | Optional, for deploying the geo-router worker |

Access to a running instance of the PineGen backend API is required for AI generation features.

### Installation

```bash
git clone https://github.com/<organization>/pinegen-platform.git
cd pinegen-platform
npm ci
```

`npm ci` installs the dependencies of the root application and of the `apps/cms` workspace from the lockfile.

### Environment Variables

Copy the template to `.env.local` in the repository root, then fill in the values you need:

```bash
cp .env.example .env.local
```

[`.env.example`](.env.example) documents every variable the platform reads, marks the required ones and shows the built-in defaults. The CMS editor reads the same `.env.local` file. The support chat server and Docker Compose read `.env` instead.

> [!IMPORTANT]
> Never commit environment files. `.gitignore` excludes `.env`, `.env.local` and the other environment files; only the `.env.example` template is tracked. Use test-mode credentials for local development.

The main variables, grouped by service:

| Service | Variables | Purpose |
| --- | --- | --- |
| Database | `MONGODB_URI` | MongoDB connection string (required) |
| Authentication | `AUTH_FLOW_JWT_SECRET`, `JWT_SECRET`, `PAYMENT_RECOVERY_JWT_SECRET`, `GOOGLE_CLIENT_ID` | Token signing (at least one secret of 32 or more characters is required) and Google sign-in |
| Application URLs | `FRONTEND_URL`, `PUBLIC_SITE_ORIGIN`, `APP_URL`, `NEXT_PUBLIC_APP_URL` | Public URLs used in generated links, CMS previews and payment recovery |
| Payments | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET` | Checkout and webhook verification |
| Email | `RESEND_API_KEY`, `RAPIDAPI_KEY` | Transactional email and sign-up address checks |
| Content | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CMS_SESSION_SECRET`, `STRAPI_URL` | CMS content, editor sessions and the blog source |
| Support | `OPENROUTER_API_KEY`, `WS_PORT` | Knowledge-base answers and the support chat server (default port `4003`) |
| Geo-routing | `GEO_REDIRECT_ENABLED`, `GEO_SKIP_HOSTS` | Regional redirects at the origin |

Variables prefixed with `NEXT_PUBLIC_` are embedded in the client bundle at build time. Never place secrets in them.

### Runtime Client Configuration

`public/js/config.js` defines `window.env`, which the browser and the server read at runtime. It holds service endpoints and publishable keys, such as `BACKEND_URL`, `APP_URL`, `STRAPI_URL`, `SOCKET_IO_URL`, `STRIPE_PUBLISHABLE_KEY`, `PADDLE_CLIENT_TOKEN`, `GOOGLE_CLIENT_ID` and `CHECKOUT_PROVIDER` (`stripe` or `paddle`).

Point these values at your environment before you start the application. The file is publicly served, so it must contain **only publishable values**, never secret keys.

The committed file is set up for local development against the QA environment. Production deployments replace it with the `RUNTIME_CONFIG_JS` variable of the GitHub `production` environment, and the deployment stops if production would still get QA hosts, Stripe test keys or `localhost` URLs. See [Production runtime config](docs/VERCEL_DEPLOYMENT.md#production-runtime-config) in the Vercel deployment guide.

### Running Locally

**Web platform:**

```bash
npm run dev
```

The application runs at [http://localhost:3000](http://localhost:3000). The development server uses webpack by default; run `npm run dev:turbo` to use Turbopack instead. When Supabase credentials are configured, a background task pulls the latest CMS content into the local snapshots in `data/` when the server starts, then again at the interval set by `CMS_SYNC_INTERVAL_MS`. Set `DISABLE_CMS_DEV_SYNC=true` to turn it off.

**CMS editor** (optional):

```bash
npm run dev:cms
```

The editor runs at [http://localhost:3001/cms-editor-space](http://localhost:3001/cms-editor-space).

**Support chat server** (optional):

```bash
node ws-server.js
```

The server listens on `WS_PORT` (default `4003`) under the path `/chat/socket.io/`. It reads its configuration from `.env`.

**Payment webhooks** (optional):

```bash
npm run stripe:listen
```

This command forwards Stripe events to `http://localhost:3000/api/webhooks/stripe`. Copy the signing secret it prints into `STRIPE_WEBHOOK_SECRET`.

**Regional routing** (optional): set `GEO_REDIRECT_ENABLED=true` and add a `cf_country` query parameter to simulate a visitor's country, for example [http://localhost:3000/pricing?cf_country=GB](http://localhost:3000/pricing?cf_country=GB).

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server (webpack) |
| `npm run dev:turbo` | Start the development server with Turbopack |
| `npm run build` | Create a production build (Windows) |
| `npm run build:linux` | Create a production build on macOS or Linux with an 8 GB heap limit |
| `npm run preview` / `npm start` | Serve the standalone production build locally |
| `npm run lint` | Type-check the project with the TypeScript compiler |
| `npm test` | Run the unit and component test suite |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with a coverage report |
| `npm run test:schema` | Run the isolated structured-data test suite |
| `npm run test:e2e` | Run the Playwright end-to-end tests |
| `npm run test:geo-worker-sync` | Check that the geo-router worker matches the application's geo constants |
| `npm run analyze` | Build with the bundle analyzer enabled |
| `npm run dev:cms` / `build:cms` / `start:cms` | Develop, build or serve the CMS editor |
| `npm run stripe:listen` | Forward Stripe webhooks to the local server |
| `npm run logs` | View application logs (`logs:error`, `logs:tail` for filtered views) |
| `npm run cms:*` | Seed, export and synchronize CMS content |
| `npm run referral:*` | Referral data migrations and maintenance |

> [!CAUTION]
> The `cms:*` and `referral:*` scripts read and write the database configured in your environment. Run them only against an environment you are authorized to change.

## Testing

| Suite | Command | Scope |
| --- | --- | --- |
| Unit and component | `npm test` | Jest in a jsdom environment with React Testing Library and Mock Service Worker. A global coverage threshold of 70% applies to lines, statements, functions and branches. |
| Structured data | `npm run test:schema` | Isolated suite for `lib/schema`: network access is blocked, environment files are not loaded, and databases and payment providers are replaced with stubs. |
| End-to-end | `npm run test:e2e` | Playwright in Chromium. The development server starts automatically unless `PLAYWRIGHT_SKIP_WEBSERVER` is set. Set `PLAYWRIGHT_BASE_URL` to test another host. |
| Geo-router parity | `npm run test:geo-worker-sync` | Confirms that the worker's inlined constants match `lib/geo/geo-constants.ts`. |
| Type check | `npm run lint` | Runs `tsc --noEmit` across the project. |

Install the Playwright browser once before the first end-to-end run:

```bash
npx playwright install chromium
```

> [!NOTE]
> The default Jest configuration loads your environment files, so some suites can reach configured external services. Run the suite with non-production credentials. See [TESTING.md](TESTING.md) for conventions and examples.

## Building for Production

The application is built with Next.js **standalone output**, which produces a self-contained server in `.next/standalone`. Vercel builds skip standalone output, because Vercel packages the app itself; see [CI/CD and Deployment](#cicd-and-deployment).

```bash
npm run build:linux   # macOS and Linux
npm run build         # Windows
npm run preview       # serve the build locally at http://localhost:3000
```

Redirects are generated from `config/redirects.json`. Setting `PINEGEN_ENABLE_BUILD_SLUG_TRACKER=1` also adds redirects during the build for blog slugs that changed in the content source. Security headers (HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and a Content Security Policy) are applied in production only.

## Docker

**Web platform**, with Docker Compose:

```bash
docker compose up --build
```

The `app` service builds the image from `Dockerfile` and exposes port `3000`. Build-time `NEXT_PUBLIC_*` values and runtime secrets are read from your environment or a `.env` file.

**CMS editor:**

```bash
docker build -f Dockerfile.cms -t pinegen-cms .
docker run --env-file .env -p 3001:3001 pinegen-cms
```

Both images use multi-stage builds on `node:24-alpine` and run as a non-root user. Each release also publishes them for `linux/amd64` and `linux/arm64` to Docker Hub (`pinegen`, `pinegen-cms`) and to GitHub Packages (`ghcr.io`).

## Internationalization and Regional Sites

PineGen AI serves a global site and **15 regional sites**, each with local-currency pricing:

| Region | Path | Currency | Region | Path | Currency |
| --- | --- | --- | --- | --- | --- |
| Global | `/` | USD | United Arab Emirates | `/ae` | AED |
| United States | `/us` | USD | South Africa | `/za` | ZAR |
| United Kingdom | `/uk` | GBP | Philippines | `/ph` | PHP |
| Australia | `/au` | AUD | Thailand | `/th` | THB |
| Singapore | `/sg` | SGD | Poland | `/pl` | PLN |
| GCC (Arabic) | `/ar` | AED | Netherlands | `/nl` | EUR |
| Turkey | `/tr` | TRY | France | `/fr` | EUR |
| Canada | `/ca` | CAD | Saudi Arabia | `/sa` | SAR |

- **Region configuration** is defined in `config/regions.ts`.
- **Interface text** is translated with next-intl. The catalogs in `messages/` fall back to English for any missing key.
- **Edge geo-routing** is handled by the Cloudflare Worker in `cloudflare-workers/geo-router`. `proxy.ts` applies the same rules at the origin when the worker is not deployed, and search engine crawlers are never redirected based on location. See the [geo-router documentation](cloudflare-workers/geo-router/README.md).
- **Adding a region** is described step by step in the [schema platform guide](lib/schema/README.md#24-add-a-new-country--region).

## Structured Data (Schema Platform)

Every public page declares its page template once through `<PageSchema />`. The schema platform in `lib/schema` builds and validates the page's JSON-LD graph on the server. It provides typed nodes, 11 page templates, canonical URL and language services, and runtime validation against the project's attribute specification.

See the [schema platform guide](lib/schema/README.md) for the architecture, how-to guides and verification commands.

## CI/CD and Deployment

The production application is available at [https://pinegen-platform.vercel.app](https://pinegen-platform.vercel.app).

GitHub Actions workflows in `.github/workflows` do the following:

- **Every pull request and push** to `main` or `develop` runs the CI/CD Pipeline: type check, tests with coverage, the production build, a Docker build of both images and, on pull requests, a dependency review. Its **CI result** check is the one to require in branch protection.
- **Every push to `main`** deploys production to **Vercel** once the pipeline passes: the app is built on the runner and uploaded with the Vercel CLI, then smoke-tested. This is off until the `VERCEL_AUTO_DEPLOY` repository variable is set to `true`; see the [Vercel deployment guide](docs/VERCEL_DEPLOYMENT.md).
- **Tagging a version** (`v1.2.0`) creates a GitHub release with generated notes and publishes the images to Docker Hub and GitHub Packages.
- **Security and upkeep**: CodeQL scans, Copilot code review on pull requests, weekly Dependabot updates with auto-merge for minor and patch versions, and a weekly lockfile refresh.

Setup (secrets, variables and repository settings), releasing and troubleshooting are covered in the [CI/CD guide](docs/CI_CD.md). Deploying to Vercel, with its setup, is covered in the [Vercel deployment guide](docs/VERCEL_DEPLOYMENT.md).

## GitHub Action: PineGen Vercel Deploy

This repository is also a GitHub Action, defined in [`action.yml`](action.yml). It builds a Vercel project on the GitHub runner, deploys the prebuilt output to Vercel, and smoke-tests the live URL. PineGen's own production deployments use it. The action is licensed under the MIT License; see [License](#license).

```yaml
name: Deploy

on:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: production
      url: ${{ steps.vercel.outputs.deployment-url }}
    steps:
      - uses: actions/checkout@v7

      - id: vercel
        uses: NadeeshaMedagama/pinegen-platform@v1
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          environment: production
          node-version: 24
          smoke-test-url: https://www.example.com
          smoke-test-path: /api/health
```

Run `vercel link` once in your project to get the organization and project IDs from `.vercel/project.json`. Keep the token in a secret.

| Input | Default | Description |
| --- | --- | --- |
| `vercel-token` | Required | Vercel access token. Pass it from a secret. |
| `vercel-org-id` | Required | Vercel team or user ID (`orgId` in `.vercel/project.json`). |
| `vercel-project-id` | Required | Vercel project ID (`projectId` in `.vercel/project.json`). |
| `environment` | `preview` | `production`, `preview`, or the name of a custom Vercel environment. |
| `working-directory` | `.` | Directory that contains the project. |
| `node-version` | Runner's Node.js | Node.js version to set up before building. |
| `vercel-cli-version` | `68` | Vercel CLI version to install, such as `68` or `latest`. |
| `prebuilt` | `true` | `true` builds on the runner and uploads the output; `false` lets Vercel build the uploaded source. |
| `archive` | `tgz` | Upload as one compressed archive. Set to an empty string to upload files one by one. |
| `smoke-test` | `true` | Check that the deployed site answers before the step succeeds. |
| `smoke-test-url` | Deployment URL | URL to check instead, such as your production domain. |
| `smoke-test-path` | `/` | Path to request, such as `/api/health`. |
| `smoke-test-retries` | `12` | Attempts, 10 seconds apart. |
| `bypass-secret` | None | Vercel **Protection Bypass for Automation** secret, for deployments behind Vercel Authentication. |

| Output | Description |
| --- | --- |
| `deployment-url` | Unique URL of the new deployment. |
| `inspect-url` | Vercel dashboard link for the deployment. |
| `smoke-test-status` | HTTP status the smoke test ended with. |

## Documentation

| Topic | Document |
| --- | --- |
| CI/CD and releases | [docs/CI_CD.md](docs/CI_CD.md) |
| Deploying to Vercel | [docs/VERCEL_DEPLOYMENT.md](docs/VERCEL_DEPLOYMENT.md) |
| Testing guide | [TESTING.md](TESTING.md) |
| Structured data platform | [lib/schema/README.md](lib/schema/README.md) |
| Edge geo-routing | [cloudflare-workers/geo-router/README.md](cloudflare-workers/geo-router/README.md) |
| Geo-targeting deployment checklist | [docs/geo-targeting-deploy-checklist.md](docs/geo-targeting-deploy-checklist.md) |
| Subscription cancellation flow | [CANCEL_SUBSCRIPTION_FLOW.md](CANCEL_SUBSCRIPTION_FLOW.md) |
| Subscription grace-period logic | [SUBSCRIPTION_CANCELLATION_LOGIC.md](SUBSCRIPTION_CANCELLATION_LOGIC.md) |
| Dependency troubleshooting | [DEPENDENCY_FIX.md](DEPENDENCY_FIX.md) |

## Contributing

This is a proprietary project. Contributions are accepted from authorized contributors only.

1. Create a branch from the latest default branch, with a descriptive name such as `feature/<short-description>` or `fix/<short-description>`.
2. Keep each change focused, and add or update tests for any change in behavior.
3. Before opening a pull request, run the checks locally:

   ```bash
   npm run lint
   npm test
   npm run test:schema
   ```

4. Open a pull request with a clear description of the change and how it was verified. All CI checks must pass before review.

## Security

If you discover a security vulnerability, **do not open a public issue**. Report it privately through GitHub's [private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability), or contact the maintainers directly. Please allow reasonable time for a fix before any public disclosure.

## License

Copyright © 2026 PineGen AI. All rights reserved.

This repository is public so that its source code can be read, but it is not open source. Apart from the exception below, no part of it may be copied, modified, distributed, sublicensed or used, in whole or in part, without the prior written permission of PineGen AI. You may view and fork it on GitHub as GitHub's Terms of Service allow.

**Exception:** the [PineGen Vercel Deploy](#github-action-pinegen-vercel-deploy) GitHub Action, [`action.yml`](action.yml), is licensed under the MIT License, so you can use it in your own workflows.

See [LICENSE](LICENSE) for the full terms.

---

<sub>TradingView and Pine Script are trademarks of TradingView, Inc. PineGen AI is an independent product and is not affiliated with, endorsed by or sponsored by TradingView, Inc.</sub>
