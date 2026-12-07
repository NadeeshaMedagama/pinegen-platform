import { permanentRedirect } from "next/navigation";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ZhResourceSlugRedirect({
  params,
  searchParams,
}: Props) {
  const { slug } = await params;
  const resolvedSearchParams = (await searchParams) ?? {};
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(resolvedSearchParams)) {
    if (Array.isArray(value)) {
      value.forEach((entry) => query.append(key, entry));
    } else if (typeof value === "string") {
      query.append(key, value);
    }
  }

  const queryString = query.toString();
  const encodedSlug = encodeURIComponent(slug);
  permanentRedirect(
    queryString
      ? `/resources/${encodedSlug}?${queryString}`
      : `/resources/${encodedSlug}`,
  );
}
