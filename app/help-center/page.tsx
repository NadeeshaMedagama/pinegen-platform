import { permanentRedirect } from "next/navigation";

export default function HelpCenterPage() {
  permanentRedirect("/help-center/support");
}
