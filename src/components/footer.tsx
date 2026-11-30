import { site } from "@/lib/site";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-neutral-200 py-8 text-center text-sm text-neutral-600">
      <p>{site.footer}</p>
      <p className="mt-1">Use test card 4100 2800 0000 1007, any future date, any CVV, and leave &quot;Save this card&quot; unticked. On the test bank page, choose Success.</p>
    </footer>
  );
}
