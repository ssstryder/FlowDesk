/** Structured data. Only facts from the product configuration: no ratings, prices or user counts. */
export const JsonLd = ({ data }: { data: object[] }) => (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": data }).replace(/</g, "\\u003c") }}
  />
);
