/**
 * JSON-LD structured data injector for SEO.
 * Renders a <script type="application/ld+json"> tag in-page.
 * Google reads this for rich results even in client-rendered SPAs.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
