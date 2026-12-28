import { GENRANK_LINK } from "@/lib/urls";

export function GenrankOut({ href, label }: { href: string; label: string }) {
  return (
    <a className="gr-out" href={href} {...GENRANK_LINK} aria-label={label} title={label}>
      ↗
    </a>
  );
}
