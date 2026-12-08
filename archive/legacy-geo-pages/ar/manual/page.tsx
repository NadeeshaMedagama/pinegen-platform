import { permanentRedirect } from "next/navigation";
import { getDefaultManualPath } from "@/app/lib/manualRouting";

export default function ArManualPage() {
  permanentRedirect(getDefaultManualPath("/ar/manual"));
}
