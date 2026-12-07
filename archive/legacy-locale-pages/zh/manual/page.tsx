import { permanentRedirect } from "next/navigation";
import { getDefaultManualPath } from "@/app/lib/manualRouting";

export default function ZhManualPage() {
  permanentRedirect(getDefaultManualPath("/zh/manual"));
}
