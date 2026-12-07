import { permanentRedirect } from "next/navigation";
import { getDefaultManualPath } from "@/app/lib/manualRouting";

export default function HiManualPage() {
  permanentRedirect(getDefaultManualPath("/hi/manual"));
}
