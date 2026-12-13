import type { NewsletterBlock } from "@/content/newsletter";

/**
 * Renders the body of an issue. The same block types are rendered into the
 * email build by scripts/build-newsletter.mjs, so anything added here needs a
 * matching case there.
 */
export function NewsletterBody({ blocks }: { blocks: NewsletterBlock[] }) {
  return (
    <div className="space-y-5">
      {blocks.map((block, i) => {
        if (block.type === "h3") {
          return (
            <h3 key={i} className="font-display text-xl font-bold text-white pt-2">
              {block.text}
            </h3>
          );
        }
        if (block.type === "ul") {
          return (
            <ul key={i} className="space-y-3 pl-1">
              {block.items.map((item) => (
                <li key={item} className="flex gap-3 text-base leading-relaxed text-[#E4E4E7]/90">
                  <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === "callout") {
          return (
            <div
              key={i}
              className="rounded-2xl border border-primary/25 bg-primary/[0.06] p-5 text-base leading-relaxed text-white"
            >
              {block.text}
            </div>
          );
        }
        return (
          <p key={i} className="text-base leading-relaxed text-[#E4E4E7]/90">
            {block.text}
          </p>
        );
      })}
    </div>
  );
}
