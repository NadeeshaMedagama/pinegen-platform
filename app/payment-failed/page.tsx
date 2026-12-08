import { resolvePaymentFailedPageContextAsync } from "@/lib/paymentRecoveryToken";
import PaymentFailedPageClient from "./PaymentFailedPageClient";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function PaymentFailedPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const pageContext = await resolvePaymentFailedPageContextAsync(
    await searchParams,
  );

  return <PaymentFailedPageClient {...pageContext} />;
}
