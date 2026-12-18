"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

/**
 * LandingFaq — آکاردئون پرسش‌های پرتکرار لندینگ (جزیرهٔ کلاینت)
 * داده از سرور پاس می‌شود؛ JSON-LD همان داده در app/page.tsx تزریق می‌شود.
 */
export function LandingFaq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="mx-auto mt-10 max-w-3xl">
      <Accordion
        type="single"
        collapsible
        className="rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.02]"
      >
        {items.map((f, i) => (
          <AccordionItem
            key={f.q}
            value={`faq-${i}`}
            className="border-b border-slate-100 last:border-b-0"
          >
            <AccordionTrigger className="px-5 py-4 text-right text-sm font-bold text-slate-800 transition-colors hover:text-teal-700 hover:no-underline [&>svg]:ms-auto">
              {f.q}
            </AccordionTrigger>
            <AccordionContent className="px-5 pb-5 text-sm leading-relaxed text-slate-600">
              {f.a}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
