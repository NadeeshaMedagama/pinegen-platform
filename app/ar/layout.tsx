import type { Metadata } from "next";
import getConfig from "@/app/utils/config";
import { mergeRouteSeoOntoMetadata } from "@/lib/cms/route-metadata";
import { createRegionPageMetadataFallback } from "@/lib/seo";
import { GCC_ARABIC_LANDING_PATH } from "@/lib/geo/geo-constants";

const title = "مولد الذكاء الاصطناعي PineScript لمنصة TradingView | PineGen AI";
const description =
  "قم ببناء استراتيجياتك على TradingView وتحسينها واختبارها باستخدام مولد أكواد PineScript المدعوم بالذكاء الاصطناعي من PineGen. تحقق من صحة البيانات في الوقت الفعلي، واطلع على الرسوم البيانية مباشرةً، وحسّن عملياتك بشكل أسرع. لا حاجة لكتابة أي كود.";

const fallbackMetadata: Metadata = createRegionPageMetadataFallback({
  region: "ar",
  globalPath: "/",
  title,
  description,
  origin: getConfig().MAIN_DOMAIN,
});

export async function generateMetadata(): Promise<Metadata> {
  return mergeRouteSeoOntoMetadata(GCC_ARABIC_LANDING_PATH, fallbackMetadata);
}

export default function ArLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
    </>
  );
}
