# CI/CD and releases

This guide covers the GitHub Actions workflows in `.github/workflows`, the one-time setup they need, and how to release PineGen AI. Deploying to Vercel has its own guide: [Deploying to Vercel](VERCEL_DEPLOYMENT.md).

- [How it fits together](#how-it-fits-together)
- [Workflows](#workflows)
- [One-time setup](#one-time-setup)
  - [1. GitHub secrets](#1-github-secrets)
  - [2. GitHub variables](#2-github-variables)
  - [3. Repository settings](#3-repository-settings)
  - [4. Docker Hub and GitHub Packages](#4-docker-hub-and-github-packages)
  - [5. Copilot code review](#5-copilot-code-review)
  - [6. GitHub Marketplace](#6-github-marketplace)
- [Deploying to Vercel](#deploying-to-vercel)
- [Releasing a version](#releasing-a-version)
- [Dependency updates](#dependency-updates)
- [Running the checks locally](#running-the-checks-locally)
- [Troubleshooting](#troubleshooting)

## How it fits together

```text
pull request ──► CI/CD Pipeline ─► CI result (required check)
             ├─► CodeQL Security Analysis
             ├─► Copilot Code Review
             └─► Dependabot Auto-merge (Dependabot pull requests only)

push to develop ──► CI/CD Pipeline
push to main ─────► CI/CD Pipeline ──(type check, tests, build pass)──► Deploy Production ──► Vercel
                                     (only when the VERCEL_AUTO_DEPLOY variable is true)

tag v1.2.0 ──► Release ──► Verify (the full CI/CD Pipeline)
                      ──► GitHub release with generated notes
                      ──► Docker Hub ──► GitHub Packages (GHCR)
                      ──► Marketplace action tags (v1, v1.2)
```

Production runs on **Vercel**. How deployments work, and how to set them up, is in the [Vercel deployment guide](VERCEL_DEPLOYMENT.md).

## Workflows

| Workflow | File | Runs on | What it does |
| --- | --- | --- | --- |
| CI/CD Pipeline | `ci-cd.yml` | Pull requests and pushes to `main` and `develop`, manual | Type check (`npm run lint`), Jest with coverage and the geo worker sync check, production build, Docker build of both images (not pushed), dependency review on pull requests. The **CI result** job sums them up for branch protection. On a push to `main` it then calls Deploy Production, if the `VERCEL_AUTO_DEPLOY` variable is `true`. |
| Deploy Production | `deploy-production.yml` | Called by the CI/CD Pipeline, manual (production or preview) | Builds and deploys to Vercel with the root action, then smoke-tests the site. See the [Vercel deployment guide](VERCEL_DEPLOYMENT.md). |
| Release | `release.yml` | A pushed `v*` tag, manual with a version | Verifies the version with the full pipeline, creates the GitHub release, then calls the three publish workflows. |
| Publish Images to Docker Hub | `publish-dockerhub.yml` | Called by Release, manual | Builds `pinegen` and `pinegen-cms` for `linux/amd64` and `linux/arm64` and pushes them to Docker Hub, with SBOM and provenance. |
| Publish to GitHub Packages | `publish-github-packages.yml` | Called by Release, manual | Pushes the same images to `ghcr.io` and adds signed build provenance attestations (public repositories). |
| Publish Marketplace | `publish-marketplace.yml` | Called by Release, manual, pull requests that change `action.yml` | Checks `action.yml` against the Marketplace rules and moves the `v1` and `v1.2` tags to the new release. |
| CodeQL Security Analysis | `codeql.yml` | Pull requests and pushes to `main` and `develop`, Mondays, manual | Scans the TypeScript/JavaScript code and the workflows. Skipped while the repository is private. |
| Copilot Code Review | `copilot-code-review.yml` | Pull requests opened or marked ready | Requests a review from GitHub Copilot, which follows `.github/copilot-instructions.md`. |
| Dependabot Auto-merge | `dependabot-auto-merge.yml` | Dependabot pull requests | Approves patch and minor updates into `develop` and turns on auto-merge. Majors wait for a person. |
| Dependency Updates | `dependency-updates.yml` | Wednesdays, manual | Refreshes the whole lockfile within the package.json ranges, applies `npm audit fix`, and opens one pull request with a report. |
| Dependabot updates | `.github/dependabot.yml` | Mondays | Version updates for npm, GitHub Actions and the Docker base image, into `develop`. |

The root `action.yml` is a composite action, **PineGen Vercel Deploy**, that Deploy Production uses and that is published to the GitHub Marketplace. See [the README](../README.md#github-action-pinegen-vercel-deploy) for its inputs.

## One-time setup

Do these steps once, in this order. Until a step is done, the workflows that need it stop early with a message that says what is missing, and the other workflows keep working. Vercel deployments have their own [one-time setup](VERCEL_DEPLOYMENT.md#one-time-setup).

### 1. GitHub secrets

Add these in **Settings → Secrets and variables → Actions → Secrets**. The Vercel secrets are listed in the [Vercel deployment guide](VERCEL_DEPLOYMENT.md#2-github-secrets).

| Secret | Used by | Required | Value |
| --- | --- | --- | --- |
| `DOCKERHUB_USERNAME` | Docker Hub publishing | For Docker Hub | Your Docker Hub username |
| `DOCKERHUB_TOKEN` | Docker Hub publishing | For Docker Hub | A Docker Hub personal access token with **Read & Write** access (recommended) |
| `DOCKERHUB_PASSWORD` | Docker Hub publishing | No | Your Docker Hub password. Used only if `DOCKERHUB_TOKEN` is not set, and it fails if the account has two-factor authentication. |
| `COPILOT_REVIEW_TOKEN` | Copilot Code Review | No | See [Copilot code review](#5-copilot-code-review) |
| `DEPENDENCY_UPDATE_TOKEN` | Dependency Updates | No | See [Dependency updates](#dependency-updates) |

`GITHUB_TOKEN` is created for each run; you don't add it. It publishes to GitHub Packages, creates releases and comments on pull requests.

### 2. GitHub variables

All of these are optional. Add them in **Settings → Secrets and variables → Actions → Variables**. The variables for Vercel deployments are listed in the [Vercel deployment guide](VERCEL_DEPLOYMENT.md#3-github-variables).

| Variable | Used by | Default | Purpose |
| --- | --- | --- | --- |
| `DOCKERHUB_NAMESPACE` | Docker Hub publishing | `DOCKERHUB_USERNAME` | Docker Hub organization to push to |
| `DOCKER_PLATFORMS` | Both image publishers | `linux/amd64,linux/arm64` | Platforms to build. The `linux/arm64` build runs under emulation and takes several times longer, so set `linux/amd64` alone if nobody runs the images on ARM. |
| `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_BACKEND_URL`, `NEXT_PUBLIC_STRAPI_URL`, `NEXT_PUBLIC_MAIN_DOMAIN`, `NEXT_PUBLIC_SUPPORT_CHAT_URL`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_GOOGLE_CALENDAR_BOOKING_URL` | Both image publishers | Empty | Public build-time values baked into the published app image. Vercel builds take these from the Vercel project instead. |
| `CODE_SECURITY_ON_PRIVATE` | CodeQL, dependency review | Not set | Set to `true` only if the repository is private **and** has GitHub Code Security. |
| `DEPENDENCY_UPDATE_BASE` | Dependency Updates | `develop` | Branch the dependency pull request targets |

### 3. Repository settings

| Where | Setting | Why |
| --- | --- | --- |
| Settings → General → Pull Requests | **Allow auto-merge** and **Allow squash merging** on | Dependabot Auto-merge uses squash auto-merge. |
| Settings → Actions → General → Workflow permissions | Leave **Read repository contents and packages permissions** selected, and tick **Allow GitHub Actions to create and approve pull requests** | Each workflow asks for the permissions it needs. Dependency Updates opens its pull request, and Dependabot Auto-merge approves, with `GITHUB_TOKEN`. |
| Settings → Rules → Rulesets | A branch ruleset for `main` and `develop`: **Require a pull request before merging**, **Require status checks to pass** with the **CI result** check, and **Block force pushes** | Auto-merge waits for the required checks. Without one, Dependabot Auto-merge skips the merge on purpose. |
| Settings → Code security | Dependency graph, Dependabot alerts, Dependabot security updates, secret scanning and push protection on. CodeQL **Default setup off**. | `codeql.yml` is the advanced setup; GitHub rejects results while default setup is on. |
| Settings → Code security | **Private vulnerability reporting** on | The README's Security section points reporters there. |

Rulesets, auto-merge, CodeQL and dependency review are free on public repositories. On a private repository owned by a personal account they need a paid plan or are not available, so these workflows skip those parts with a notice until the repository is public.

### 4. Docker Hub and GitHub Packages

**Docker Hub.** Create a personal access token in **Account settings → Personal access tokens** with Read & Write access, and save it as `DOCKERHUB_TOKEN` next to `DOCKERHUB_USERNAME`. The images are pushed to `docker.io/<namespace>/pinegen` and `docker.io/<namespace>/pinegen-cms`. Docker Hub creates the repositories on the first push with your account's default visibility. Free accounts can only have a limited number of private repositories, so if the images must be private, create the two repositories first.

**GitHub Packages.** Nothing to set up: the workflow logs in with `GITHUB_TOKEN`. After the first release, the images are at `ghcr.io/<owner>/pinegen` and `ghcr.io/<owner>/pinegen-cms`. A new package usually starts private. To share it, open the package and go to **Package settings → Change visibility**.

**Tags.** Each release `v1.2.3` gets these tags on both registries:

| Tag | Example |
| --- | --- |
| The version | `1.2.3` |
| Major and minor | `1.2` |
| Major | `1` |
| `latest` | Only for stable versions. A pre-release such as `v1.3.0-rc.1` gets only its version tag (`1.3.0-rc.1`) and the commit tag. |
| Commit | `sha-<short sha>` |

A manual run without a version publishes `edge` and `sha-<short sha>` tags from the selected branch. A manual run with a version publishes an existing release tag again, so the tag must exist; to publish a new version, run [Release](#releasing-a-version), which creates the tag first.

To check where an image published to GitHub Packages came from:

```bash
gh attestation verify oci://ghcr.io/<owner>/pinegen:1.2.3 --owner <owner>
```

### 5. Copilot code review

Choose one:

- **Without a token (simplest).** In your branch ruleset, turn on **Automatically request Copilot code review**. You can then delete `copilot-code-review.yml`.
- **With the workflow.** Create a fine-grained personal access token for this repository with **Pull requests: Read and write**, from an account that has GitHub Copilot with code review. Save it as the `COPILOT_REVIEW_TOKEN` secret. Without the secret, the workflow only logs a notice.

Copilot follows the review priorities in [`.github/copilot-instructions.md`](../.github/copilot-instructions.md).

### 6. GitHub Marketplace

The root [`action.yml`](../action.yml) is published to the Marketplace from this repository. GitHub requires that:

- the repository is **public**;
- `action.yml` is in the repository root, and it is the only action there;
- the action's `name` (**PineGen Vercel Deploy**) is not already taken in the Marketplace;
- the account has accepted the **GitHub Marketplace Developer Agreement** and uses **two-factor authentication**.

The Publish Marketplace workflow checks the metadata on every pull request that changes `action.yml`.

To publish:

1. Make the repository public (**Settings → General → Danger Zone → Change visibility**).
2. Release a version as described in [Releasing a version](#releasing-a-version), for example `v1.0.0`.
3. Open **Releases → v1.0.0 → Edit**. Tick **Publish this Action to the GitHub Marketplace**, accept the agreement if asked, and pick the categories, for example **Deployment** and **Continuous integration**. Then click **Update release**.

GitHub has no API for that checkbox, so repeat step 3 for each release that you want to show in the Marketplace. The `v1` and `v1.0` tags move to each new stable release automatically, so workflows that use `@v1` get it straight away. The Marketplace page shows this repository's README.

## Deploying to Vercel

Deploying to Vercel, with its one-time setup, rolling back and troubleshooting, is covered in the [Vercel deployment guide](VERCEL_DEPLOYMENT.md).

## Releasing a version

Versions follow [semantic versioning](https://semver.org) with a `v` prefix: `v1.2.0`, or `v1.3.0-rc.1` for a pre-release.

Either push a tag:

```bash
git checkout main && git pull
git tag v1.2.0
git push origin v1.2.0
```

or open **Actions → Release → Run workflow**, pick the branch, and enter the version. The workflow creates the tag on that branch.

The Release workflow then:

1. checks the version, and stops if a manual run names a tag that already exists;
2. runs the whole CI/CD Pipeline on that commit (it does not deploy);
3. creates the GitHub release with notes generated from the merged pull requests, grouped by label as set in [`.github/release.yml`](../.github/release.yml);
4. publishes both images to Docker Hub, then to GitHub Packages, which still runs if Docker Hub failed;
5. moves the floating `v1` and `v1.2` tags for the Marketplace action (stable versions only).

Every step can be re-run: an existing release is kept, and images are pushed again with the same tags. Production on Vercel is not part of a release; it follows `main` (see the [Vercel deployment guide](VERCEL_DEPLOYMENT.md)).

## Dependency updates

Two complementary updaters open pull requests into `develop`:

- **Dependabot** (Mondays) updates the dependencies listed in `package.json`, the actions used in the workflows, and the Node.js base image. Minor and patch updates come grouped in one pull request per ecosystem. Dependabot waits 3 days before taking a new release (14 days for a major). Next.js and React majors, and Node.js majors, are left for a planned upgrade. Dependabot Auto-merge merges minor and patch updates into `develop` once **CI result** passes, and comments on majors. Security updates go to `main`, the default branch, and are merged by a person, because `main` deploys production.
- **Dependency Updates** (Wednesdays) refreshes every package in `package-lock.json`, sub-dependencies included, to the newest version its range allows. It applies `npm audit fix` and opens or updates one pull request from `chore/dependency-updates`. The pull request includes a report of what is still outdated and of open audit findings. If a `package.json` entry ever uses a dist-tag such as `latest` instead of a version range, that package is skipped, because `npm update` would move it to a new major version.

A pull request opened with `GITHUB_TOKEN` does not start other workflows, so Dependency Updates starts the CI/CD Pipeline on its branch by itself. To have the pull request start CI the normal way, create a fine-grained token for this repository with **Contents** and **Pull requests** set to **Read and write**, and save it as `DEPENDENCY_UPDATE_TOKEN`.

## Running the checks locally

Use Node.js 24, the version in `.nvmrc`:

```bash
nvm use            # or: fnm use / volta install node@24
npm ci
npm run lint       # TypeScript type check
npm run test:ci    # Jest with coverage, then the geo worker sync check
npm run build:linux
```

To lint the workflows, install [actionlint](https://github.com/rhysd/actionlint) and [ShellCheck](https://www.shellcheck.net/) (`brew install actionlint shellcheck`), then run `actionlint` in the repository root.

## Troubleshooting

Deployment problems are covered in the [Vercel deployment guide](VERCEL_DEPLOYMENT.md#troubleshooting).

| Message or symptom | Fix |
| --- | --- |
| `Tag v1.2.0 not found` in Docker Hub or GitHub Packages | The version has no tag yet. Run **Release** with that version instead: it creates the tag and the GitHub release, then publishes the images. Leave the version empty to publish the branch as `edge`. |
| `unauthorized: incorrect username or password` from Docker Hub | Use an access token in `DOCKERHUB_TOKEN`. Passwords don't work with two-factor authentication. |
| `GitHub Actions is not permitted to create or approve pull requests` | Turn on the setting in [Repository settings](#3-repository-settings). |
| Dependabot pull requests are not merged automatically | Turn on **Allow auto-merge** and require the **CI result** check on `develop`. The run's log says which one is missing. |
| CodeQL says it was skipped | The repository is private. It runs once the repository is public. |
| Release stops with `Tag exists` | Pick a new version, or re-run the Release run of the existing tag. |
| A workflow fails with a JavaScript heap out-of-memory error | The pipeline already raises the limit with `NODE_OPTIONS=--max-old-space-size=6144`; raise it further in `ci-cd.yml`. |
