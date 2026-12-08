import { redirect } from "next/navigation";

type SearchParams = Record<string, string | string[] | undefined>;

function buildPaymentSuccessUrl(searchParams: SearchParams): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const entry of value) params.append(key, entry);
    } else {
      params.set(key, value);
    }
  }
  const qs = params.toString();
  return `/payment/success${qs ? `?${qs}` : ""}`;
}

/** Legacy Stripe success_url shim - preserves query params for in-flight checkouts. */
export default async function PaymentSuccessLegacyRedirect({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  redirect(buildPaymentSuccessUrl(await searchParams));
}
