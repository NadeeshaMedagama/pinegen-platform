import Link from "next/link";
import {
  LEARN_IN_DEPTH_SECTIONS,
  type LearnInDepthSectionId,
} from "@/app/lib/LearnInDepth";
import {
  RESOURCE_SECTIONS,
  type ResourceSectionId,
} from "@/app/lib/resourceSections";
import {
  SITE_MAP_LOCALE_CODES,
  SITE_MAP_LOCALE_SET,
  siteMapLocaleForPath,
  type SiteMapDiscoveredRoute,
} from "@/app/lib/sitemap/discoverAppRoutes";

export type { SiteMapDiscoveredRoute };

type Props = {
  routes: SiteMapDiscoveredRoute[];
};

const SECTION_ORDER = ["en", ...SITE_MAP_LOCALE_CODES] as const;

const SECTION_LABEL: Record<(typeof SECTION_ORDER)[number], string> = {
  en: "Default & global routes",
  us: "United States (/us/…)",
  uk: "United Kingdom (/uk/…)",
  au: "Australia (/au/…)",
  sg: "Singapore (/sg/…)",
  ar: "GCC / Arabic (/ar)",
};

const sectionByResourceId = new Map(
  RESOURCE_SECTIONS.map((s) => [s.id, s] as const),
);

const sectionByLearnInDepthId = new Map(
  LEARN_IN_DEPTH_SECTIONS.map((s) => [s.id, s] as const),
);

function prettyLabelFromSegments(segments: string[]): string {
  return segments
    .map((p) =>
      p
        .split("-")
        .map((w) => (w.length ? w.charAt(0).toUpperCase() + w.slice(1) : w))
        .join(" "),
    )
    .join(" / ");
}

function labelForPath(routePath: string): string {
  if (routePath === "/") return "Home";

  const parts = routePath.split("/").filter(Boolean);
  const last = parts[parts.length - 1]!;

  const section = sectionByResourceId.get(last as ResourceSectionId);
  if (section && parts.includes("resources")) {
    const loc = parts[0];
    const localePrefix =
      loc && SITE_MAP_LOCALE_SET.has(loc) ? `${loc.toUpperCase()}: ` : "";
    return `${localePrefix}${section.title}`;
  }

  if (
    parts.length === 2 &&
    parts[1] === "resources" &&
    parts[0] &&
    SITE_MAP_LOCALE_SET.has(parts[0])
  ) {
    return `${parts[0].toUpperCase()}: Resources hub`;
  }

  if (parts.length === 1 && parts[0] === "resources") {
    return "Resources hub";
  }

  if (parts[0] === "learn-in-depth" && parts.length === 2) {
    const ld = sectionByLearnInDepthId.get(parts[1] as LearnInDepthSectionId);
    if (ld) return ld.title;
  }

  return prettyLabelFromSegments(parts);
}

function groupRoutesByLocale(routes: SiteMapDiscoveredRoute[]) {
  const map = new Map<string, SiteMapDiscoveredRoute[]>();
  for (const r of routes) {
    const loc = siteMapLocaleForPath(r.path);
    const list = map.get(loc) ?? [];
    list.push(r);
    map.set(loc, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => {
      if (a.path === "/") return -1;
      if (b.path === "/") return 1;
      return a.path.localeCompare(b.path);
    });
  }
  return map;
}

export default function SiteMapContent({ routes }: Props) {
  const grouped = groupRoutesByLocale(routes);

  return (
    <div className="min-h-screen bg-[#191919] text-[#FCFAFA] px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
      <div className="max-w-4xl mx-auto">
        <header className="mb-10 sm:mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight mt-20">
            Site map
          </h1>
        </header>

        <div className="space-y-6 sm:space-y-8">
          {SECTION_ORDER.map((localeKey) => {
            const items = grouped.get(localeKey);
            if (!items?.length) return null;

            const multiColumn = items.length > 14;

            return (
              <section
                key={localeKey}
                className="rounded-2xl border border-[#3a3a3a]/50 bg-[#2A2A2A] p-6 sm:p-8"
              >
                <h2 className="text-lg sm:text-xl font-semibold text-white">
                  {SECTION_LABEL[localeKey]}
                </h2>
                <p className="mt-2 text-sm text-[#FCFAFA]/55">
                  {items.length} page{items.length === 1 ? "" : "s"}
                </p>

                <ul
                  className={`mt-5 space-y-3 ${multiColumn ? "columns-1 sm:columns-2 gap-x-8 gap-y-3 [column-fill:_balance]" : ""}`}
                >
                  {items.map((entry) => (
                    <li
                      key={entry.path}
                      className={multiColumn ? "break-inside-avoid pb-3" : ""}
                    >
                      <Link
                        href={entry.path}
                        className="text-[#FCFAFA] hover:text-[#767EF6] transition-colors duration-200 font-medium text-sm sm:text-base inline-block"
                      >
                        {labelForPath(entry.path)}
                      </Link>
                      <div className="mt-0.5 font-mono text-xs text-[#FCFAFA]/40 truncate">
                        {entry.path}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <p className="mt-10 text-center text-sm text-[#FCFAFA]/45">
          XML sitemap for crawlers:{" "}
          <Link
            href="/sitemap.xml"
            className="text-[#767EF6] hover:text-[#9a9ef8] transition-colors"
          >
            /sitemap.xml
          </Link>
        </p>
      </div>
    </div>
  );
}
