import { permanentRedirect } from "next/navigation";
import { getDefaultManualPath } from "@/app/lib/manualRouting";

export default function DeManualPage() {
  permanentRedirect(getDefaultManualPath("/de/manual"));
}
