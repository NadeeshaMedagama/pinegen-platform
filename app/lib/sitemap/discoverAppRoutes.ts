import { cache } from "react";
import {
  discoverCmsSeoRoutesUncached,
  discoverSiteMapRoutesUncached,
  type SiteMapDiscoveredRoute,
} from "./discoverAppRoutesCore";

export * from "./discoverAppRoutesCore";

export const discoverSiteMapRoutes = cache(
  (): SiteMapDiscoveredRoute[] => discoverSiteMapRoutesUncached(),
);

export const discoverCmsSeoRoutes = cache(
  (): SiteMapDiscoveredRoute[] => discoverCmsSeoRoutesUncached(),
);