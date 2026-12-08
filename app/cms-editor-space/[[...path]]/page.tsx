import { notFound } from "next/navigation";

/** CMS editor is deployed separately from the marketing app. Marketing app always 404s these URLs. */
export default function BlockedCmsEditorRoute() {
  notFound();
}
