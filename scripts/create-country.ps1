#!/usr/bin/env pwsh
<#
.SYNOPSIS
  Scaffold a new GEO region for PineGen AI.

.DESCRIPTION
  Creates the Next.js App Router folder structure for a new country/region.
  Generates layout.tsx, page.tsx and regional subpages using the shared
  server page components (which emit page JSON-LD via PageSchema).

.PARAMETER CountryCode
  Two-letter ISO country code (e.g. "ca" for Canada, "ie" for Ireland).

.PARAMETER DisplayName
  Human-readable country name (e.g. "Canada").

.PARAMETER HreflangCode
  BCP 47 language tag (e.g. "en-CA").

.PARAMETER Currency
  ISO 4217 currency code (e.g. "CAD").

.PARAMETER CurrencySymbol
  Display symbol (e.g. "C$").

.EXAMPLE
  .\scripts\create-country.ps1 -CountryCode "ca" -DisplayName "Canada" -HreflangCode "en-CA" -Currency "CAD" -CurrencySymbol "C$"
#>

param(
  [Parameter(Mandatory=$true)] [string]$CountryCode,
  [Parameter(Mandatory=$true)] [string]$DisplayName,
  [string]$HreflangCode = "en-$($CountryCode.ToUpper())",
  [string]$Currency = "USD",
  [string]$CurrencySymbol = "$"
)

$cc = $CountryCode.ToLower()
$CC = $CountryCode.ToUpper()
$appDir = Join-Path $PSScriptRoot "..\app\$cc"

if (Test-Path $appDir) {
  Write-Error "Folder app/$cc already exists. Aborting."
  exit 1
}

Write-Host "Creating app/$cc/ ..." -ForegroundColor Cyan

# ── layout.tsx ────────────────────────────────────────────────────────────────
# Page JSON-LD is rendered server-side by PageSchema inside each shared page
# component (HomeLandingWithCms, PricingWithCms, FeaturesPageWithCms, etc.).
$layoutContent = @"
import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";

const title = "PineGen AI | Pine Script AI Generator for $DisplayName";
const description =
  "Generate, fix and backtest TradingView Pine Script with AI. PineGen AI helps $DisplayName traders build validated v6 strategies.";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "$cc",
  globalPath: "/",
  title,
  description,
  origin: getConfig().MAIN_DOMAIN,
  openGraphLocale: "${HreflangCode.Replace('-','_')}",
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata("/$cc", fallbackMetadata);
}

export default function ${CC}RootLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
"@

New-Item -ItemType Directory -Force -Path $appDir | Out-Null
Set-Content -Path "$appDir\layout.tsx" -Value $layoutContent -Encoding UTF8

# ── page.tsx ──────────────────────────────────────────────────────────────────
$pageContent = @"
import type { Metadata } from "next";
import { buildHomeMetadata, HomeLandingWithCms } from "@/app/components/home/HomeLandingWithCms";

export async function generateMetadata(): Promise<Metadata> {
  return buildHomeMetadata("$cc", "/$cc");
}

export default async function ${CC}Home() {
  return <HomeLandingWithCms cmsLocale="$cc" mode="locale" />;
}
"@
Set-Content -Path "$appDir\page.tsx" -Value $pageContent -Encoding UTF8

# ── subpages ──────────────────────────────────────────────────────────────────
$subpages = @("pricing", "features", "frequently-asked-questions", "contact-us", "user-manual")

foreach ($sub in $subpages) {
  $subDir = "$appDir\$sub"
  New-Item -ItemType Directory -Force -Path $subDir | Out-Null

  $subPage = @"
export { default } from "@/app/$sub/page";
"@
  Set-Content -Path "$subDir\page.tsx" -Value $subPage -Encoding UTF8

  Write-Host "  Created app/$cc/$sub/page.tsx" -ForegroundColor Gray
}

Write-Host ""
Write-Host "Country $CC ($DisplayName) scaffold created successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps (see lib/schema/README.md for schema platform details):" -ForegroundColor Yellow
Write-Host "  1. Add '$cc' to CMS_LOCALES in lib/cms/cms-locales.ts"
Write-Host "  2. Add '$cc' to regions in config/regions.ts and SEO_REGION_ENTRIES in config/seoConfig.ts"
Write-Host "  3. Add the currency fallback rate in lib/currency/rates.server.ts (or peg if needed)"
Write-Host "  4. Add '$cc' routes to lib/schema/spec/routeTemplates.ts and regionCodeSchema in lib/schema/templates/PageSchemaInput.ts"
Write-Host "  5. Add fallback titles/descriptions in lib/cms/support-route-seo-defaults.ts if custom"
Write-Host "  6. Run npm run test:schema and npx tsc -p tsconfig.schema.json --noEmit"
