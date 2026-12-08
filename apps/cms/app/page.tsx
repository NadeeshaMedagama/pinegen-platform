import { redirect } from "next/navigation";

/** CMS deployment root → editor dashboard. */
export default function CmsAppHome() {
  redirect("/cms-editor-space");
}
