# Deploying to Vercel

PineGen AI runs in production on **Vercel**. This guide covers how deployments work, the one-time setup they need, deploying and rolling back, and troubleshooting. The other workflows (CI, releases, Docker images and dependency updates) are in the [CI/CD guide](CI_CD.md).

- [How it works](#how-it-works)
- [One-time setup](#one-time-setup)
  - [1. Vercel project](#1-vercel-project)
  - [2. GitHub secrets](#2-github-secrets)
  - [3. GitHub variables](#3-github-variables)
  - [4. Environments](#4-environments)
    - [Production runtime config](#production-runtime-config)
  - [5. Turn on automatic deployments](#5-turn-on-automatic-deployments)
- [Deploying](#deploying)
  - [Automatically](#automatically)
  - [By hand](#by-hand)
  - [Rolling back](#rolling-back)
- [Troubleshooting](#troubleshooting)

## How it works

```text
push to main ──► CI/CD Pipeline ──(type check, tests, build pass)──► Deploy Production ──► Vercel
                                   (only when the VERCEL_AUTO_DEPLOY variable is true)

Actions → Deploy Production → Run workflow ──► Vercel production or preview
```

The workflows build the app on the GitHub runner with the Vercel CLI and upload the result (`vercel build` + `vercel deploy --prebuilt`), so a deployment only happens after CI passes. `vercel.json` switches off Vercel's own Git deployments, so pushes never deploy twice.

| Part | File | What it does |
| --- | --- | --- |
| CI/CD Pipeline | [`ci-cd.yml`](../.github/workflows/ci-cd.yml) | On a push to `main`, calls Deploy Production once the type check, the tests and the build pass, if the `VERCEL_AUTO_DEPLOY` variable is `true`. |
| Deploy Production | [`deploy-production.yml`](../.github/workflows/deploy-production.yml) | Checks the Vercel settings and the runtime config, builds and deploys with the root action, then smoke-tests the site. It can also be run by hand. |
| PineGen Vercel Deploy | [`action.yml`](../action.yml) | The composite action that runs `vercel pull`, `vercel build` and `vercel deploy --prebuilt`, then the smoke test. Its inputs are in [the README](../README.md#github-action-pinegen-vercel-deploy). |
| Vercel project settings | [`vercel.json`](../vercel.json) | The install and build commands, with Vercel's own Git deployments turned off. |

Automatic deployments stay off until the one-time setup is done and `VERCEL_AUTO_DEPLOY` is set to `true`. Until then, Deploy Production is skipped on pushes to `main`, and the run shows a **Production deploy skipped** notice.

## One-time setup

Do these steps once, in this order. If you run Deploy Production before they are done, it stops early with a message that says what is missing.

### 1. Vercel project

1. Install the Vercel CLI and link the repository to a new or existing project. Run this in the repository root:

   ```bash
   npm install --global vercel@68
   vercel login
   vercel link
   ```

   This writes `.vercel/project.json`, which holds `orgId` and `projectId`. The `.vercel` folder is ignored by Git, so never commit it.

2. You don't need to connect the Git repository in Vercel. If you already did, leave it connected: `vercel.json` turns off Git deployments.
3. In **Project Settings → Environment Variables**, add the variables the app reads at runtime and at build time, for **Production** and, if you use preview deployments, **Preview**. [`.env.example`](../.env.example) lists them all; the main ones are in the [README](../README.md#environment-variables). They include `MONGODB_URI`, the JWT secrets, Stripe and Paddle keys, `RESEND_API_KEY`, the Supabase keys, `STRAPI_URL`, `OPENROUTER_API_KEY` and the `NEXT_PUBLIC_*` values. The deploy workflow downloads them with `vercel pull` for the build, so these secrets stay in Vercel and are never stored in GitHub.
4. In **Project Settings → Functions**, pick the function region closest to your MongoDB cluster.
5. In **Project Settings → Domains**, add the production domain.
6. Create a token in **Account Settings → Tokens**, scoped to the team that owns the project. It goes into the `VERCEL_TOKEN` secret.

Vercel reads the Node.js version from `engines.node` in `package.json` (24.x) and the install and build commands from `vercel.json`. Standalone output, which the Docker images use, is turned off automatically in Vercel builds. `next.config.js` also bundles `public/js/config.js` into the server functions, because the server reads that file at runtime.

### 2. GitHub secrets

Deploy Production reads these. Add them in **Settings → Secrets and variables → Actions → Secrets**. You can also put them on the `production` environment instead (see [Environments](#4-environments)).

| Secret | Required | Value |
| --- | --- | --- |
| `VERCEL_TOKEN` | Yes | The Vercel token from step 1.6 |
| `VERCEL_ORG_ID` | Yes | `orgId` from `.vercel/project.json`. A variable works too. |
| `VERCEL_PROJECT_ID` | Yes | `projectId` from `.vercel/project.json`. A variable works too. |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | No | The **Protection Bypass for Automation** secret (Project Settings → Deployment Protection). It lets the smoke test reach deployments behind Vercel Authentication. |

Or with the GitHub CLI, in the repository root:

```bash
gh secret set VERCEL_TOKEN                      # paste the token when asked
gh secret set VERCEL_ORG_ID --body "<orgId>"
gh secret set VERCEL_PROJECT_ID --body "<projectId>"
```

### 3. GitHub variables

Add these in **Settings → Secrets and variables → Actions → Variables**, or on the environment that the table names.

| Variable | Used by | Default | Purpose |
| --- | --- | --- | --- |
| `VERCEL_AUTO_DEPLOY` | CI/CD Pipeline | Not set | Set to `true` to deploy production on every push to `main`; see [step 5](#5-turn-on-automatic-deployments). Until then Deploy Production is skipped, and the run shows a notice. It must be a repository variable, not an environment one. |
| `SITE_URL` | Deploy Production | The new deployment URL | Address the smoke test checks, for example `https://www.pinegen.ai`. Set it on the **production environment**, so preview deployments keep testing their own URL. |
| `SMOKE_TEST_PATH` | Deploy Production | `/` | Path to check. `/api/health` also checks that the deployment can reach MongoDB. |
| `RUNTIME_CONFIG_JS` | Deploy Production | The committed `public/js/config.js` | **Required on the production environment.** The full contents of the `public/js/config.js` to deploy instead of the committed file, which points at QA. See [Production runtime config](#production-runtime-config). |

### 4. Environments

Deploy Production runs in a GitHub environment named after the Vercel target: `production` or `preview`. GitHub creates them on the first run. To make production safer, open **Settings → Environments → production** and:

- under **Deployment branches and tags**, allow only `main`, so a manual run from another branch can't deploy production;
- optionally, add **Required reviewers** to approve each production deployment;
- add the `SITE_URL` and `RUNTIME_CONFIG_JS` variables here.

#### Production runtime config

`public/js/config.js` defines `window.env`: the backend, CMS and support URLs and the publishable keys that the browser and the server read at runtime. The committed copy points at the QA environment for local development, so production needs its own copy in the `RUNTIME_CONFIG_JS` variable. Deploy Production stops with **QA config in production** if production would get QA hosts, a Stripe test key (`pk_test_`) or `localhost` URLs.

1. Copy `public/js/config.js` to a file outside the repository, for example `~/config.production.js`.
2. Change the values to production ones: `BACKEND_URL`, `SUPPORT_CHAT_URL` and `SOCKET_IO_URL` to the production hosts, and `STRIPE_PUBLISHABLE_KEY` to the live publishable key (`pk_live_…`). Check the other values too. Keep the line `window.env = {` exactly as it is, because the server looks for that text.
3. Save it on the production environment, either in **Settings → Environments → production → Environment variables**, or with the GitHub CLI:

   ```bash
   gh variable set RUNTIME_CONFIG_JS --env production < ~/config.production.js
   ```

Only public values belong in this file: every visitor's browser downloads it. Server secrets go in the Vercel project's environment variables.

### 5. Turn on automatic deployments

Run Deploy Production [by hand](#by-hand) once, to check the whole setup. When it passes, set the repository variable that makes every push to `main` deploy production, in **Settings → Secrets and variables → Actions → Variables → New repository variable**, or with the GitHub CLI:

```bash
gh variable set VERCEL_AUTO_DEPLOY --body true
```

To turn automatic deployments off again, delete the variable or set it to `false`. Manual runs of Deploy Production work either way.

## Deploying

### Automatically

Once `VERCEL_AUTO_DEPLOY` is `true`, merge into `main`. The CI/CD Pipeline runs. When the type check, the tests and the build pass, it calls Deploy Production, which:

1. checks that the Vercel secrets are set;
2. writes `public/js/config.js` from `RUNTIME_CONFIG_JS`, if that variable is set. For production, it then stops if the file still has QA hosts, Stripe test keys or `localhost` URLs;
3. runs `vercel pull`, `vercel build --prod` and `vercel deploy --prebuilt --prod`, through the root action;
4. requests `SITE_URL` + `SMOKE_TEST_PATH` (or the new deployment URL) until it answers, for up to two minutes;
5. writes the deployment and inspection links to the run summary and to the `production` environment.

Deployments to the same environment run one at a time. A newer deployment that is waiting replaces an older one that is waiting.

### By hand

Open **Actions → Deploy Production → Run workflow**, pick the branch, then pick `production` or `preview`. A preview deployment is a quick way to try a branch on Vercel.

### Rolling back

In the Vercel dashboard, open a previous production deployment and choose **Instant Rollback**, or run `vercel rollback`. If the smoke test fails, the workflow fails and the job summary shows what it checked. Vercel has already switched production to the new deployment at that point, so roll back by hand if needed.

## Troubleshooting

| Message or symptom | Fix |
| --- | --- |
| `Production deploy skipped`, or Deploy production is skipped on pushes to `main` | Automatic deployments are off until you set the `VERCEL_AUTO_DEPLOY` repository variable to `true`; see [step 5](#5-turn-on-automatic-deployments). |
| `Vercel not configured` in Deploy Production | Add the secrets it lists, from [GitHub secrets](#2-github-secrets). |
| `QA config in production` | Set `RUNTIME_CONFIG_JS` on the production environment; see [Production runtime config](#production-runtime-config). |
| `Bad RUNTIME_CONFIG_JS` | The variable must hold the whole file, with the object written exactly as `window.env = {`. |
| Smoke test warns about HTTP 401 | The deployment is behind Vercel Authentication. Set `SITE_URL` to a public domain, or add `VERCEL_AUTOMATION_BYPASS_SECRET`. |
| Smoke test fails with 5xx | Check the function logs from the inspection link in the job summary. Missing environment variables in the Vercel project are the usual cause. |
| The deployment fails with a JavaScript heap out-of-memory error | Deploy Production already raises the limit with `NODE_OPTIONS=--max-old-space-size=6144`; raise it further in `deploy-production.yml`. |

For problems with the other workflows, see [Troubleshooting](CI_CD.md#troubleshooting) in the CI/CD guide.
