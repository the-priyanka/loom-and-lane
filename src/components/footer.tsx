import { site } from "@/lib/site";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-neutral-200 py-8 text-center text-sm text-neutral-600">
      <p>{site.footer}</p>
      <p className="mt-1">Use test card 4012 8888 8888 1881, any future date, any CVV. If a bank page asks for an OTP, any 4 to 10 digits work.</p>
    </footer>
  );
}
