type AeoJsonLdProps = {
  id: string;
  data: unknown;
};

export default function AeoJsonLd({ id, data }: AeoJsonLdProps) {
  const safeJsonLd = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      id={id}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLd }}
    />
  );
}
