"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function PaymentRefresher() {
  const router = useRouter();
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (tries >= 10) return;
    const t = setTimeout(() => { router.refresh(); setTries((n) => n + 1); }, 2000);
    return () => clearTimeout(t);
  }, [tries, router]);
  return tries >= 10
    ? <p className="text-neutral-600">This is taking longer than usual. Please refresh the page in a minute.</p>
    : <p className="text-neutral-600">Confirming payment...</p>;
}
