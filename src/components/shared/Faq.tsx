import { ArrowRight } from "lucide-react";

export interface FaqItem {
  q: string;
  a: string;
}

/** Questions as native disclosures, with the same text as structured data for search engines. */
export default function Faq({ items }: { items: readonly FaqItem[] }) {
  const schema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  }).replace(/</g, "\\u003c");

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schema }} />
      <div className="mx-auto mt-8 max-w-3xl divide-y divide-ink-800 rounded-2xl border border-ink-800">
        {items.map(({ q, a }) => (
          <details key={q} className="group p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-ink-50 focus-visible:outline-2 focus-visible:outline-signal-400">
              {q}
              <ArrowRight className="h-4 w-4 shrink-0 text-ink-400 transition-transform duration-300 group-open:rotate-90" strokeWidth={2} />
            </summary>
            <p className="mt-3 text-sm text-ink-300 [text-wrap:pretty]">{a}</p>
          </details>
        ))}
      </div>
    </>
  );
}
